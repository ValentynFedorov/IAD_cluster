import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ClusterChart from './components/ClusterChart';
import { Play, Pause, RefreshCw, Upload, Settings, Activity, SkipBack, SkipForward } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = "http://localhost:8000";

function App() {
    // --- State ---
    const [points, setPoints] = useState([]);
    const [k, setK] = useState(3);
    const [method, setMethod] = useState("custom_kmeans");

    const [history, setHistory] = useState([]);
    const [stepsCount, setStepsCount] = useState(0);
    const [currentStep, setCurrentStep] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);

    // --- Actions ---
    const generateData = async () => {
        try {
            const res = await axios.post(`${API_URL}/generate-data`, null, { params: { n_samples: 300 } });
            setPoints(res.data);
            resetResults();
        } catch (e) { console.error(e); }
    };

    const resetResults = () => {
        setHistory([]);
        setStepsCount(0);
        setCurrentStep(0);
        setIsPlaying(false);
    };

    const runClustering = async () => {
        resetResults();
        try {
            const res = await axios.post(`${API_URL}/cluster`, {
                points: points,
                k: parseInt(k),
                method: method
            });

            setPoints(res.data.points);
            setHistory(res.data.history || []);
            setStepsCount(res.data.steps);
            setCurrentStep(0);
            setIsPlaying(true);
        } catch (e) { console.error(e); }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const content = evt.target.result;
            try {
                const parsed = JSON.parse(content);
                if (Array.isArray(parsed)) {
                    setPoints(parsed.map(p => ({ x: parseFloat(p.x), y: parseFloat(p.y) })));
                    resetResults();
                    return;
                }
            } catch (err) {
                const lines = content.split('\n');
                const newPoints = lines.map(line => {
                    const parts = line.split(/[,;\t]/);
                    if (parts.length >= 2) {
                        const x = parseFloat(parts[0]);
                        const y = parseFloat(parts[1]);
                        if (!isNaN(x) && !isNaN(y)) return { x, y };
                    }
                    return null;
                }).filter(p => p !== null);

                if (newPoints.length > 0) {
                    setPoints(newPoints);
                    resetResults();
                }
            }
        };
        reader.readAsText(file);
    };

    useEffect(() => {
        let interval;
        if (isPlaying && history.length > 0) {
            interval = setInterval(() => {
                setCurrentStep((prev) => {
                    if (prev < history.length - 1) return prev + 1;
                    setIsPlaying(false);
                    return prev;
                });
            }, 400);
        }
        return () => clearInterval(interval);
    }, [isPlaying, history]);

    const currentFrame = history.length > 0 ? history[currentStep] : null;

    const chartData = points.map((point, index) => ({
        ...point,
        cluster: currentFrame ? currentFrame.labels[index] : undefined
    }));

    // FIX: Захист від null
    const chartCentroids = (currentFrame && Array.isArray(currentFrame.centroids))
        ? currentFrame.centroids
        : [];

    const autoKMethods = ["dbscan", "affinity", "meanshift"];
    const showKSlider = !autoKMethods.includes(method);

    return (
        <div className="h-screen w-screen bg-slate-950 text-slate-200 font-sans selection:bg-cyan-500 selection:text-black overflow-hidden flex flex-col">
            <div className="fixed inset-0 z-0 opacity-20 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-purple-600 rounded-full blur-[128px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-cyan-600 rounded-full blur-[128px]" />
            </div>

            <div className="relative z-10 flex flex-col lg:flex-row h-full p-4 gap-4">
                <motion.div
                    initial={{ x: -50, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
                    className="w-full lg:w-80 lg:shrink-0 flex flex-col gap-4 h-full overflow-y-auto"
                >
                    <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-6 rounded-2xl shadow-2xl flex flex-col gap-6">
                        <div>
                            <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent leading-tight">
                                ClusterLab
                            </h1>
                            <span className="text-xs font-mono text-slate-500">v3.0 Animated</span>
                        </div>

                        <div className="space-y-5">
                            <div>
                                <label className="flex items-center gap-2 text-sm font-medium text-slate-400 mb-2">
                                    <Settings size={14} /> Method
                                </label>
                                <select
                                    value={method} onChange={(e) => setMethod(e.target.value)}
                                    className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-cyan-500 outline-none transition text-slate-200"
                                >
                                    <option value="custom_kmeans">K-Means (Iterative)</option>
                                </select>
                            </div>

                            <AnimatePresence>
                                {showKSlider && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="overflow-hidden space-y-2"
                                    >
                                        <label className="flex justify-between text-sm font-medium text-slate-400">
                                            <span>Clusters (K)</span>
                                            <span className="text-cyan-400 font-mono font-bold text-lg">{k}</span>
                                        </label>
                                        <input
                                            type="range" min="2" max="10" value={k} onChange={(e) => setK(e.target.value)}
                                            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                                        />
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="grid grid-cols-2 gap-3">
                                <button onClick={generateData} className="flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-white py-2.5 rounded-lg transition text-sm font-medium border border-transparent hover:border-slate-500">
                                    <RefreshCw size={16} /> Random
                                </button>
                                <button onClick={runClustering} className="flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white py-2.5 rounded-lg transition shadow-lg shadow-cyan-500/20 text-sm font-medium">
                                    <Activity size={16} /> Run
                                </button>
                            </div>

                            <div className="relative group h-24">
                                <input type="file" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20" accept=".json,.csv,.txt" />
                                <div className="absolute inset-0 border-2 border-dashed border-slate-700 group-hover:border-cyan-500/50 rounded-xl flex flex-col items-center justify-center text-center transition-colors bg-slate-800/30">
                                    <Upload size={20} className="text-slate-500 mb-2 group-hover:text-cyan-400 transition-colors" />
                                    <p className="text-xs text-slate-400">Drop JSON/CSV</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <AnimatePresence>
                        {stepsCount > 1 && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                                className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 rounded-2xl"
                            >
                                <h3 className="text-slate-400 text-[10px] uppercase tracking-wider font-bold mb-3">Statistics</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-slate-800/50 p-2 rounded-lg text-center">
                                        <p className="text-xl font-bold text-white">{stepsCount - 1}</p>
                                        <p className="text-[10px] text-slate-400 uppercase">Iterations</p>
                                    </div>
                                    <div className="bg-slate-800/50 p-2 rounded-lg text-center">
                                        <p className="text-xl font-bold text-white">{points.length}</p>
                                        <p className="text-[10px] text-slate-400 uppercase">Points</p>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>

                <div className="flex-1 flex flex-col gap-4 h-full min-w-0">
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                        className="flex-1 bg-slate-900/80 backdrop-blur-md border border-white/10 rounded-2xl p-2 shadow-2xl relative overflow-hidden flex flex-col"
                    >
                        {/* FIX: Встановлюємо h-full w-full для коректного розрахунку розміру графіка */}
                        <div className="flex-1 min-h-0 h-full w-full">
                            <ClusterChart data={chartData} centroids={chartCentroids} />
                        </div>

                        {history.length > 0 && (
                            <div className="absolute top-4 right-4 bg-slate-950/80 backdrop-blur border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-mono text-cyan-400 shadow-lg z-10">
                                Step: <span className="text-white">{currentStep}</span> / {history.length - 1}
                            </div>
                        )}
                    </motion.div>

                    {history.length > 0 && (
                        <motion.div
                            initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                            className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-4 rounded-xl flex items-center gap-4 shrink-0"
                        >
                            <button onClick={() => { setIsPlaying(false); setCurrentStep(0); }} className="p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition" title="Go to Start">
                                <SkipBack size={16} />
                            </button>
                            <button
                                onClick={() => setIsPlaying(!isPlaying)}
                                className="w-10 h-10 flex items-center justify-center rounded-full bg-cyan-500 hover:bg-cyan-400 text-black transition shadow-lg shadow-cyan-500/30 shrink-0"
                                title={isPlaying ? "Pause" : "Play"}
                            >
                                {isPlaying ? <Pause size={18} fill="black" /> : <Play size={18} fill="black" className="ml-1" />}
                            </button>
                            <button onClick={() => { setIsPlaying(false); setCurrentStep(history.length - 1); }} className="p-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition" title="Go to End">
                                <SkipForward size={16} />
                            </button>

                            <div className="flex-1 flex flex-col justify-center">
                                <input
                                    type="range"
                                    min="0" max={history.length - 1}
                                    value={currentStep}
                                    onChange={(e) => {
                                        setIsPlaying(false);
                                        setCurrentStep(parseInt(e.target.value));
                                    }}
                                    className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                                />
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default App;