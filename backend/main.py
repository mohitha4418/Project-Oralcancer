from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import json
import io
import base64
import uuid
import cv2
import numpy as np
import pandas as pd
from PIL import Image
import torch
import torch.nn as nn
import timm
from torchvision import transforms
from dotenv import load_dotenv
import joblib

load_dotenv()

from backend.services.gemini_service import generate_lifestyle_recommendations

app = FastAPI(title="OncoDetectAI Multimodal API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
MODEL_DIR = "backend/oral_cancer_fastapi_model"

MODEL_PATH = os.path.join(MODEL_DIR, "efficientnet_b0.pth")
SYMPTOM_MODEL_PATH = os.path.join(MODEL_DIR, "symptom_model.pth")
IMAGE_ENCODER_PATH = os.path.join(MODEL_DIR, "image_encoder.pth")
FUSION_MODEL_PATH = os.path.join(MODEL_DIR, "fusion_model.pth")
SCALER_PATH = os.path.join(MODEL_DIR, "scaler.pkl")
PCA_PATH = os.path.join(MODEL_DIR, "pca.pkl")
COLUMNS_PATH = os.path.join(MODEL_DIR, "columns.pkl")

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
IMG_SIZE = 224
CLASS_NAMES = ["Benign", "Malignant"]

os.makedirs(UPLOAD_DIR, exist_ok=True)

transform = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])


class TabularEncoder(nn.Module):
    def __init__(self, input_dim):
        super().__init__()
        self.encoder = nn.Sequential(
            nn.Linear(input_dim, 128),
            nn.ReLU(),
            nn.Linear(128, 256),
            nn.ReLU()
        )
        self.classifier = nn.Linear(256, 1)

    def forward(self, x):
        feat = self.encoder(x)
        out = self.classifier(feat)
        return feat, out


class ImageEncoder(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(128, 256),
            nn.ReLU(),
            nn.Linear(256, 256)
        )

    def forward(self, x):
        return self.net(x)


class FusionModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.attn = nn.MultiheadAttention(embed_dim=256, num_heads=8, batch_first=True)
        self.classifier = nn.Sequential(
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Linear(128, 64),
            nn.ReLU(),
            nn.Linear(64, 1)
        )

    def forward(self, img_feat, sym_feat):
        img = img_feat.unsqueeze(1)
        sym = sym_feat.unsqueeze(1)

        fused1, _ = self.attn(img, sym, sym)
        fused2, _ = self.attn(sym, img, img)

        fused = ((fused1 + fused2) / 2).squeeze(1)
        return self.classifier(fused)


class GradCAM:
    def __init__(self, model, target_layer):
        self.model = model
        self.target_layer = target_layer
        self.gradients = None
        self.activations = None

        target_layer.register_forward_hook(self._save_activation)
        target_layer.register_full_backward_hook(self._save_gradient)

    def _save_activation(self, module, inp, out):
        self.activations = out.detach()

    def _save_gradient(self, module, grad_in, grad_out):
        self.gradients = grad_out[0].detach()

    def __call__(self, x):
        output = self.model(x)
        _, pred_class = torch.max(output, 1)

        self.model.zero_grad()
        output[0, pred_class].backward()

        activations = self.activations[0]
        gradients = self.gradients[0]
        weights = torch.mean(gradients, dim=(1, 2))

        cam = torch.zeros(activations.shape[1:], device=activations.device)
        for i in range(activations.shape[0]):
            cam += weights[i] * activations[i]

        cam = cam.detach().cpu().numpy()
        cam = np.maximum(cam, 0)
        cam = (cam - cam.min()) / (cam.max() + 1e-8)
        return cam


model = None
feature_extractor = None
symptom_model = None
image_encoder = None
fusion_model = None
grad_cam = None
scaler = None
pca = None
columns = None


def load_models():
    global model, feature_extractor, symptom_model, image_encoder, fusion_model
    global scaler, pca, columns

    scaler = joblib.load(SCALER_PATH)
    pca = joblib.load(PCA_PATH)
    columns = joblib.load(COLUMNS_PATH)

    model = timm.create_model("efficientnet_b0", pretrained=False, num_classes=2)
    model.load_state_dict(torch.load(MODEL_PATH, map_location=DEVICE))
    model.to(DEVICE)
    model.eval()

    feature_extractor = nn.Sequential(*list(model.children())[:-1]).to(DEVICE)
    feature_extractor.eval()

    symptom_model = TabularEncoder(len(columns)).to(DEVICE)
    symptom_model.load_state_dict(torch.load(SYMPTOM_MODEL_PATH, map_location=DEVICE))
    symptom_model.eval()

    image_encoder = ImageEncoder().to(DEVICE)
    image_encoder.load_state_dict(torch.load(IMAGE_ENCODER_PATH, map_location=DEVICE))
    image_encoder.eval()

    fusion_model = FusionModel().to(DEVICE)
    fusion_model.load_state_dict(torch.load(FUSION_MODEL_PATH, map_location=DEVICE))
    fusion_model.eval()

    print("All multimodal models loaded successfully")


