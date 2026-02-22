import { useState, useEffect } from 'react';
import axios from 'axios';
import { Clock, Zap } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import ImpactAnalysis from './components/ImpactAnalysis';
import ProjectList from './components/ProjectList';
import MachineList from './components/MachineList';

const API_BASE = 'http://localhost:5000/api';

function App() {
  const [projects, setProjects] = useState([]);
  const [machines, setMachines] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [impactAnalysis, setImpactAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [pRes, mRes, sRes] = await Promise.all([
        axios.get(`${API_BASE}/projects`),
        axios.get(`${API_BASE}/machines`),
        axios.get(`${API_BASE}/schedule`),
      ]);
      setProjects(pRes.data);
      setMachines(mRes.data);
      setSchedule(sRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const seedData = async () => {
    await axios.post(`${API_BASE}/seed`);
    fetchData();
    setImpactAnalysis(null);
  };

  const triggerReschedule = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/schedule/reschedule`);
      setSchedule(res.data.schedule);
      setImpactAnalysis(res.data.impact_analysis);
    } catch (err) {
      console.error(err);
      alert('Rescheduling failed');
    }
    setLoading(false);
  };

  const escalatePriority = async (id) => {
    await axios.put(`${API_BASE}/projects/${id}`, { priority: 'High' });
    fetchData();
  };

  const addBreakdown = async (id) => {
    await axios.put(`${API_BASE}/machines/${id}/maintenance`, { start: 5, end: 6 });
    fetchData();
  };

  const chartData = schedule.map(s => ({
    name: s.operation_id,
    Machine: s.machine_id,
    Project: s.project_id,
    startDay: s.start_day,
    duration: s.end_day - s.start_day
  }));

  return (
    <div className="min-h-screen bg-slate-900 p-8 text-slate-200">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* HEADER */}
        <header className="flex justify-between items-center bg-slate-800 p-6 rounded-2xl shadow-lg border border-slate-700">
          <div>
            <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
              AI Rescheduling Engine
            </h1>
            <p className="text-slate-400 mt-2">Dynamic Manufacturing Optimization</p>
          </div>
          <div className="flex gap-4">
            <button onClick={seedData} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg font-medium transition-colors">
              Reset Scenario
            </button>
            <button
              onClick={triggerReschedule}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white rounded-lg font-bold shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
            >
              {loading ? <Clock className="animate-spin w-5 h-5" /> : <Zap className="w-5 h-5" />}
              Reschedule AI
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <ProjectList projects={projects} onEscalate={escalatePriority} />
          <MachineList machines={machines} onBreakdown={addBreakdown} />
        </div>

        <ImpactAnalysis data={impactAnalysis} />

        {/* SCHEDULE GANTT / TABLE */}
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl">
          <h2 className="text-xl font-bold flex items-center gap-2 mb-6 text-slate-200">
            <Clock className="w-5 h-5" /> Optimized Schedule
          </h2>
          {schedule.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={chartData} margin={{ top: 0, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#94a3b8" label={{ value: 'Days', position: 'insideBottomRight', fill: '#94a3b8' }} />
                  <YAxis dataKey="Machine" type="category" stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                    itemStyle={{ color: '#e2e8f0' }}
                  />
                  <Legend />
                  <Bar dataKey="startDay" stackId="a" fill="transparent" />
                  <Bar dataKey="duration" stackId="a" fill="#3b82f6" name="Operation Duration" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500 italic">No schedule generated. Seed data and click Reschedule.</div>
          )}
        </div>

      </div>
    </div>
  );
}

export default App;
