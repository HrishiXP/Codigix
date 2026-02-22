const express = require('express');
const scheduleController = require('../controllers/scheduleController');

const router = express.Router();

/**
 * @route GET /api/schedule
 * @desc Fetch the current schedule from the database
 */
router.get('/', scheduleController.getSchedule);

/**
 * @route POST /api/reschedule
 * @desc Trigger AI Optimizer to calculate a new schedule and save it
 */
router.post('/reschedule', scheduleController.triggerReschedule);

module.exports = router;
