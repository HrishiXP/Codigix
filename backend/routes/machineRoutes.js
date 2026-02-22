const express = require('express');
const db = require('../config/db');
const router = express.Router();

/**
 * @route GET /api/machines
 * @desc Get all machines
 */
router.get('/', (req, res) => res.json(db.machines));

/**
 * @route PUT /api/machines/:id/maintenance
 * @desc Update a machine's maintenance window to simulate breakdowns
 */
router.put('/:id/maintenance', (req, res) => {
  const { start, end } = req.body;
  const machine = db.machines.find(m => m.id === req.params.id);
  if (machine) {
    machine.maintenance_window = { start, end };
    res.json(machine);
  } else {
    res.status(404).json({ error: 'Machine not found' });
  }
});

module.exports = router;
