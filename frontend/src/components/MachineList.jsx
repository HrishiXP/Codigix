import React from 'react';
import { Settings, AlertCircle } from 'lucide-react';

const MachineList = ({ machines, onBreakdown }) => {
    return (
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4 text-blue-400">
                <Settings className="w-5 h-5" /> Resource Availability
            </h2>
            <div className="space-y-4">
                {machines.map(m => {
                    const hasMaint = m.maintenance_window?.end > m.maintenance_window?.start;
                    return (
                        <div key={m.id} className="flex justify-between items-center bg-slate-700/50 p-4 rounded-xl">
                            <div>
                                <div className="font-bold text-lg">{m.name} <span className="text-sm text-slate-400 font-normal">({m.type})</span></div>
                                <div className="text-sm text-slate-400">Available from Day {m.available_from}</div>
                            </div>
                            <div>
                                {hasMaint ? (
                                    <span className="text-xs text-orange-400 bg-orange-400/10 px-3 py-1 rounded-full font-bold flex items-center gap-1">
                                        <AlertCircle className="w-3 h-3" /> Maint: D{m.maintenance_window.start}-D{m.maintenance_window.end}
                                    </span>
                                ) : (
                                    <button onClick={() => onBreakdown(m.id)} className="text-xs bg-orange-500 hover:bg-orange-400 px-3 py-1 rounded-lg font-bold">
                                        Add Breakdown
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default MachineList;
