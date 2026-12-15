-- =========================================================================
-- FILE: database/schema.sql
-- CHỨC NĂNG: Kịch bản khởi tạo toàn bộ 12 bảng, khóa ngoại, chỉ mục & Trigger
--            cho hệ quản trị cơ sở dữ liệu PostgreSQL 17 + pgvector
-- =========================================================================
BEGIN;

-- Kích hoạt extension pgvector để lưu trữ và tìm kiếm vector AI (384 chiều)
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Bảng người dùng (Quản trị viên cấp cao, Thủ thư, Độc giả)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    mssv VARCHAR(20) UNIQUE,
    class_name VARCHAR(50),
    role VARCHAR(20) NOT NULL DEFAULT 'reader'
        CHECK (role IN ('super_admin', 'librarian', 'reader')),
    is_active BOOLEAN DEFAULT TRUE,
    token_version INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bảng danh mục thể loại sách
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

-- 3. Bảng đầu sách (thông tin chung về tựa sách, tác giả, NXB, mô tả, ảnh bìa)
CREATE TABLE books (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(150) NOT NULL,
    category_id INT REFERENCES categories(id),
    publisher VARCHAR(150),
    publication_year INT,
    description TEXT,
    cover_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Bảng trung gian N-N giữa sách và danh mục (1 đầu sách có thể thuộc nhiều danh mục)
CREATE TABLE book_categories (
    book_id INT NOT NULL REFERENCES books(id)
        ON DELETE CASCADE,
    category_id INT NOT NULL REFERENCES categories(id)
        ON DELETE RESTRICT,
    PRIMARY KEY (book_id, category_id)
);

CREATE INDEX idx_book_categories_category_id
ON book_categories(category_id);

-- 5. Bảng bản sao vật lý từng cuốn sách ngoài thực tế (gắn mã cá biệt copy_code duy nhất)
CREATE TABLE book_copies (
    id SERIAL PRIMARY KEY,
    book_id INT NOT NULL REFERENCES books(id),
    copy_code VARCHAR(30) UNIQUE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'available'
        CHECK (status IN ('available', 'on_loan'))
);

-- 6. Bảng yêu cầu mượn sách do độc giả gửi lên chờ thủ thư xử lý
CREATE TABLE borrow_requests (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending', 'approved', 'rejected', 'cancelled'
        )),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_by INT REFERENCES users(id),
    reviewed_at TIMESTAMP,
    rejection_reason TEXT
);

-- 7. Bảng chi tiết sách và số lượng nằm trong mỗi yêu cầu mượn
CREATE TABLE borrow_request_items (
    id SERIAL PRIMARY KEY,
    request_id INT NOT NULL REFERENCES borrow_requests(id),
    book_id INT NOT NULL REFERENCES books(id),
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    UNIQUE (request_id, book_id)
);

-- 8. Bảng phiếu mượn chính thức (tạo tự động khi Thủ thư phê duyệt yêu cầu mượn)
CREATE TABLE loans (
    id SERIAL PRIMARY KEY,
    request_id INT UNIQUE NOT NULL REFERENCES borrow_requests(id),
    user_id INT NOT NULL REFERENCES users(id),
    approved_by INT NOT NULL REFERENCES users(id),
    borrow_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    due_date TIMESTAMP NOT NULL,
    return_date TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'returned'))
);

-- 9. Bảng chi tiết từng bản sao vật lý đang được mượn/trả trong mỗi phiếu mượn
CREATE TABLE loan_items (
    id SERIAL PRIMARY KEY,
    loan_id INT NOT NULL REFERENCES loans(id),
    copy_id INT NOT NULL REFERENCES book_copies(id),
    return_date TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'borrowed'
        CHECK (status IN ('borrowed', 'returned')),
    UNIQUE (loan_id, copy_id)
);

-- Chỉ mục duy nhất có điều kiện: Đảm bảo 1 bản sao vật lý không bao giờ bị mượn trùng 2 lần cùng lúc
CREATE UNIQUE INDEX unique_active_copy
ON loan_items(copy_id)
WHERE status = 'borrowed';

-- 10. Bảng nhật ký hoạt động (Audit Trail) ghi vết các thao tác quan trọng của người dùng & quản trị viên
CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    details TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at
ON activity_logs(created_at DESC);

-- 11. Bảng lưu vector ngữ nghĩa 384 chiều của từng đầu sách phục vụ Tìm kiếm AI & Gợi ý tương đồng
CREATE TABLE book_embeddings (
    book_id INT PRIMARY KEY REFERENCES books(id)
        ON DELETE CASCADE,
    embedding VECTOR(384),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- B-Tree & HNSW Indexes for query and vector search optimization
CREATE INDEX IF NOT EXISTS idx_book_copies_book_status
ON book_copies(book_id, status);

CREATE INDEX IF NOT EXISTS idx_borrow_requests_user_status
ON borrow_requests(user_id, status);

CREATE INDEX IF NOT EXISTS idx_loans_user_status_due
ON loans(user_id, status, due_date);

CREATE INDEX IF NOT EXISTS idx_book_embeddings_hnsw
ON book_embeddings USING hnsw (embedding vector_cosine_ops);

-- 12. Bảng kiểm soát tổng sức chứa sách vật lý của thư viện (tối đa 1000 cuốn)
CREATE TABLE library_capacity (
    id INT PRIMARY KEY CHECK (id = 1),
    total_copies INT NOT NULL DEFAULT 0
        CHECK (total_copies BETWEEN 0 AND 1000)
);

INSERT INTO library_capacity (id, total_copies)
VALUES (1, 0);

-- Hàm Trigger PL/pgSQL: Tự động cộng/trừ total_copies khi thêm hoặc xóa bản sao sách
CREATE FUNCTION update_library_capacity()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE library_capacity
        SET total_copies = total_copies + 1
        WHERE id = 1;
        RETURN NEW;
    ELSE
        UPDATE library_capacity
        SET total_copies = total_copies - 1
        WHERE id = 1;
        RETURN OLD;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER manage_library_capacity
AFTER INSERT OR DELETE ON book_copies
FOR EACH ROW
EXECUTE FUNCTION update_library_capacity();

COMMIT;