const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
    operation_id: { type: String, required: true },
    machine_id: { type: String, required: true },
    start_day: { type: Number, required: true },
    end_day: { type: Number, required: true },
    project_id: { type: String, required: true }
});

module.exports = mongoose.model('Schedule', scheduleSchema);
