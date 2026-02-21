import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import HomePage from './components/HomePage';
import ResultPage from './components/ResultPage';
import LifestyleAssessment from './pages/LifestyleAssessment';
import LifestyleResult from './pages/LifestyleResult';
import './index.css';

function App() {
    return (
        <Router>
            <div className="min-h-screen bg-gray-900 text-white font-sans selection:bg-cyan-500 selection:text-white">
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
                <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/result" element={<ResultPage />} />
                    <Route path="/lifestyle-assessment" element={<LifestyleAssessment />} />
                    <Route path="/lifestyle-result" element={<LifestyleResult />} />
                </Routes>
            </div>
        </Router>
    );
}

export default App;