load_models()


def generate_gradcam_base64(image_tensor, original_image):
    global grad_cam

    if grad_cam is None:
        grad_cam = GradCAM(model, model.conv_head)

    x = image_tensor.clone().detach().to(DEVICE)
    x.requires_grad = True

    cam = grad_cam(x)
    w, h = original_image.size

    heatmap = cv2.resize(cam, (w, h))
    heatmap = cv2.applyColorMap(np.uint8(255 * heatmap), cv2.COLORMAP_JET)
    heatmap = cv2.cvtColor(heatmap, cv2.COLOR_BGR2RGB)

    original_np = np.array(original_image).astype(np.float32) / 255.0
    heatmap_np = heatmap.astype(np.float32) / 255.0

    overlay = np.clip(0.5 * original_np + 0.5 * heatmap_np, 0, 1)
    overlay = (overlay * 255).astype(np.uint8)

    def to_b64(arr):
        buf = io.BytesIO()
        Image.fromarray(arr).save(buf, format="PNG")
        return base64.b64encode(buf.getvalue()).decode()

    return {
        "original_image": to_b64(np.array(original_image)),
        "gradcam_heatmap": to_b64(heatmap),
        "gradcam_overlay": to_b64(overlay)
    }


@app.get("/")
def root():
    return {"message": "OncoDetectAI API running"}


@app.post("/predict")
async def predict(file: UploadFile = File(...), symptoms: str = Form(None)):
    try:
        filename = f"{uuid.uuid4()}_{file.filename}"
        file_path = os.path.join(UPLOAD_DIR, filename)

        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        image = Image.open(file_path).convert("RGB")
        img_tensor = transform(image).unsqueeze(0).to(DEVICE)

        with torch.no_grad():
            image_logits = model(img_tensor)
            image_probs = torch.softmax(image_logits, dim=1)
            image_confidence, image_pred = torch.max(image_probs, 1)

            raw_features = feature_extractor(img_tensor).view(1, -1).cpu().numpy()
            reduced_features = pca.transform(raw_features)
            reduced_tensor = torch.tensor(reduced_features, dtype=torch.float32).to(DEVICE)
            img_feat = image_encoder(reduced_tensor)

        gradcam_results = generate_gradcam_base64(img_tensor, image)

        symptom_prob = None
        shap_top_contributors = []
        symptom_metrics = None

        if symptoms:
            user_symptoms = json.loads(symptoms)
            df_input = pd.DataFrame([user_symptoms])
            df_input = pd.get_dummies(df_input)
            df_input = df_input.reindex(columns=columns, fill_value=0)

            scaled = scaler.transform(df_input)
            tab_tensor = torch.tensor(scaled, dtype=torch.float32).to(DEVICE)

            with torch.no_grad():
                sym_feat, sym_logits = symptom_model(tab_tensor)
                symptom_prob = torch.sigmoid(sym_logits).item()
                fusion_logits = fusion_model(img_feat, sym_feat)
                fusion_prob = torch.sigmoid(fusion_logits).item()

            impacts = np.abs(scaled[0])
            top_idx = np.argsort(impacts)[-8:][::-1]
            shap_top_contributors = [
                {
                    "feature": columns[i],
                    "value": float(scaled[0][i]),
                    "impact": float(impacts[i]),
                    "direction": "increase_risk" if scaled[0][i] >= 0 else "decrease_risk"
                }
                for i in top_idx
            ]

            symptom_metrics = {
                "risk_probability": symptom_prob,
                "risk_percent": round(symptom_prob * 100, 1),
                "risk_band": "High" if symptom_prob >= 0.7 else ("Moderate" if symptom_prob >= 0.4 else "Low"),
                "model_confidence": round(abs(symptom_prob - 0.5) * 2, 3)
            }
        else:
            fusion_prob = float(image_probs[0][1].item())

        return {
            "image_prediction": {
                "class": CLASS_NAMES[image_pred.item()],
                "confidence": float(image_confidence.item())
            },
            "gradcam_results": gradcam_results,
            "symptom_prediction": {"probability": symptom_prob} if symptom_prob is not None else None,
            "shap_top_contributors": shap_top_contributors,
            "symptom_metrics": symptom_metrics,
            "fusion_prediction": {
                "probability": fusion_prob,
                "source": "multimodal_fusion"
            },
            "explainability_mode": "scaled_feature_importance"
        }

    except Exception as e:
        print(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/generate-lifestyle-plan")
async def generate_lifestyle_plan(data: dict):
    try:
        recommendations = generate_lifestyle_recommendations(data)
        return {"recommendations": recommendations}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
