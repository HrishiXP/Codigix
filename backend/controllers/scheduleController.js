const axios = require('axios');
const db = require('../config/db');

/**
 * Controller for managing AI Rescheduling triggers.
 */
const scheduleController = {
    /**
     * Fetches the current schedule.
     * @param {Object} req - Express request object
     * @param {Object} res - Express response object
     */
    getSchedule: (req, res) => {
        res.json(db.schedule);
    },

    /**
     * Triggers the AI optimization engine to recalculate the schedule
     * based on the current state of projects, machines, and operations.
     * @param {Object} req - Express request object
     * @param {Object} res - Express response object
     */
    triggerReschedule: async (req, res) => {
        try {
            const payload = {
                projects: db.projects,
                machines: db.machines,
                operations: db.operations
            };

            // Call AI Engine (Python FastAPI)
            const aiResponse = await axios.post('http://127.0.0.1:8000/api/optimize', payload);
            const { schedule, impact_analysis } = aiResponse.data;

            // Persist the new schedule
            db.schedule = schedule || [];

            res.json({
                message: 'Rescheduling successful',
                schedule: db.schedule,
                impact_analysis
            });

        } catch (error) {
            console.error('Error during rescheduling:', error);
            res.status(500).json({ error: 'Failed to reschedule', details: error.message });
        }
    }
};

module.exports = scheduleController;
