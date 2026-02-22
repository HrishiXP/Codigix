import React from 'react';
import { Settings } from 'lucide-react';
import { formatCurrency, getPriorityColors } from '../utils/formatters';

const ProjectList = ({ projects, onEscalate }) => {
    return (
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4 text-emerald-400">
                <Settings className="w-5 h-5" /> Projects
            </h2>
            <div className="space-y-4">
                {projects.map(p => (
                    <div key={p.id} className="flex justify-between items-center bg-slate-700/50 p-4 rounded-xl">
                        <div>
                            <div className="font-bold text-lg">{p.id}</div>
                            <div className="text-sm text-slate-400">Due: Day {p.due_day} | Penalty: {formatCurrency(p.delay_penalty_per_day)}/day</div>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${getPriorityColors(p.priority)}`}>
                                {p.priority}
                            </span>
                            {p.priority !== 'High' && (
                                <button onClick={() => onEscalate(p.id)} className="text-xs bg-red-500 hover:bg-red-400 px-3 py-1 rounded-lg font-bold">
                                    Escalate
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ProjectList;
