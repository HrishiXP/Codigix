const mongoose = require('mongoose');

const machineSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    available_from: { type: Number, required: true },
    maintenance_window: {
        start: { type: Number, default: 0 },
        end: { type: Number, default: 0 }
    }
});

module.exports = mongoose.model('Machine', machineSchema);
