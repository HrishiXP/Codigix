const mongoose = require('mongoose');

const operationSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    project_id: { type: String, required: true },
    machine_type: { type: String, required: true },
    duration: { type: Number, required: true },
});

module.exports = mongoose.model('Operation', operationSchema);
