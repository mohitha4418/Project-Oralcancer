import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
    ArrowLeft,
    Home,
    Activity,
    HeartPulse,
    Apple,
    ShieldCheck,
    Stethoscope,
    User
} from 'lucide-react';

const LifestyleResult = () => {
    const location = useLocation();

    const recommendations =
        location.state?.recommendations || 'No recommendations available.';

    const patientData = location.state?.patientData || null;

    // ---------- Clean Gemini Markdown ----------
    const cleanText = (text) => {
        if (!text) return '';
        return text
            .replace(/\*\*\*/g, '')
            .replace(/\*\*/g, '')
            .replace(/\*/g, '')
            .replace(/#{1,6}\s*/g, '')
            .replace(/^\s*-\s*/gm, '• ')
            .replace(/^\s*\d+\.\s*/gm, '')
            .trim();
    };

    // ---------- Split Gemini text into sections ----------
    const parseSections = (text) => {
        const sections = [];
        const parts = text.split(/###\s*/).filter(Boolean);

        parts.forEach((part) => {
            const lines = part.split('\n');
            const title = cleanText(lines[0]);
            const content = cleanText(lines.slice(1).join('\n'));
            sections.push({ title, content });
        });

        if (sections.length === 0) {
            return [{ title: 'Recommendations', content: cleanText(text) }];
        }

        return sections;
    };

    const sections = parseSections(recommendations);

    // ---------- Icon mapping ----------
    const getIcon = (title) => {
        const t = title.toLowerCase();
        if (t.includes('lifestyle')) return <HeartPulse className="w-5 h-5 text-pink-400" />;
        if (t.includes('diet')) return <Apple className="w-5 h-5 text-green-400" />;
        if (t.includes('oral') || t.includes('care')) return <ShieldCheck className="w-5 h-5 text-blue-400" />;
        if (t.includes('doctor') || t.includes('medical')) return <Stethoscope className="w-5 h-5 text-yellow-400" />;
        return <Activity className="w-5 h-5 text-blue-400" />;
    };

    return (
        <div className="min-h-screen bg-transparent flex flex-col text-slate-200">

            {/* Top Navigation */}
            <nav className="bg-slate-900/50 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                        <Activity className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-xl font-bold text-white">
                        OncoDetect<span className="text-blue-500">AI</span>
                    </span>
                </div>
            </nav>

            <main className="flex-1 max-w-6xl mx-auto px-6 py-10 w-full">

                {/* Header */}
                <div className="flex items-center gap-4 mb-8">
                    <Link
                        to="/lifestyle-assessment"
                        className="w-10 h-10 flex items-center justify-center rounded-lg bg-slate-800 border border-white/10 hover:bg-slate-700 transition"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Link>

                    <div>
                        <h1 className="text-2xl font-bold text-white">
                            AI Lifestyle Recommendations
                        </h1>
                        <p className="text-sm text-slate-400">
                            Personalized preventive guidance based on your risk profile
                        </p>
                    </div>
                </div>

                {/* ---------- Patient Summary Card (NEW) ---------- */}
                {patientData && (
                    <div className="mb-8 medical-card p-6 rounded-xl border border-white/10 bg-slate-900/40 backdrop-blur">
                        <div className="flex items-center gap-2 mb-4">
                            <User className="w-5 h-5 text-blue-400" />
                            <h2 className="text-lg font-semibold text-white">
                                Patient Information
                            </h2>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                            {Object.entries(patientData).map(([key, value]) => (
                                <div
                                    key={key}
                                    className="bg-slate-800/50 border border-white/5 rounded-lg p-3"
                                >
                                    <div className="text-slate-400 capitalize">
                                        {key.replace(/_/g, ' ')}
                                    </div>
                                    <div className="text-white font-medium">
                                        {String(value)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Risk Highlight */}
                <div className="mb-8 p-5 rounded-xl bg-gradient-to-r from-red-500/10 to-blue-500/10 border border-white/10 backdrop-blur">
                    <div className="flex items-center gap-3">
                        <ShieldCheck className="text-red-400 w-6 h-6" />
                        <div>
                            <h3 className="font-semibold text-white">
                                Preventive Action Recommended
                            </h3>
                            <p className="text-sm text-slate-400">
                                Follow the suggestions below to reduce oral cancer risk and improve overall health.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Sections Grid */}
                <div className="grid md:grid-cols-2 gap-6">
                    {sections.map((section, index) => (
                        <div
                            key={index}
                            className="medical-card p-6 rounded-xl border border-white/10 bg-slate-900/40 backdrop-blur"
                        >
                            <div className="flex items-center gap-2 mb-3">
                                {getIcon(section.title)}
                                <h2 className="text-lg font-semibold text-white">
                                    {section.title}
                                </h2>
                            </div>

                            <div className="text-sm text-slate-300 whitespace-pre-line leading-relaxed font-normal">
                                {section.content}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Home Button */}
                <div className="mt-10 text-center">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold transition"
                    >
                        <Home className="w-5 h-5" />
                        Back to Home
                    </Link>
                </div>
            </main>
        </div>
    );
};

export default LifestyleResult;
