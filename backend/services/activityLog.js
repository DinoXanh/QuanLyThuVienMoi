/**
 * FILE: backend/services/activityLog.js
 * CHỨC NĂNG: Service ghi nhật ký hoạt động (Audit Trail) vào bảng activity_logs
 * GHI CHÚ: Lỗi khi ghi log chỉ in ra console để không làm gián đoạn giao dịch chính của người dùng.
 */
const pool = require('../database');

/**
 * Ghi lại một sự kiện thao tác vào CSDL
 * @param {object} params - { userId: ID người thao tác, action: Mã hành động (VD: AUTH_LOGIN), details: Mô tả chi tiết }
 */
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
