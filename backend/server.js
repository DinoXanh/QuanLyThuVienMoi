/**
 * FILE: backend/server.js
 * CHỨC NĂNG: Điểm khởi động chính của Backend API (Express.js)
 * NHIỆM VỤ:
 *  - Nạp biến môi trường (.env) và cấu hình middleware bảo mật đa lớp (Helmet, CORS Whitelist, Rate Limit).
 *  - Gắn các nhóm đường dẫn API (/api/auth, /api/books, /api/search, /api/borrow-requests, /api/loans, ...).
 *  - Tự động kiểm tra và tạo các chỉ mục CSDL (B-Tree, HNSW) & nâng cấp sức chứa 1000 cuốn khi server khởi động.
 */
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const pool = require('./database');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const categoriesRoutes = require('./routes/categories');
const booksRoutes = require('./routes/books');
const copiesRoutes = require('./routes/copies');
const borrowRequestsRoutes = require('./routes/borrowRequests');
const loansRoutes = require('./routes/loans');
const statisticsRoutes = require('./routes/statistics');
const searchRoutes = require('./routes/search');
const activityLogsRoutes = require('./routes/activityLogs');

const { authenticate, authorize } = require('./middleware/auth');

const app = express();

// Tin cậy reverse proxy của Render để rate-limit nhận đúng IP người dùng thật
app.set('trust proxy', 1);

// Bảo vệ HTTP Security Headers (chống XSS, clickjacking, MIME-sniffing)
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// Siết chặt CORS: Chỉ cho phép Frontend chính thức và môi trường dev nội bộ
const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

const defaultAllowedOrigins = new Set([
    'https://quanlythuvienmoi.netlify.app',
    ...configuredOrigins
]);

const allowedOriginPatterns = [
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
    /^https:\/\/deploy-preview-\d+--quanlythuvienmoi\.netlify\.app$/
];

function isOriginAllowed(origin) {
    if (!origin) return true;
    if (defaultAllowedOrigins.has(origin)) return true;
    return allowedOriginPatterns.some(pattern => pattern.test(origin));
}

app.use(cors({
    origin(origin, callback) {
        if (isOriginAllowed(origin)) {
            return callback(null, true);
        }
        const err = new Error('Nguồn truy cập không được phép bởi chính sách CORS');
        err.status = 403;
        return callback(err);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Phân tích JSON trong body request, giới hạn 1MB để tránh tấn công gửi gói tin quá lớn
app.use(express.json({ limit: '1mb' }));

// Giới hạn tần suất request chống Brute-force ở cổng Đăng nhập / Đăng ký
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        message: 'Quá nhiều yêu cầu đăng nhập/đăng ký từ địa chỉ này. Vui lòng thử lại sau 15 phút.'
    }
});

// Giới hạn tần suất chung cho API tránh spam / quá tải máy chủ
const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 200,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        message: 'Hệ thống đang nhận quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.'
    }
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Đăng ký 10 nhóm API chính của hệ thống Quản lý Thư viện
app.use('/api/auth', authRoutes);                  // Đăng nhập, tự đăng ký độc giả
app.use('/api/users', usersRoutes);                // Quản lý tài khoản (Admin/Thủ thư)
app.use('/api/categories', categoriesRoutes);      // Quản lý danh mục sách
app.use('/api/books', booksRoutes);                // Quản lý đầu sách & Gợi ý sách tương đồng AI
app.use('/api/copies', copiesRoutes);              // Quản lý bản sao vật lý & sức chứa kho
app.use('/api/borrow-requests', borrowRequestsRoutes); // Gửi, hủy, duyệt, từ chối yêu cầu mượn
app.use('/api/loans', loansRoutes);                // Theo dõi phiếu mượn & xác nhận trả sách
app.use('/api/statistics', statisticsRoutes);      // Thống kê tổng quan & biểu đồ nâng cao
app.use('/api/search', searchRoutes);              // Tìm kiếm ngữ nghĩa AI (Multilingual E5 + pgvector)
app.use('/api/activity-logs', activityLogsRoutes); // Xem nhật ký hoạt động (Audit Trail)

// Route kiểm tra trạng thái server đang chạy
app.get('/', (req, res) => {
    res.send('Backend quản lý thư viện đang hoạt động');
});

// Route kiểm tra kết nối thực tế tới PostgreSQL (Neon)
app.get('/api/test', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');

        res.json({
            message: 'Kết nối PostgreSQL thành công',
            time: result.rows[0].now
        });

    } catch (error) {
        res.status(500).json({
            message: 'Kết nối cơ sở dữ liệu thất bại'
        });
    }
});

// API lấy thông tin người dùng hiện tại đang đăng nhập dựa vào JWT token
app.get('/api/auth/me', authenticate, (req, res) => {
    res.json(req.user);
});

// API kiểm tra quyền truy cập dành riêng cho Admin / Thủ thư
app.get('/api/admin/test',
    authenticate,
    authorize('super_admin', 'librarian'),
    (req, res) => {
        res.json({
            message: 'Truy cập Admin thành công',
            user: req.user
        });
    }
);

app.use((err, req, res, next) => {
    if (err && err.status === 403) {
        return res.status(403).json({ message: err.message });
    }
    return next(err);
});

const PORT = process.env.PORT || 3000;

// Hàm chạy tự động khi khởi động server: đảm bảo nâng cấp ràng buộc sức chứa 1000 cuốn và tạo đủ Index tối ưu
async function ensureDatabaseUpgrades() {
    try {
        // Kiểm tra nếu constraint cũ giới hạn dưới 1000 cuốn thì cập nhật lên BETWEEN 0 AND 1000
        await pool.query(`
            DO $$
            DECLARE
                constraint_name TEXT;
            BEGIN
                SELECT con.conname INTO constraint_name
                FROM pg_constraint con
                JOIN pg_class rel ON rel.oid = con.conrelid
                WHERE rel.relname = 'library_capacity'
                  AND con.contype = 'c'
                  AND pg_get_constraintdef(con.oid) LIKE '%total_copies%'
                  AND pg_get_constraintdef(con.oid) NOT LIKE '%1000%';

                IF constraint_name IS NOT NULL THEN
                    EXECUTE format('ALTER TABLE library_capacity DROP CONSTRAINT %I', constraint_name);
                    ALTER TABLE library_capacity
                    ADD CONSTRAINT library_capacity_total_copies_check
                    CHECK (total_copies BETWEEN 0 AND 1000);
                END IF;
            END $$;
        `);

        // Tạo các chỉ mục B-Tree (truy vấn nhanh bảng mượn/trả/log) và HNSW (tìm kiếm vector AI cực nhanh)
        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_book_copies_book_status ON book_copies(book_id, status);
            CREATE INDEX IF NOT EXISTS idx_borrow_requests_user_status ON borrow_requests(user_id, status);
            CREATE INDEX IF NOT EXISTS idx_loans_user_status_due ON loans(user_id, status, due_date);
            CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_book_embeddings_hnsw ON book_embeddings USING hnsw (embedding vector_cosine_ops);
        `);
    } catch (error) {
        console.error('Database upgrade warning:', error.message);
    }
}

app.listen(PORT, async () => {
    console.log(`Server đang chạy tại http://localhost:${PORT}`);
    await ensureDatabaseUpgrades();
});