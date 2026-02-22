import React from 'react';
import { Zap } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

const ImpactAnalysis = ({ data }) => {
    if (!data) return null;

    return (
        <div className="bg-gradient-to-br from-indigo-900/50 to-purple-900/50 p-6 rounded-2xl border border-indigo-500/30 shadow-2xl">
            <h2 className="text-2xl font-bold flex items-center gap-2 mb-4 text-indigo-300">
                <Zap className="w-6 h-6" /> AI Impact Analysis
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <div className="text-slate-300 text-sm mb-1">Total Delay Penalty</div>
                    <div className="text-4xl font-extrabold text-red-400">{formatCurrency(data.total_delay_cost)}</div>
                    <div className="mt-4 text-indigo-200">
                        <span className="font-bold">Reasoning:</span> {data.reasoning}
                    </div>
                </div>
                <div className="bg-slate-900/50 p-4 rounded-xl">
                    <h3 className="text-sm font-bold text-slate-400 mb-3 uppercase tracking-wider">Impacted Projects</h3>
                    {data.projects_impacted.length === 0 ? (
                        <div className="text-emerald-400 font-bold">No delays!</div>
                    ) : (
                        <div className="space-y-2">
                            {data.projects_impacted.map((imp, idx) => (
                                <div key={idx} className="flex justify-between items-center border-b border-slate-700/50 pb-2">
                                    <span className="font-bold">{imp.project} <span className="text-xs text-slate-500">[{imp.priority}]</span></span>
                                    <span className="text-red-400 text-sm">+{imp.delay_days}d ({formatCurrency(imp.cost)})</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ImpactAnalysis;
