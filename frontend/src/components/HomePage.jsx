import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Activity, ArrowRight, Info, LayoutDashboard, Settings, User } from 'lucide-react';
import axios from 'axios';
import { motion } from 'framer-motion';

const HomePage = () => {
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!file) {
            alert("Please upload an image first.");
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await axios.post('http://localhost:8000/predict', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            navigate('/result', { state: { result: response.data } });
        } catch (error) {
            console.error("Prediction failed:", error);
            alert("Prediction failed. Ensure backend is running.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen overflow-y-auto bg-transparent flex flex-col gap-6 text-slate-100">

            {/* Top Navigation Bar */}
            <nav className="bg-slate-900/50 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-900/50">
                            <Activity className="w-5 h-5" />
                        </div>
                        <span className="text-xl font-bold text-white tracking-tight">OncoDetect<span className="text-blue-400">AI</span></span>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="hidden md:flex items-center gap-1 text-sm font-medium text-slate-400">
                            <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">v2.0 Stable</span>
                        </div>
                        <div className="flex items-center gap-4 pl-6 border-l border-white/10">
                            <div className="flex flex-col items-end">
                                <span className="text-sm font-semibold text-slate-200">Dr. Sriram</span>
                                <span className="text-xs text-slate-500">Oncologist</span>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center border border-white/10 shadow-sm">
                                <User className="w-5 h-5 text-slate-400" />
                            </div>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="flex-1 max-w-7xl mx-auto px-6 py-10 w-full">

                <header className="mb-10">
                    <h1 className="text-3xl font-bold text-white">New Diagnosis</h1>
                    <p className="text-slate-400 mt-1">Initiate a new multimodal screening session.</p>
                </header>

                <div className="grid lg:grid-cols-1 gap-8 items-start h-full">

                    {/* Left Panel: Image Analysis */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="medical-card p-0 overflow-hidden flex flex-col w-full max-w-5xl mx-auto"
                    >
                        <div className="p-6 border-b border-white/10 bg-slate-800/30 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-500/20 rounded-md text-blue-400">
                                    <Upload className="w-5 h-5" />
                                </div>
                                <h2 className="font-bold text-slate-200">Image Analysis</h2>
                            </div>
                            <span className="text-xs font-semibold px-2 py-1 bg-white/5 border border-white/10 rounded text-slate-400">STEP 1</span>
                        </div>

                        <div className="p-8 flex-1 flex flex-col items-center justify-center bg-transparent">
                            <input
                                type="file"
                                id="file-upload"
                                className="hidden"
                                onChange={handleFileChange}
                                accept=".png,.jpg,.jpeg,.dcm"
                            />
                            <label
                                htmlFor="file-upload"
                                className={`
                                    w-full aspect-[4/3] rounded-xl border-2 border-dashed 
                                    flex flex-col items-center justify-center cursor-pointer transition-all
                                    ${file
                                        ? 'border-blue-500 bg-blue-500/10'
                                        : 'border-slate-700 hover:border-blue-400 hover:bg-slate-800/50'
                                    }
                                `}
                            >
                                <div className={`
                                    w-20 h-20 rounded-full flex items-center justify-center mb-4 transition-all
                                    ${file ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-800 text-slate-500'}
                                `}>
                                    <Upload className="w-8 h-8" />
                                </div>

                                {file ? (
                                    <div className="text-center">
                                        <p className="font-bold text-blue-400 text-lg">{file.name}</p>
                                        <p className="text-sm text-blue-300/70">Ready for analysis</p>
                                    </div>
                                ) : (
                                    <div className="text-center">
                                        <p className="font-semibold text-slate-300 text-lg">Upload Clinical Image</p>
                                        <p className="text-sm text-slate-500 mt-2">DICOM, PNG, or JPG supported</p>
                                    </div>
                                )}
                            </label>

                            <div className="mt-4 self-end">
                                <button
                                    onClick={handleSubmit}
                                    disabled={loading}
                                    className={`py-4 px-6 text-base shadow-lg flex items-center justify-center gap-2 ${loading ? 'bg-slate-700 text-slate-400 cursor-not-allowed rounded-lg' : 'btn-medical'}`}
                                >
                                    {loading ? (
                                        <span>Running Diagnostic Models...</span>
                                    ) : (
                                        <>
                                            Generate Report <ArrowRight className="w-5 h-5" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </motion.div>

                </div>
            </main>
        </div>
    );
};

export default HomePage;
