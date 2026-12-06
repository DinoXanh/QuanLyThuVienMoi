const pool = require('../database');

async function logActivity({ userId = null, action, details = '' }) {
    if (!action || typeof action !== 'string') return;

    try {
        await pool.query(
            `INSERT INTO activity_logs (user_id, action, details)
             VALUES ($1, $2, $3)`,
            [
                userId,
                action.slice(0, 100),
                details ? String(details) : null
            ]
        );
    } catch (error) {
        console.error('Lỗi ghi nhật ký hoạt động:', error.message);
    }
}

module.exports = { logActivity };
