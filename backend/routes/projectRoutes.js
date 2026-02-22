const express = require('express');
const db = require('../config/db');
const router = express.Router();

/**
 * @route GET /api/projects
 * @desc Get all projects
 */
router.get('/', (req, res) => res.json(db.projects));

/**
 * @route PUT /api/projects/:id
 * @desc Update a project's priority (e.g., escalating it to High)
 */
router.put('/:id', (req, res) => {
  const { priority } = req.body;
  const project = db.projects.find(p => p.id === req.params.id);
  if (project) {
    project.priority = priority;
    res.json(project);
  } else {
    res.status(404).json({ error: 'Project not found' });
  }
});

module.exports = router;
