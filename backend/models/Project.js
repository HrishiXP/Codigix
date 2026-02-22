const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], required: true },
  due_day: { type: Number, required: true },
  delay_penalty_per_day: { type: Number, required: true },
});

module.exports = mongoose.model('Project', projectSchema);
