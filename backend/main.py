from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import shutil
import os
import cv2
import numpy as np
import io
import base64
import uuid
from PIL import Image
import torch
import pydicom
import timm
from torchvision import models, transforms
import torch.nn as nn
from dotenv import load_dotenv

load_dotenv()
print("Gemini Key Loaded:", os.getenv("GEMINI_API_KEY"))

# Gemini service (AI lifestyle recommendations)
from backend.services.gemini_service import generate_lifestyle_recommendations

app = FastAPI(title="Oral Cancer Detection API")

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
UPLOAD_DIR = "uploads"
MODEL_PATH = "backend/models/oral_cancer_efficientnet_b0.pth"
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
IMG_SIZE = 224

os.makedirs(UPLOAD_DIR, exist_ok=True)

# Class labels for binary classification
CLASS_NAMES = ['Benign', 'Malignant']

# Model
model = None
grad_cam = None

def _extract_state_dict(ckpt):
    if isinstance(ckpt, dict):
        for k in ("state_dict", "model_state_dict", "model"):
            if k in ckpt and isinstance(ckpt[k], dict):
                return ckpt[k]
    return ckpt

def _strip_prefixes(state_dict):
    if not isinstance(state_dict, dict):
        return state_dict
    stripped = {}
    for k, v in state_dict.items():
        nk = k
        for prefix in ("module.", "model."):
            if nk.startswith(prefix):
                nk = nk[len(prefix):]
        stripped[nk] = v
    return stripped

def load_model():
    global model
    global grad_cam
    try:
        if os.path.exists(MODEL_PATH):
            # Match Colab architecture: timm EfficientNet-B0 (conv_head available)
            model = timm.create_model("efficientnet_b0", pretrained=False, num_classes=2)

            ckpt = torch.load(MODEL_PATH, map_location=DEVICE)
            state_dict = _strip_prefixes(_extract_state_dict(ckpt))
            model.load_state_dict(state_dict, strict=True)
            model.to(DEVICE)
            model.eval()
            grad_cam = None  # re-init hooks for the loaded model
            print("EfficientNet-B0 model loaded successfully.")
        else:
            print(f"Model file not found at {MODEL_PATH}")
    except Exception as e:
        print(f"Error loading model: {e}")

load_model()

# Transforms (ImageNet normalization)
transform = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

@app.get("/")
def read_root():
    return {"message": "Oral Cancer Detection API is running"}


class GradCAM:
    """Generate Grad-CAM heatmap (Colab-matched)"""
    def __init__(self, model, target_layer):
        self.model = model
        self.target_layer = target_layer
        self.gradients = None
        self.activations = None
        
        # Register hooks
        target_layer.register_forward_hook(self._save_activation)
        target_layer.register_full_backward_hook(self._save_gradient)

    def _save_activation(self, module, input, output):
        self.activations = output.detach()

    def _save_gradient(self, module, grad_input, grad_output):
        self.gradients = grad_output[0].detach()

    def __call__(self, x):
        self.model.eval()
        output = self.model(x)  # do NOT wrap in torch.no_grad()

        # Predicted class (Colab)
        _, predicted_class = torch.max(output, 1)

        # Backprop predicted class score (Colab)
        self.model.zero_grad()
        output[0, predicted_class].backward()

        # activations/grads: [B, C, H, W] -> [C, H, W]
        activations = self.activations[0]
        gradients = self.gradients[0]

        # weights = mean(gradients, dim=(1,2)) (Colab)
        weights = torch.mean(gradients, dim=(1, 2))

        # cam = sum(weights[i] * activations[i]) (Colab)
        cam = torch.zeros(activations.shape[1:], dtype=activations.dtype, device=activations.device)
        for i in range(activations.shape[0]):
            cam += weights[i] * activations[i]

        cam = cam.detach().cpu().numpy()
        cam = np.maximum(cam, 0)

        # Debug validation (temporary)
        print("CAM min:", float(cam.min()), "max:", float(cam.max()))

        cam = cam - cam.min()
        cam = cam / (cam.max() + 1e-8)

        return cam


