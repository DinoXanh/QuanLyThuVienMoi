/**
 * FILE: backend/middleware/auth.js
 * CHỨC NĂNG: Middleware bảo mật — Xác thực danh tính (JWT) và Phân quyền truy cập (RBAC)
 */
const jwt = require('jsonwebtoken');
const pool = require('../database');

/**
 * Middleware 1: Xác thực Token JWT từ header Authorization ("Bearer <token>")
 * - Kiểm tra chữ ký HS256 và hạn sử dụng token.
 * - Truy vấn CSDL kiểm tra tài khoản còn hoạt động (is_active) và khớp token_version
 *   (giúp thu hồi ngay phiên đăng nhập cũ nếu Admin khóa tài khoản hoặc đổi mật khẩu).
 */
async function authenticate(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Bạn chưa đăng nhập'
        });
    }

    let decoded;

    try {
        decoded = jwt.verify(
            header.split(' ')[1],
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );
    } catch {
        return res.status(401).json({
            message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn'
        });
    }

    try {
        const result = await pool.query(
            `SELECT id, username, full_name, role,
                    is_active, token_version
             FROM users WHERE id = $1`,
            [decoded.id]
        );

        const user = result.rows[0];

        if (!user || !user.is_active) {
            return res.status(401).json({
                message: 'Tài khoản không khả dụng'
            });
        }

        if (decoded.token_version !== user.token_version) {
            return res.status(401).json({
                message: 'Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại'
            });
        }

        req.user = user;
        next();

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Lỗi máy chủ'
        });
    }
}

/**
 * Middleware 2: Kiểm tra phân quyền (RBAC - Role-Based Access Control)
 * - Nhận vào danh sách vai trò hợp lệ (ví dụ: 'super_admin', 'librarian', 'reader').
 * - Trả về lỗi 403 Forbidden nếu vai trò của req.user không nằm trong danh sách cho phép.
 */
function authorize(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'Bạn không có quyền truy cập'
            });
        }

        next();
    };
}

module.exports = { authenticate, authorize };