/**
 * FILE: backend/routes/activityLogs.js
 * CHỨC NĂNG: API xem nhật ký hoạt động (Audit Trail) và thống kê số lượng thao tác cho Admin/Thủ thư
 */
const express = require('express');
const pool = require('../database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.use(authorize('super_admin', 'librarian'));

// GET /api/activity-logs — Lọc và lấy danh sách nhật ký mới nhất kèm thống kê tổng/hôm nay/xác thực/mượn-trả
router.get('/', async (req, res) => {
    try {
        const { action, search } = req.query;
        const rawLimit = Number(req.query.limit ?? 100);
        const limit = Number.isInteger(rawLimit) && rawLimit > 0
            ? Math.min(rawLimit, 300)
            : 100;

        const conditions = [];
        const values = [];

        if (typeof action === 'string' && action.trim()) {
            values.push(`${action.trim()}%`);
            conditions.push(`al.action ILIKE $${values.length}`);
        }

        if (typeof search === 'string' && search.trim()) {
            values.push(`%${search.trim()}%`);
            conditions.push(`(
                al.action ILIKE $${values.length}
                OR COALESCE(al.details, '') ILIKE $${values.length}
                OR COALESCE(u.username, '') ILIKE $${values.length}
                OR COALESCE(u.full_name, '') ILIKE $${values.length}
            )`);
        }

        const where = conditions.length
            ? `WHERE ${conditions.join(' AND ')}`
            : '';

        values.push(limit);

        const [logsResult, statsResult] = await Promise.all([
            pool.query(
                `SELECT
                    al.id,
                    al.user_id,
                    al.action,
                    al.details,
                    al.created_at,
                    u.username,
                    u.full_name,
                    u.role
                 FROM activity_logs al
                 LEFT JOIN users u ON al.user_id = u.id
                 ${where}
                 ORDER BY al.created_at DESC, al.id DESC
                 LIMIT $${values.length}`,
                values
            ),
            pool.query(`
                SELECT
                    COUNT(*)::int AS total_logs,
                    COUNT(*) FILTER (
                        WHERE created_at >= CURRENT_DATE
                    )::int AS today_logs,
                    COUNT(*) FILTER (
                        WHERE action LIKE 'AUTH_%' OR action LIKE 'USER_%'
                    )::int AS auth_logs,
                    COUNT(*) FILTER (
                        WHERE action LIKE 'BORROW_%' OR action LIKE 'LOAN_%'
                    )::int AS loan_logs
                FROM activity_logs
            `)
        ]);

        res.json({
            summary: statsResult.rows[0],
            logs: logsResult.rows
        });

    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            message: 'Không thể tải nhật ký hoạt động'
        });
    }
});

module.exports = router;
