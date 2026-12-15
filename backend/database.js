/**
 * FILE: backend/database.js
 * CHỨC NĂNG: Khởi tạo Pool kết nối PostgreSQL (pg) dùng chung cho toàn bộ Backend
 * GHI CHÚ: Ưu tiên dùng chuỗi DATABASE_URL (khi chạy trên Cloud Neon/Render),
 *          nếu không có thì đọc từng biến môi trường riêng lẻ ở máy cục bộ.
 */
require('dotenv').config();

const { Pool } = require('pg');

const pool = new Pool(
    process.env.DATABASE_URL
        ? {
            connectionString: process.env.DATABASE_URL
        }
        : {
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        }
);

module.exports = pool;