const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Import Config
dotenv.config();
const db = require('./config/db');

// Import Routes
const scheduleRoutes = require('./routes/scheduleRoutes');
const projectRoutes = require('./routes/projectRoutes');
const machineRoutes = require('./routes/machineRoutes');
const operationRoutes = require('./routes/operationRoutes');

const app = express();
app.use(cors());
app.use(express.json());

// --- API Routes ---
app.use('/api/projects', projectRoutes);
app.use('/api/machines', machineRoutes);
app.use('/api/operations', operationRoutes);
app.use('/api/schedule', scheduleRoutes); // Note: schedule controller handles POST /reschedule as well

// --- Seeding ---
/**
 * Route to reset and seed the database with the initial assignment state.
 * This simulates restoring the manufacturing site to Day 0.
 */
app.post('/api/seed', (req, res) => {
    db.projects = [
        { id: 'P1', name: 'Project 1', priority: 'Medium', due_day: 10, delay_penalty_per_day: 5000 },
        { id: 'P2', name: 'Project 2', priority: 'Medium', due_day: 7, delay_penalty_per_day: 20000 },
        { id: 'P3', name: 'Project 3', priority: 'Low', due_day: 12, delay_penalty_per_day: 2000 }
    ];

    db.machines = [
        { id: 'M1', name: 'M1', type: 'CNC', available_from: 1, maintenance_window: { start: 0, end: 0 } },
        { id: 'M2', name: 'M2', type: 'CNC', available_from: 1, maintenance_window: { start: 0, end: 0 } },
        { id: 'M3', name: 'M3', type: 'VMC', available_from: 3, maintenance_window: { start: 0, end: 0 } }
    ];

    db.operations = [
        { id: 'OP1_P1', project_id: 'P1', machine_type: 'CNC', duration: 2 },
        { id: 'OP1_P2', project_id: 'P2', machine_type: 'CNC', duration: 3 },
        { id: 'OP1_P3', project_id: 'P3', machine_type: 'CNC', duration: 2 }
    ];

    db.schedule = [];

    res.json({ message: 'Database seeded successfully' });
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Node.js Engine running on port ${PORT}`);
});
