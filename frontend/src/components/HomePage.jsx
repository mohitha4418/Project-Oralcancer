import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Activity, ArrowRight, User } from 'lucide-react';
import axios from 'axios';
import { motion } from 'framer-motion';

const YES_NO_OPTIONS = ['No', 'Yes'];
const GENDER_OPTIONS = ['Male', 'Female'];

const HomePage = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const [symptoms, setSymptoms] = useState({
    Age: 40,
    Gender: 'Male',
    Tobacco_Use: 'No',
    Alcohol_Consumption: 'No',
    HPV_Infection: 'No',
    Poor_Oral_Hygiene: 'No',
    Unexplained_Bleeding: 'No',
    Diagnosis: 'No',
  });

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSymptomChange = (e) => {
    const { name, value, type } = e.target;
    const parsedValue = type === 'number' ? (value === '' ? '' : Number(value)) : value;

    setSymptoms((prev) => ({
      ...prev,
      [name]: parsedValue,
    }));
  };

  const buildSymptomPayload = (symptomState) => {
    return {
      Age: symptomState.Age,
      Gender: symptomState.Gender,
      Tobacco_Use: symptomState.Tobacco_Use,
      Alcohol_Consumption: symptomState.Alcohol_Consumption,
      HPV_Infection: symptomState.HPV_Infection,
      Poor_Oral_Hygiene: symptomState.Poor_Oral_Hygiene,
      Unexplained_Bleeding: symptomState.Unexplained_Bleeding,
      Diagnosis: symptomState.Diagnosis,
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      alert('Please upload an oral image first.');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('symptoms', JSON.stringify(buildSymptomPayload(symptoms)));

      const response = await axios.post('http://localhost:8000/predict', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      navigate('/result', {
        state: {
          result: response.data,
        },
      });
    } catch (error) {
      console.error('Prediction failed:', error);
      alert('Prediction failed. Make sure FastAPI backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen overflow-y-auto bg-transparent flex flex-col gap-6 text-slate-100">
      <nav className="bg-slate-900/50 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-900/50">
              <Activity className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">
              OncoDetect<span className="text-blue-400">AI</span>
            </span>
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
      </nav>

      <main className="flex-1 max-w-7xl mx-auto px-6 py-10 w-full">
        <header className="mb-10">
          <h1 className="text-3xl font-bold text-white">New Diagnosis</h1>
          <p className="text-slate-400 mt-1">Upload image and enter symptom details for multimodal analysis.</p>
        </header>

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-2 gap-8 items-start h-full">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="medical-card p-0 overflow-hidden flex flex-col w-full"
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

            <div className="p-8 flex-1 flex flex-col items-center justify-center">
              <input
                type="file"
                id="file-upload"
                className="hidden"
                onChange={handleFileChange}
                accept=".png,.jpg,.jpeg"
              />

              <label
                htmlFor="file-upload"
                className={`w-full aspect-[4/3] rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all ${
                  file
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-slate-700 hover:border-blue-400 hover:bg-slate-800/50'
                }`}
              >
                <Upload className="w-10 h-10 mb-4 text-slate-400" />
                {file ? (
                  <div className="text-center">
                    <p className="font-bold text-blue-400 text-lg">{file.name}</p>
                    <p className="text-sm text-blue-300/70">Ready for analysis</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="font-semibold text-slate-300 text-lg">Upload Oral Image</p>
                    <p className="text-sm text-slate-500 mt-2">PNG / JPG / JPEG supported</p>
                  </div>
                )}
              </label>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="medical-card p-0 overflow-hidden flex flex-col w-full"
          >
            <div className="p-6 border-b border-white/10 bg-slate-800/30 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/20 rounded-md text-blue-400">
                  <Activity className="w-5 h-5" />
                </div>
                <h2 className="font-bold text-slate-200">Symptom Assessment</h2>
              </div>
              <span className="text-xs font-semibold px-2 py-1 bg-white/5 border border-white/10 rounded text-slate-400">STEP 2</span>
            </div>

            <div className="p-8 flex flex-col gap-5">
              <div>
                <label className="text-xs text-slate-400">Age</label>
                <input
                  type="number"
                  name="Age"
                  value={symptoms.Age}
                  onChange={handleSymptomChange}
                  min="1"
                  max="120"
                  className="w-full mt-1 p-3 rounded bg-slate-800 border border-white/10"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Gender</label>
                <select
                  name="Gender"
                  value={symptoms.Gender}
                  onChange={handleSymptomChange}
                  className="w-full mt-1 p-3 rounded bg-slate-800 border border-white/10"
                >
                  {GENDER_OPTIONS.map((gender) => (
                    <option key={gender} value={gender}>{gender}</option>
                  ))}
                </select>
              </div>

              {[
                'Tobacco_Use',
                'Alcohol_Consumption',
                'HPV_Infection',
                'Poor_Oral_Hygiene',
                'Unexplained_Bleeding',
                'Diagnosis',
              ].map((field) => (
                <div key={field}>
                  <label className="text-xs text-slate-400">{field.replaceAll('_', ' ')}</label>
                  <select
                    name={field}
                    value={symptoms[field]}
                    onChange={handleSymptomChange}
                    className="w-full mt-1 p-3 rounded bg-slate-800 border border-white/10"
                  >
                    {YES_NO_OPTIONS.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </motion.div>

          <div className="mt-4 self-end">
            <button
              type="submit"
              disabled={loading}
              className={`py-4 px-6 text-base shadow-lg flex items-center justify-center gap-2 ${
                loading
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed rounded-lg'
                  : 'btn-medical'
              }`}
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
        </form>
      </main>
    </div>
  );
};

export default HomePage;
