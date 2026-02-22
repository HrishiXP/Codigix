const express = require('express');
const db = require('../config/db');
const router = express.Router();

/**
 * @route GET /api/operations
 * @desc Get all operations mapping projects to required machines
 */
router.get('/', (req, res) => res.json(db.operations));

module.exports = router;
