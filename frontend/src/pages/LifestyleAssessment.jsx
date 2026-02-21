import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const LifestyleAssessment = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { prediction, confidence } = location.state || { prediction: '', confidence: 0 };
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        age: '',
        gender: 'Other',
        tobacco_usage: 'No',
        alcohol_consumption: 'None',
        frequency_tobacco_alcohol: 'Never',
        diet_type: 'Average',
        fruits_vegetables: 'Moderate',
        oral_hygiene: 'Average',
        family_history: 'No',
        physical_activity: 'Moderate',
        smoke_type: 'No',
        mouth_patches: 'No',
        difficulty_swallowing: 'No',
        gums_bleed: 'No',
        sharp_broken_teeth: 'No'
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = { ...form, prediction, confidence };

    setLoading(true); // START loading

    try {
        const res = await fetch('http://localhost:8000/generate-lifestyle-plan', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) throw new Error('Failed to generate recommendations');

        const data = await res.json();

        navigate('/lifestyle-result', {
            state: {
                recommendations: data.recommendations,
                patientData: payload
            }
        });

    } catch (err) {
        console.error(err);
        alert('Error generating recommendations. Please try again later.');
    } finally {
        setLoading(false); // STOP loading
    }
};


    return (
        <div className="min-h-screen bg-transparent flex flex-col text-slate-200">
            {loading && (
                <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center">
                <div className="medical-card p-8 rounded-xl text-center border border-white/10 bg-slate-900/70">

            {/* Spinner */}
            <div className="flex justify-center mb-6">
                <div className="w-14 h-14 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>

            {/* Title */}
            <h2 className="text-xl font-semibold text-white mb-2">
                Generating AI Recommendations
            </h2>

            {/* Messages */}
            <p className="text-slate-400 text-sm">
                Analyzing lifestyle data...
            </p>
            <p className="text-slate-400 text-sm">
                Generating personalized preventive plan...
            </p>
            <p className="text-slate-500 text-xs mt-3">
                This may take a few seconds
            </p>

        </div>
    </div>
)}

            <main className="flex-1 max-w-4xl mx-auto px-6 py-10 w-full">
                <div className="medical-card p-6">
                    <h1 className="text-2xl font-bold text-white mb-4">Lifestyle Assessment</h1>
                    <p className="text-sm text-slate-400 mb-6">Provide information to get personalized lifestyle suggestions.</p>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-sm text-slate-300">Age</label>
                                <input name="age" type="number" value={form.age} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5" />
                            </div>
                            <div>
                                <label className="text-sm text-slate-300">Gender</label>
                                <select name="gender" value={form.gender} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>Male</option>
                                    <option>Female</option>
                                    <option>Other</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Tobacco usage</label>
                                <select name="tobacco_usage" value={form.tobacco_usage} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>No</option>
                                    <option>Yes</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Alcohol consumption</label>
                                <select name="alcohol_consumption" value={form.alcohol_consumption} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>None</option>
                                    <option>Occasional</option>
                                    <option>Regular</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Frequency of tobacco/alcohol</label>
                                <select name="frequency_tobacco_alcohol" value={form.frequency_tobacco_alcohol} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>Never</option>
                                    <option>Monthly</option>
                                    <option>Weekly</option>
                                    <option>Daily</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Diet type</label>
                                <select name="diet_type" value={form.diet_type} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>Healthy</option>
                                    <option>Average</option>
                                    <option>Unhealthy</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Consumption of fruits/vegetables</label>
                                <select name="fruits_vegetables" value={form.fruits_vegetables} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>Low</option>
                                    <option>Moderate</option>
                                    <option>High</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Oral hygiene habits</label>
                                <select name="oral_hygiene" value={form.oral_hygiene} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>Poor</option>
                                    <option>Average</option>
                                    <option>Good</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Family history of cancer</label>
                                <select name="family_history" value={form.family_history} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>No</option>
                                    <option>Yes</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Physical activity level</label>
                                <select name="physical_activity" value={form.physical_activity} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>Low</option>
                                    <option>Moderate</option>
                                    <option>High</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Do you smoke cigarettes, beedis, or cigars?</label>
                                <select name="smoke_type" value={form.smoke_type} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>No</option>
                                    <option>Yes</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Have you noticed any white or red patches inside your mouth?</label>
                                <select name="mouth_patches" value={form.mouth_patches} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>No</option>
                                    <option>Yes</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Do you have difficulty swallowing or speaking?</label>
                                <select name="difficulty_swallowing" value={form.difficulty_swallowing} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>No</option>
                                    <option>Yes</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Do your gums bleed frequently?</label>
                                <select name="gums_bleed" value={form.gums_bleed} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>No</option>
                                    <option>Yes</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm text-slate-300">Do you have sharp or broken teeth causing irritation?</label>
                                <select name="sharp_broken_teeth" value={form.sharp_broken_teeth} onChange={handleChange} className="w-full mt-1 p-2 rounded bg-slate-800 border border-white/5">
                                    <option>No</option>
                                    <option>Yes</option>
                                </select>
                            </div>
                        </div>

                        <div className="pt-4">
                            <button
    type="submit"
    disabled={loading}
    className={`px-4 py-2 rounded text-white font-semibold transition
        ${loading
            ? 'bg-blue-800 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-500'
        }`}
>
    {loading ? 'Processing...' : 'Generate AI Recommendations'}
</button>

                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
};

export default LifestyleAssessment;
