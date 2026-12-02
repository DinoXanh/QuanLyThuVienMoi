BEGIN;

-- Nâng sức chứa tối đa của thư viện từ 100 lên 1000 bản sao vật lý
DO $$
DECLARE
    constraint_name TEXT;
BEGIN
    SELECT con.conname INTO constraint_name
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    WHERE rel.relname = 'library_capacity'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) LIKE '%total_copies%';

    IF constraint_name IS NOT NULL THEN
        EXECUTE format('ALTER TABLE library_capacity DROP CONSTRAINT %I', constraint_name);
    END IF;
END $$;

ALTER TABLE library_capacity
ADD CONSTRAINT library_capacity_total_copies_check
CHECK (total_copies BETWEEN 0 AND 1000);

-- Đồng bộ lại bộ đếm từ bảng book_copies thực tế
UPDATE library_capacity
SET total_copies = (SELECT COUNT(*)::int FROM book_copies)
WHERE id = 1;

-- Bổ sung chỉ mục B-Tree và HNSW tối ưu hiệu năng truy vấn
CREATE INDEX IF NOT EXISTS idx_book_copies_book_status
ON book_copies(book_id, status);

CREATE INDEX IF NOT EXISTS idx_borrow_requests_user_status
ON borrow_requests(user_id, status);

CREATE INDEX IF NOT EXISTS idx_loans_user_status_due
ON loans(user_id, status, due_date);

CREATE INDEX IF NOT EXISTS idx_book_embeddings_hnsw
ON book_embeddings USING hnsw (embedding vector_cosine_ops);

COMMIT;
