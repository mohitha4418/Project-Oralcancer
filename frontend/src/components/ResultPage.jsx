import React, { useState, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, AlertTriangle, Activity } from 'lucide-react';
import { motion } from 'framer-motion';

const ResultPage = () => {
    const location = useLocation();
    const { result } = location.state || {
        result: { prediction: 'Unknown', confidence: 0, class_name: 'Unknown', validation_accuracy: 0, gradcam_image: '' }
    };

    const isMalignant = result.class_name && result.class_name.toLowerCase() === 'malignant';

    const navigate = useNavigate();

    const handleLifestyleClick = () => {
        navigate('/lifestyle-assessment', { state: { prediction: result.prediction, confidence: result.confidence } });
    };

    return (
        <div className="min-h-screen bg-transparent flex flex-col text-slate-200">
            {/* Top Navigation Bar */}
            <nav className="bg-slate-900/50 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-900/50">
                            <Activity className="w-5 h-5" />
                        </div>
                        <span className="text-xl font-bold text-white tracking-tight">OncoDetect<span className="text-blue-500">AI</span></span>
                    </div>
                </div>
            </nav>

            <main className="flex-1 max-w-7xl mx-auto px-6 py-10 w-full">

                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                        <Link to="/" className="w-10 h-10 flex items-center justify-center rounded-lg bg-slate-800 border border-white/10 text-slate-400 hover:text-white hover:border-blue-500/50 hover:bg-slate-700 transition-all shadow-sm">
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <div>
                            <h1 className="text-2xl font-bold text-white">Diagnostic Report</h1>
                            <p className="text-sm text-slate-500">Generated on {new Date().toLocaleDateString()}</p>
                        </div>
                    </div>
                    <div className={`px-4 py-1.5 rounded-full text-sm font-bold border ${asideColor(isMalignant)}`}>
                        Status: Completed
                    </div>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                >
                    {/* Top: Prediction + Metrics (single card) */}
                    <div className="max-w-6xl mx-auto px-4 space-y-6">
                        <div className="medical-card p-0 overflow-hidden">
                            <div className={`h-2 w-full ${isMalignant ? 'bg-red-500' : 'bg-emerald-500'}`}></div>
                            <div className="p-8">
                                <div className="flex items-start justify-between mb-6">
                                    <div>
                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">AI Prediction</p>
                                        <h2 className="text-4xl font-bold text-white">{result.prediction}</h2>
                                        <p className="text-sm text-slate-400 mt-2">{result.class_name}</p>
                                    </div>
                                    <div className={`p-4 rounded-2xl ${isMalignant ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                                        {isMalignant ? <AlertTriangle className="w-8 h-8" /> : <CheckCircle className="w-8 h-8" />}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-slate-800/50 p-4 rounded-xl border border-white/5">
                                        <div className="text-xs font-semibold text-slate-500 uppercase">Confidence Score</div>
                                        <div className="text-2xl font-bold text-slate-200 mt-1">{(result.confidence).toFixed(1)}%</div>
                                        <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2">
                                            <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${result.confidence}%` }}></div>
                                        </div>
                                    </div>
                                    <div className="bg-slate-800/50 p-4 rounded-xl border border-white/5">
                                        <div className="text-xs font-semibold text-slate-500 uppercase">Model Accuracy</div>
                                        <div className="text-2xl font-bold text-slate-200 mt-1">{(result.validation_accuracy).toFixed(1)}%</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                                {(result.prediction === 'High' && result.confidence >= 70) && (
                                    <div className="mt-6 max-w-6xl mx-auto px-4">
                                        <button onClick={handleLifestyleClick} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-sm">
                                            Get Lifestyle Suggestions
                                        </button>
                                    </div>
                                )}

                    {/* Comparison Grid: Original | Heatmap | Overlay */}
                    <div className="max-w-6xl mx-auto px-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="rounded-xl overflow-hidden bg-slate-800 p-3">
                                <h4 className="text-sm font-bold text-slate-400 mb-3">Original Image</h4>
                                {result.original_image ? (
                                    <img src={`data:image/png;base64,${result.original_image}`} alt="Original" className="w-full h-auto object-contain" />
                                ) : (
                                    <div className="w-full h-48 flex items-center justify-center text-slate-500">N/A</div>
                                )}
                            </div>

                            <div className="rounded-xl overflow-hidden bg-slate-800 p-3">
                                <h4 className="text-sm font-bold text-slate-400 mb-3">Grad-CAM Heatmap</h4>
                                {result.gradcam_heatmap ? (
                                    <img src={`data:image/png;base64,${result.gradcam_heatmap}`} alt="Heatmap" className="w-full h-auto object-contain" />
                                ) : (
                                    <div className="w-full h-48 flex items-center justify-center text-slate-500">N/A</div>
                                )}
                            </div>

                            <div className="rounded-xl overflow-hidden bg-slate-800 p-3">
                                <h4 className="text-sm font-bold text-slate-400 mb-3">Overlay (Model Focus)</h4>
                                {result.gradcam_overlay ? (
                                    <img src={`data:image/png;base64,${result.gradcam_overlay}`} alt="Overlay" className="w-full h-auto object-contain" />
                                ) : (
                                    <div className="w-full h-48 flex items-center justify-center text-slate-500">N/A</div>
                                )}
                            </div>
                        </div>
                    </div>

                </motion.div>
            </main>
        </div>
    );
};

const asideColor = (isMalignant) => isMalignant ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';

export default ResultPage;
