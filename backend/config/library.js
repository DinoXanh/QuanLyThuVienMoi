/**
 * FILE: backend/config/library.js
 * CHỨC NĂNG: Lưu các hằng số quy định nghiệp vụ cốt lõi của thư viện (khóa cứng bằng Object.freeze)
 */
module.exports = Object.freeze({
    MAX_BORROW_BOOKS: 3,          // Số sách tối đa 1 độc giả được phép giữ cùng lúc
    LOAN_DURATION_DAYS: 14,       // Thời hạn mượn tiêu chuẩn: 14 ngày kể từ lúc duyệt
    BLOCK_OVERDUE_BORROWING: true,// Chặn mượn sách mới nếu độc giả đang có sách quá hạn chưa trả
    MAX_LIBRARY_CAPACITY: 1000    // Sức chứa vật lý tối đa của kho thư viện (1000 cuốn)
});