import React from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const COLORS = [
    '#06b6d4', // Cyan
    '#a855f7', // Purple
    '#f43f5e', // Rose
    '#eab308', // Yellow
    '#22c55e', // Green
    '#3b82f6', // Blue
    '#f97316', // Orange
];

const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        let labelText = `Cluster: ${data.cluster}`;
        let labelColor = '#ffffff';

        if (data.cluster === -2) { labelText = "Processing..."; labelColor = '#64748b'; }
        if (data.cluster === -1) { labelText = "Noise"; labelColor = '#94a3b8'; }

        return (
            <div className="bg-slate-900/90 border border-slate-700 p-2 rounded shadow-xl text-xs text-slate-300 backdrop-blur-sm z-50">
                <p>X: {data.x.toFixed(2)}</p>
                <p>Y: {data.y.toFixed(2)}</p>
                <p style={{ color: labelColor, fontWeight: 'bold' }}>{labelText}</p>
            </div>
        );
    }
    return null;
};

// FIX: Додаємо дефолтні значення = []
const ClusterChart = ({ data = [], centroids = [] }) => {
    return (
        // FIX: width="99%" іноді допомагає уникнути проблеми з resize observer
        <ResponsiveContainer width="99%" height="100%">
            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis type="number" dataKey="x" stroke="#94a3b8" tick={{fontSize: 12}} tickLine={false} axisLine={false} />
                <YAxis type="number" dataKey="y" stroke="#94a3b8" tick={{fontSize: 12}} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3', stroke: '#475569' }} />

                <Scatter name="Points" data={data} animationDuration={300}>
                    {data.map((entry, index) => {
                        let fillColor = COLORS[entry.cluster % COLORS.length];
                        let opacity = 0.8;

                        if (entry.cluster === -2) {
                            fillColor = '#1e293b';
                            opacity = 0.3;
                        } else if (entry.cluster === -1) {
                            fillColor = '#64748b';
                            opacity = 0.5;
                        }

                        return <Cell key={`cell-${index}`} fill={fillColor} fillOpacity={opacity} />;
                    })}
                </Scatter>

                {/* FIX: Безпечна перевірка перед рендером центроїдів */}
                {Array.isArray(centroids) && centroids.length > 0 && (
                    <Scatter name="Centroids" data={centroids}>
                        {centroids.map((entry, index) => (
                            <Cell key={`centroid-${index}`} fill="#ffffff" stroke="white" strokeWidth={2} />
                        ))}
                    </Scatter>
                )}
            </ScatterChart>
        </ResponsiveContainer>
    );
};

export default ClusterChart;