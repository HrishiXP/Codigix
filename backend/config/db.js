/**
 * In-memory database to simplify the review process.
 * In production, this would be a MongoDB or PostgreSQL connection.
 */
let db = {
    projects: [],
    machines: [],
    operations: [],
    schedule: []
};

module.exports = db;