def generate_gradcam_base64(image_tensor, original_image_pil):
    """Generate Grad-CAM heatmap and return as Base64 string"""
    try:
        global grad_cam

        # Initialize hooks once globally (Colab target layer: conv_head)
        if grad_cam is None:
            target_layer = getattr(model, "conv_head", None)
            if target_layer is None:
                raise RuntimeError("Grad-CAM target layer 'conv_head' not found on model.")
            grad_cam = GradCAM(model, target_layer)

        # Ensure gradients flow (Colab)
        x = image_tensor.clone().detach().to(DEVICE)
        x.requires_grad = True

        # Generate CAM (already normalized 0..1 in GradCAM)
        cam = grad_cam(x)

        # Original image size (PIL gives (w, h))
        orig_w, orig_h = original_image_pil.size

        # Heatmap processing (Colab)
        heatmap_resized = cv2.resize(cam, (orig_w, orig_h))
        heatmap_colored = cv2.applyColorMap(
            np.uint8(255 * heatmap_resized),
            cv2.COLORMAP_JET
        )
        heatmap_colored = cv2.cvtColor(heatmap_colored, cv2.COLOR_BGR2RGB)

        # Overlay formula (Colab)
        original = np.array(original_image_pil)  # RGB uint8
        original_norm = original.astype(np.float32) / 255.0
        heatmap_norm = heatmap_colored.astype(np.float32) / 255.0

        alpha = 0.5
        overlay = original_norm * (1 - alpha) + heatmap_norm * alpha
        overlay = np.clip(overlay, 0, 1)
        overlay_uint8 = (overlay * 255.0).astype(np.uint8)

        # Encode original image (PNG -> Base64)
        buf_orig = io.BytesIO()
        original_image_pil.save(buf_orig, format="PNG")
        b64_orig = base64.b64encode(buf_orig.getvalue()).decode()

        # Encode heatmap only
        heatmap_pil = Image.fromarray(heatmap_colored)
        buf_heat = io.BytesIO()
        heatmap_pil.save(buf_heat, format="PNG")
        b64_heat = base64.b64encode(buf_heat.getvalue()).decode()

        # Encode overlay
        overlay_pil = Image.fromarray(overlay_uint8)
        buf_ov = io.BytesIO()
        overlay_pil.save(buf_ov, format="PNG")
        b64_ov = base64.b64encode(buf_ov.getvalue()).decode()

        return b64_orig, b64_heat, b64_ov
    except Exception as e:
        print(f"Grad-CAM generation failed: {e}")
        return None, None, None


@app.post("/predict")
async def predict_image(file: UploadFile = File(...)):
    try:
        # Save uploaded file temporarily
        safe_filename = f"{uuid.uuid4()}_{file.filename}"
        file_path = os.path.join(UPLOAD_DIR, safe_filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Open and process image (supports DICOM and standard image formats)
        _, ext = os.path.splitext(file_path)
        ext = ext.lower()

        if ext == ".dcm":
            # Read DICOM and convert to RGB image
            dicom = pydicom.dcmread(file_path)
            pixel_array = dicom.pixel_array.astype(np.float32)
            pixel_array -= pixel_array.min()
            max_val = pixel_array.max()
            if max_val > 0:
                pixel_array /= max_val
            pixel_array = (pixel_array * 255).astype(np.uint8)

            if pixel_array.ndim == 2:
                image = Image.fromarray(pixel_array, mode="L").convert("RGB")
            else:
                image = Image.fromarray(pixel_array).convert("RGB")
        else:
            image = Image.open(file_path).convert("RGB")

        img_tensor = transform(image).unsqueeze(0).to(DEVICE)
        
        # Model prediction
        if model:
            with torch.no_grad():
                outputs = model(img_tensor)
                probs = torch.nn.functional.softmax(outputs, dim=1)
                confidence, preds = torch.max(probs, 1)
                
                pred_idx = preds.item()
                class_label = CLASS_NAMES[pred_idx]
                conf_score = confidence.item()
                
                # Map to severity: Benign->Low, Malignant->High
                severity = "Low" if class_label == "Benign" else "High"
            
            # Generate Grad-CAM Base64s (original, heatmap, overlay)
            orig_b64, heat_b64, ov_b64 = generate_gradcam_base64(img_tensor, image)

            # Hardcoded validation accuracy (or can be loaded from training metadata)
            validation_accuracy = 92.5

            return {
                "prediction": severity,
                "class_name": class_label,
                "confidence": conf_score * 100,
                "validation_accuracy": validation_accuracy,
                "original_image": orig_b64 or "",
                "gradcam_heatmap": heat_b64 or "",
                "gradcam_overlay": ov_b64 or "",
                # Alias field to conform to gradcam_image contract
                "gradcam_image": ov_b64 or ""
            }
        else:
            raise HTTPException(status_code=500, detail="Model not loaded")
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.post('/generate-lifestyle-plan')
# async def generate_lifestyle_plan(payload: dict):
#     """Generate AI lifestyle recommendations using Gemini 2.5 Flash.

#     Expects JSON payload with user lifestyle data (and optional prediction/confidence).
#     Returns JSON: {"recommendations": "<text>"}
#     """
#     try:
#         # Ensure API key present
#         if not os.getenv('GEMINI_API_KEY'):
#             return JSONResponse(status_code=500, content={"detail": "GEMINI_API_KEY not configured on server"})

#         # Call Gemini service (may raise RuntimeError)
#         recommendations = generate_lifestyle_recommendations(payload)
#         return {"recommendations": recommendations}
#     except Exception as e:
#         print(f"Gemini error: {str(e)}")
#         raise HTTPException(status_code=500, detail=str(e))
async def generate_lifestyle_plan(data: dict):
    try:
        recommendations = generate_lifestyle_recommendations(data)
        return {"recommendations": recommendations}
    except Exception as e:
        print("Lifestyle endpoint error:", str(e))
        raise HTTPException(status_code=500, detail=str(e))
