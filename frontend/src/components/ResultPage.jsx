import React from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Activity, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

const ResultPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { result } = location.state || {};

  if (!result) {
    return <div className="min-h-screen flex items-center justify-center text-slate-300">Loading prediction results...</div>;
  }

  const fusionPrediction = result.fusion_prediction || { probability: 0 };
  const symptomPrediction = result.symptom_prediction || { probability: 0 };
  const symptomMetrics = result.symptom_metrics || null;
  const imagePrediction = result.image_prediction || { class: 'Unknown', confidence: 0 };
  const gradcamResults = result.gradcam_results || {};
  const shapContributors = result.shap_top_contributors || [];
  const explainabilityMode = result.explainability_mode || 'scaled_feature_importance';

  const fusionProb = Number(fusionPrediction.probability || 0);
  const isHighRisk = fusionProb >= 0.6;

  const imageClass = imagePrediction.class || 'Unknown';
  const imageConfidence = Number(imagePrediction.confidence || 0);
  const malignancyProbability = imageClass.toLowerCase() === 'malignant'
    ? imageConfidence
    : (1 - imageConfidence);

  const imageRiskBand = malignancyProbability >= 0.7
    ? 'High'
    : malignancyProbability >= 0.4
      ? 'Moderate'
      : 'Low';

  const imageModelConfidence = Math.min(1, Math.abs(malignancyProbability - 0.5) * 2);

  const handleLifestyleClick = () => {
    navigate('/lifestyle-assessment', {
      state: {
        prediction: fusionProb,
        confidence: fusionProb,
      },
    });
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col text-slate-200">
      <nav className="bg-slate-900/50 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-900/50">
              <Activity className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">
              OncoDetect<span className="text-blue-500">AI</span>
            </span>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl mx-auto px-6 py-10 w-full">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="w-10 h-10 flex items-center justify-center rounded-lg bg-slate-800 border border-white/10 text-slate-400 hover:text-white hover:border-blue-500/50 hover:bg-slate-700 transition-all shadow-sm"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white">Diagnostic Report</h1>
              <p className="text-sm text-slate-500">Generated on {new Date().toLocaleDateString()}</p>
            </div>
          </div>
          <div className={`px-4 py-1.5 rounded-full text-sm font-bold border ${asideColor(isHighRisk)}`}>
            Status: Completed
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Fusion Prediction FIRST */}
          <div className="medical-card p-6 border border-blue-500/20 bg-slate-900/50">
            <h2 className="text-2xl font-bold text-white mb-5">Final Fusion Model Prediction</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-lg bg-slate-800/60 p-4 border border-white/10">
                <p className="text-xs uppercase tracking-wide text-slate-500">Final Probability</p>
                <p className="text-2xl font-bold text-white">{(fusionProb * 100).toFixed(1)}%</p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-4 border border-white/10">
                <p className="text-xs uppercase tracking-wide text-slate-500">Risk Status</p>
                <p className={`text-xl font-bold ${isHighRisk ? 'text-red-400' : 'text-emerald-400'}`}>
                  {isHighRisk ? 'High Risk' : 'Low Risk'}
                </p>
              </div>
              <div className="rounded-lg bg-slate-800/60 p-4 border border-white/10">
                <p className="text-xs uppercase tracking-wide text-slate-500">Fusion Source</p>
                <p className="text-lg font-semibold text-slate-300">{fusionPrediction.source || 'multimodal_fusion'}</p>
              </div>
            </div>

            {isHighRisk && (
              <div className="mt-6">
                <button
                  onClick={handleLifestyleClick}
                  className="btn-medical flex items-center gap-2"
                >
                  <Sparkles className="w-5 h-5" />
                  Generate Lifestyle Recommendations
                </button>
              </div>
            )}
          </div>

          {/* Symptom Prediction SECOND */}
          <div className="medical-card p-6">
            <h2 className="text-xl font-bold text-white mb-4">Symptom Model Prediction</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <MetricCard label="Risk Probability" value={symptomMetrics ? `${symptomMetrics.risk_percent}%` : `${(symptomPrediction.probability * 100).toFixed(1)}%`} />
              <MetricCard label="Risk Band" value={symptomMetrics?.risk_band || 'N/A'} valueClass={riskBandColor(symptomMetrics?.risk_band)} />
              <MetricCard label="Model Confidence" value={symptomMetrics ? `${(symptomMetrics.model_confidence * 100).toFixed(1)}%` : 'N/A'} />
            </div>
            <p className="text-xs text-slate-500 mt-3">Explainability mode: {explainabilityMode}</p>
          </div>

          {/* Image Prediction THIRD */}
          <div className="medical-card p-6">
            <h2 className="text-xl font-bold text-white mb-4">Image Model Prediction</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <MetricCard label="Predicted Class" value={imageClass} />
              <MetricCard label="Confidence Score" value={`${(imageConfidence * 100).toFixed(1)}%`} />
              <MetricCard label="Image Risk Band" value={imageRiskBand} valueClass={riskBandColor(imageRiskBand)} />
              <MetricCard label="Model Confidence" value={`${(imageModelConfidence * 100).toFixed(1)}%`} />
            </div>
          </div>

          {/* Grad-CAM */}
          <div className="medical-card p-6">
            <h2 className="text-xl font-bold text-white mb-4">Grad-CAM Visualization</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {['original_image', 'gradcam_heatmap', 'gradcam_overlay'].map((key, idx) => {
                const labels = ['Original Image', 'Heatmap', 'Overlay'];
                return (
                  <div key={key} className="rounded-xl overflow-hidden bg-slate-800 p-3">
                    <h4 className="text-sm font-bold text-slate-400 mb-3">{labels[idx]}</h4>
                    {gradcamResults[key] ? (
                      <img
                        src={`data:image/png;base64,${gradcamResults[key]}`}
                        alt={labels[idx]}
                        className="w-full h-auto object-contain"
                      />
                    ) : (
                      <div className="w-full h-48 flex items-center justify-center text-slate-500">N/A</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* SHAP */}
          <div className="medical-card p-6">
            <h2 className="text-xl font-bold text-white mb-4">Feature Contribution Analysis</h2>
            {shapContributors.length > 0 ? (
              <div className="space-y-3">
                {shapContributors.map((item, idx) => (
                  <div key={`${item.feature}-${idx}`}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-slate-300">{item.feature}</span>
                      <span className={item.direction === 'increase_risk' ? 'text-red-400' : 'text-emerald-400'}>
                        {item.value > 0 ? '+' : ''}{item.value.toFixed(3)}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={item.direction === 'increase_risk' ? 'h-full bg-red-500' : 'h-full bg-emerald-500'}
                        style={{ width: `${Math.min(100, item.impact * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <p className="text-sm text-slate-500">No SHAP details available for the current input.</p>
                <p className="text-xs text-slate-600 mt-2">
                  Note: Current backend uses scaled feature importance as a practical proxy, not true SHAP for the PyTorch symptom model.
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
};

const MetricCard = ({ label, value, valueClass = 'text-slate-200' }) => (
  <div className="rounded-lg bg-slate-800/60 p-3 border border-white/10">
    <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
    <p className={`text-lg font-semibold ${valueClass}`}>{value}</p>
  </div>
);

const asideColor = (isHighRisk) =>
  isHighRisk
    ? 'bg-red-500/10 border-red-500/20 text-red-400'
    : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';

const riskBandColor = (riskBand) => {
  if (riskBand === 'High') return 'text-red-400';
  if (riskBand === 'Moderate') return 'text-amber-400';
  if (riskBand === 'Low') return 'text-emerald-400';
  return 'text-slate-300';
};

export default ResultPage;
