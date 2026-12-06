# MÃ NGUỒN PLANTUML CHO TOÀN BỘ 8 SƠ ĐỒ (ĐỒNG BỘ 100% VỚI DỰ ÁN THỰC TẾ)
**Học phần:** Chuyên đề 1: Khai thác hệ cơ sở dữ liệu  
**Đề tài:** Hệ thống Quản lý Thư viện Thông minh (PostgreSQL 17 + pgvector, Node.js/Express, Vanilla JS)

---

## 📌 HƯỚNG DẪN SỬ DỤNG
- Tất cả 8 sơ đồ đã được xuất sẵn thành ảnh PNG độ phân giải cao trong thư mục [`docs/screenshots/`](screenshots/).
- Nếu muốn tự chỉnh sửa và xuất lại: mở [plantuml.com/plantuml](https://www.plantuml.com/plantuml), dán từng đoạn mã bên dưới và bấm **Submit**.

---

### HÌNH 3.1. SƠ ĐỒ THỰC THỂ QUAN HỆ VẬT LÝ (PHYSICAL ERD - ĐÚNG `database/schema.sql`)
```plantuml
@startuml
title SƠ ĐỒ THỰC THỂ QUAN HỆ VẬT LÝ (POSTGRESQL 17 + PGVECTOR)
hide empty methods
hide empty fields
skinparam roundcorner 5
skinparam linetype ortho
skinparam shadowing false

entity "users" as users {
    * id : serial <<PK>>
    --
    username : varchar(50) <<UK>>
    password_hash : text
    full_name : varchar(100)
    mssv : varchar(20) <<UK>>
    class_name : varchar(50)
    role : varchar(20)
    is_active : boolean
    token_version : int
    created_at : timestamp
}

entity "categories" as categories {
    * id : serial <<PK>>
    --
    name : varchar(100) <<UK>>
    description : text
}

entity "books" as books {
    * id : serial <<PK>>
    --
    title : varchar(255)
    author : varchar(150)
    * category_id : int <<FK>>
    publisher : varchar(150)
    publication_year : int
    description : text
    cover_url : text
    created_at : timestamp
}

entity "book_categories" as book_categories {
    * book_id : int <<PK, FK>>
    * category_id : int <<PK, FK>>
}

entity "book_embeddings" as book_embeddings {
    * book_id : int <<PK, FK>>
    --
    embedding : vector(384) <<pgvector, HNSW>>
    updated_at : timestamp
}

entity "book_copies" as book_copies {
    * id : serial <<PK>>
    --
    * book_id : int <<FK>>
    copy_code : varchar(30) <<UK>>
    status : varchar(20)
}

entity "borrow_requests" as borrow_requests {
    * id : serial <<PK>>
    --
    * user_id : int <<FK>>
    status : varchar(20)
    created_at : timestamp
    reviewed_by : int <<FK>>
    reviewed_at : timestamp
    rejection_reason : text
}

entity "borrow_request_items" as borrow_request_items {
    * id : serial <<PK>>
    --
    * request_id : int <<FK>>
    * book_id : int <<FK>>
    quantity : int
}

entity "loans" as loans {
    * id : serial <<PK>>
    --
    * request_id : int <<UK, FK>>
    * user_id : int <<FK>>
    * approved_by : int <<FK>>
    borrow_date : timestamp
    due_date : timestamp
    return_date : timestamp
    status : varchar(20)
}

entity "loan_items" as loan_items {
    * id : serial <<PK>>
    --
    * loan_id : int <<FK>>
    * copy_id : int <<FK>>
    return_date : timestamp
    status : varchar(20)
}

entity "activity_logs" as activity_logs {
    * id : serial <<PK>>
    --
    user_id : int <<FK>>
    action : varchar(100)
    details : text
    created_at : timestamp
}

entity "library_capacity" as library_capacity {
    * id : int <<PK>>
    --
    total_copies : int <<Trigger>>
}

books ||--o{ book_categories : "has"
categories ||--o{ book_categories : "contains"
books ||--|| book_embeddings : "vector_384"
books ||--o{ book_copies : "physical_copies"
users ||--o{ borrow_requests : "submits"
borrow_requests ||--|{ borrow_request_items : "includes"
books ||--o{ borrow_request_items : "requested"
borrow_requests ||--o| loans : "approved_into"
users ||--o{ loans : "borrows"
loans ||--|{ loan_items : "contains"
book_copies ||--o{ loan_items : "assigned_to"
users ||--o{ activity_logs : "logs"
@enduml
```

---

### HÌNH 3.2. SƠ ĐỒ USE CASE TỔNG QUÁT (USE CASE DIAGRAM)
```plantuml
@startuml
title SƠ ĐỒ USE CASE TỔNG QUÁT - HỆ THỐNG QUẢN LÝ THƯ VIỆN THÔNG MINH
left to right direction
skinparam packageStyle rectangle
skinparam shadowing false

actor "Độc giả\n(Reader)" as Reader
actor "Thủ thư / Admin\n(Librarian)" as Admin

rectangle "Hệ Thống Quản Lý Thư Viện Thông Minh" {
    (Đăng ký & Đăng nhập) as UC_Auth
    (Tra cứu danh mục sách) as UC_Browse
    (Tìm kiếm sách theo ngữ nghĩa\n- AI Semantic Search) as UC_Search
    (Xem chi tiết & Gợi ý\nsách tương đồng pgvector) as UC_Recommend
    (Lập phiếu mượn & Gửi yêu cầu) as UC_Borrow
    (Xem yêu cầu, sách đang mượn\n& Lịch sử trả) as UC_History

    (Quản lý đầu sách, danh mục\n& Bản sao vật lý) as UC_ManageBooks
    (Duyệt / Từ chối yêu cầu mượn) as UC_ApproveBorrow
    (Xác nhận trả sách &\nTheo dõi quá hạn) as UC_ReturnBook
    (Quản lý tài khoản & Khóa thẻ) as UC_ManageUsers
    (Xem thống kê kho & Biểu đồ) as UC_Stats
    (Xem nhật ký hoạt động\n- Audit Trail) as UC_AuditLogs

    UC_Search ..> UC_Recommend : <<include>>
    UC_Browse ..> UC_Recommend : <<include>>
    UC_ReturnBook ..> UC_Stats : <<extend>>
}

Reader --> UC_Auth
Reader --> UC_Browse
Reader --> UC_Search
Reader --> UC_Recommend
Reader --> UC_Borrow
Reader --> UC_History

Admin --> UC_Auth
Admin --> UC_ManageBooks
Admin --> UC_ApproveBorrow
Admin --> UC_ReturnBook
Admin --> UC_ManageUsers
Admin --> UC_Stats
Admin --> UC_AuditLogs
@enduml
```

---

### HÌNH 3.3. SƠ ĐỒ TUẦN TỰ GIAO DỊCH DUYỆT MƯỢN SÁCH ACID (SEQUENCE DIAGRAM)
```plantuml
@startuml
title SƠ ĐỒ TUẦN TỰ GIAO DỊCH DUYỆT MƯỢN SÁCH (ACID TRANSACTION)
autonumber
skinparam shadowing false

actor "Thủ thư\n(Librarian)" as Admin
participant "Giao diện Web\n(Admin HTML/JS)" as FE
participant "Backend API\n(Node.js + Express)" as BE
database "PostgreSQL 17\n(Neon Cloud)" as DB

Admin -> FE : Nhấn "Duyệt" yêu cầu mượn (#id)
activate FE
FE -> BE : PATCH /api/borrow-requests/:id/approve (JWT)
activate BE

note over BE : BẮT ĐẦU GIAO DỊCH CSDL (ACID)\nKiểm tra hạn mức, quá hạn & khóa bản sao

BE -> DB : BEGIN TRANSACTION
activate DB
BE -> DB : SELECT * FROM borrow_requests WHERE id = $1 FOR UPDATE
BE -> DB : SELECT id, is_active, role FROM users WHERE id = $1 FOR UPDATE
BE -> DB : Kiểm tra số sách đang mượn (< 3) và tình trạng quá hạn
BE -> DB : SELECT id, copy_code FROM book_copies\nWHERE book_id = $1 AND status = 'available'\nORDER BY id LIMIT $2 FOR UPDATE
note right of DB : Row-level Lock trên từng bản sao\nngăn 2 giao dịch cùng cấp 1 cuốn vật lý
DB --> BE : Trả về danh sách bản sao khả dụng

alt Đủ bản sao khả dụng & hợp lệ
    BE -> DB : INSERT INTO loans (request_id, user_id, approved_by, due_date = +14 ngày, 'active')
    BE -> DB : INSERT INTO loan_items (loan_id, copy_id, 'borrowed')
    BE -> DB : UPDATE book_copies SET status = 'on_loan' WHERE id = copy.id
    BE -> DB : UPDATE borrow_requests SET status = 'approved', reviewed_by, reviewed_at
    BE -> DB : COMMIT TRANSACTION
    DB --> BE : Giao dịch thành công
    BE --> FE : 200 OK ("Duyệt yêu cầu mượn sách thành công")
    FE --> Admin : Cập nhật trạng thái Đã phê duyệt & trừ tồn kho
else Thiếu bản sao / Quá hạn / Vượt giới hạn
    BE -> DB : ROLLBACK TRANSACTION
    note right of DB : Hủy toàn bộ thay đổi,\ngiữ nguyên trạng thái kho ban đầu
    DB --> BE : Đã khôi phục giao dịch
    BE --> FE : 409 Conflict ("Không đủ số lượng sách" / "Vượt giới hạn")
    FE --> Admin : Hiển thị thông báo từ chối
end
deactivate DB
deactivate BE
deactivate FE
@enduml
```

---

### HÌNH 3.4. SƠ ĐỒ KIẾN TRÚC HỆ THỐNG (SYSTEM ARCHITECTURE)
```plantuml
@startuml
title SƠ ĐỒ KIẾN TRÚC HỆ THỐNG QUẢN LÝ THƯ VIỆN THÔNG MINH
skinparam componentStyle uml2
skinparam shadowing false

package "Tầng Trình Diễn (Presentation Layer - Netlify)" {
    [Web Client\n(HTML5 + CSS3 + Vanilla JS)] as WebClient
    [Phân hệ Độc giả\n(reader.html)] as ReaderUI
    [Phân hệ Quản trị\n(admin.html + Chart.js)] as AdminUI
    WebClient ..> ReaderUI
    WebClient ..> AdminUI
}

package "Tầng Ứng Dụng (Application Layer - Node.js + Express.js)" {
    [Express Router & CORS] as Gateway
    [Auth Middleware\n(JWT + Bcrypt)] as AuthSvc
    [Library Business & ACID\n(Books, Copies, Requests, Loans)] as BizSvc
    [Semantic Search & Sync\n(search.js, bookEmbedding.js)] as SearchSvc

    Gateway --> AuthSvc
    Gateway --> BizSvc
    Gateway --> SearchSvc
}

package "Tầng Xử Lý AI (AI Embedding Engine)" {
    [@huggingface/transformers\nModel: Xenova/multilingual-e5-small\n(Vector 384 chiều, CPU q8)] as EmbedModel
}

package "Tầng Dữ Liệu (Data Layer - PostgreSQL 17 + pgvector)" {
    database "PostgreSQL 17 Core" {
        [9 Bảng Nghiệp Vụ\n(users, books, book_copies,\nborrow_requests, loans, ...)] as RelationalDB
        [Chỉ mục B-Tree Index &\nTrigger library_capacity (<= 1000)] as BTreeIdx
        RelationalDB .. BTreeIdx
    }
    database "Extension: pgvector" {
        [Bảng book_embeddings\n(embedding VECTOR(384))] as VectorStore
        [Chỉ mục HNSW Index\n(vector_cosine_ops)] as HNSWIdx
        VectorStore .. HNSWIdx
    }
}

WebClient --> Gateway : HTTP / RESTful API (JSON + Bearer JWT)
BizSvc --> RelationalDB : SQL Queries & ACID Transactions
SearchSvc --> EmbedModel : Văn bản (query: / passage:) -> Vector 384 chiều
SearchSvc --> VectorStore : SQL: 1 - (embedding <=> $1::vector)\nORDER BY embedding <=> $1::vector
@enduml
```

---

### HÌNH 3.5. QUY TRÌNH TẠO VÀ LƯU VECTOR EMBEDDING (DATA PIPELINE)
```plantuml
@startuml
title QUY TRÌNH TẠO VÀ LƯU VECTOR EMBEDDING (DATA PIPELINE)
skinparam shadowing false

start
:Thủ thư thêm hoặc cập nhật sách\n(Title, Author, Categories, Publisher, Year, Description, Cover);
:Backend kiểm tra tính hợp lệ (validateBook);
if (Dữ liệu hợp lệ?) then (Có)
    :Lưu / Cập nhật bản ghi vào bảng books & book_categories\n(trong ACID Transaction);
    :Gọi hàm syncBookEmbedding(bookId) và createBookText(book)\nGhép: Tên sách + Tác giả + Danh mục + NXB + Năm + Mô tả;
    :Gửi chuỗi với tiền tố "passage:" đến\n@huggingface/transformers (Xenova/multilingual-e5-small);
    :Sinh chuỗi Vector chuẩn hóa 384 chiều\n[0.0124, -0.0451, ..., 0.0891];
    :Thực thi SQL Upsert vào bảng book_embeddings:\nINSERT INTO book_embeddings(book_id, embedding)\nVALUES ($1, $2::vector) ON CONFLICT (book_id) DO UPDATE ...;
    :PostgreSQL tự động cập nhật Vector vào\nChỉ mục HNSW (idx_book_embeddings_hnsw);
    :Trả về JSON thông báo thêm/cập nhật sách thành công;
    stop
else (Không)
    :Trả về 400 Bad Request ("Thông tin sách không hợp lệ");
    stop
endif
@enduml
```

---

### HÌNH 3.6. SƠ ĐỒ HOẠT ĐỘNG TÌM KIẾM SÁCH THEO NGỮ NGHĨA (SEMANTIC SEARCH)
```plantuml
@startuml
title SƠ ĐỒ HOẠT ĐỘNG TÌM KIẾM SÁCH THEO NGỮ NGHĨA (SEMANTIC SEARCH)
skinparam shadowing false

|Độc giả (Web UI)|
start
:Nhập câu truy vấn bằng ngôn ngữ tự nhiên\n(VD: "Tìm hiểu về cơ sở dữ liệu");
:Bấm nút "Tìm kiếm AI";
:Gửi request: GET /api/search?q=...&limit=10;

|Backend API (Express)|
:Xác thực JWT và kiểm tra chuỗi query (<= 500 ký tự);
:Gọi generateEmbedding(query, 'query');

|Mô hình AI Embedding|
:Tiền tố hóa "query: <nội dung>" và chạy\nXenova/multilingual-e5-small (pooling mean, normalize);
:Trả về Query Vector 384 chiều;

|PostgreSQL 17 (pgvector)|
:Quét chỉ mục HNSW trên book_embeddings(embedding);
:Tính độ tương đồng Cosine: 1 - (be.embedding <=> $1::vector);
:Lọc ngưỡng >= 0.68 và JOIN books, book_categories, book_copies;
:Sắp xếp theo khoảng cách gần nhất, lấy LIMIT 10 kết quả;
:Trả bảng dữ liệu kèm điểm similarity;

|Backend API (Express)|
:Đóng gói JSON { query, total_results, results };
:Trả về 200 OK cho Giao diện Độc giả;

|Độc giả (Web UI)|
:Hiển thị lưới thẻ sách kèm điểm tương đồng Cosine\n(VD: 0.868) và nút "Chi tiết" / "Chọn mượn";
stop
@enduml
```

---

### HÌNH 3.7. SƠ ĐỒ QUY TRÌNH NGHIỆP VỤ MƯỢN VÀ TRẢ SÁCH TỔNG THỂ
```plantuml
@startuml
title QUY TRÌNH NGHIỆP VỤ MƯỢN VÀ TRẢ SÁCH TỔNG THỂ
skinparam shadowing false

|Độc giả (Reader)|
start
:Tìm sách (Thủ công hoặc Tìm kiếm AI) và bấm "Chọn mượn";
:Kiểm tra giỏ mượn & bấm "Xác nhận gửi";

|Hệ thống (Backend + DB)|
:Kiểm tra điều kiện: không có sách quá hạn\nvà tổng số đang mượn + yêu cầu <= 3 cuốn;
:Tạo phiếu yêu cầu (borrow_requests) trạng thái "pending";

|Thủ thư (Librarian / Admin)|
:Xem danh sách yêu cầu chờ duyệt;
if (Đủ bản sao khả dụng & hợp lệ?) then (Phê duyệt)
    :Bấm "Duyệt" (PATCH /approve - Giao dịch ACID + FOR UPDATE);
    :Tạo phiếu mượn (loans) hạn trả +14 ngày,\ngán mã bản sao (book_copies) sang trạng thái "on_loan";
else (Từ chối)
    :Nhập lý do và bấm "Từ chối" (status = "rejected");
    stop
endif

|Độc giả (Reader)|
:Nhận và đọc sách trong thời hạn 14 ngày;
:Mang sách đến quầy thư viện để trả;

|Thủ thư (Librarian / Admin)|
:Kiểm tra sách thực tế (theo dõi trạng thái\ntrên tab Đang mượn hoặc Sách quá hạn);
:Bấm "Trả sách" (từng cuốn) hoặc "Trả tất cả";

|Hệ thống (Backend + DB)|
:Bắt đầu Transaction (FOR UPDATE trên loans & loan_items);
:Cập nhật loan_items.status = 'returned' & return_date;
:Cập nhật book_copies.status = 'available' (hoàn trả tồn kho);
if (Tất cả cuốn trong phiếu đã trả?) then (Đủ)
    :Cập nhật loans.status = 'returned' & hoàn tất phiếu;
else (Còn sách chưa trả)
    :Giữ loans.status = 'active' cho đến khi trả hết;
endif
:Nếu độc giả trả hết sách quá hạn -> tự động mở lại quyền mượn;
stop
@enduml
```

---

### HÌNH 3.8. SƠ ĐỒ TRIỂN KHAI HỆ THỐNG TRÊN NỀN TẢNG ĐÁM MÂY (DEPLOYMENT DIAGRAM)
```plantuml
@startuml
title SƠ ĐỒ TRIỂN KHAI HỆ THỐNG TRÊN NỀN TẢNG ĐÁM MÂY (CLOUD DEPLOYMENT)
skinparam shadowing false

node "Thiết Bị Người Dùng (Client Device)" {
    artifact "Trình duyệt Web\n(Chrome / Edge / Firefox)" {
        component "Frontend Web App\n(HTML5, CSS3, Vanilla JS)"
    }
}

cloud "Netlify Hosting & CDN" {
    node "Static Web Server" {
        artifact "quanlythuvienmoi.netlify.app\n(index.html, reader.html, admin.html, images/)" as NetlifyApp
    }
}

cloud "Render Cloud Platform (PaaS)" {
    node "Node.js Web Service Container" {
        artifact "quanlythuvien-backend-r6lo.onrender.com\n(Express.js REST API, Auth JWT/Bcrypt)" as RenderAPI
        component "AI Embedding Engine\n(@huggingface/transformers\nXenova/multilingual-e5-small)" as AIWorker
        RenderAPI ..> AIWorker : Nạp mô hình CPU (q8)
    }
}

cloud "Neon Serverless Postgres Cloud" {
    node "Database Cluster" {
        database "PostgreSQL 17 Server\n(TLS/SSL Connection Pool)" {
            component "9 Bảng Quan Hệ +\nTrigger library_capacity"
            component "Extension: pgvector\n(Chỉ mục HNSW & Vector 384 chiều)"
        }
    }
}

"Frontend Web App\n(HTML5, CSS3, Vanilla JS)" <-- NetlifyApp : Tải giao diện tĩnh (HTTPS)
"Frontend Web App\n(HTML5, CSS3, Vanilla JS)" --> RenderAPI : RESTful API Calls (HTTPS + JSON + Bearer JWT)
RenderAPI --> "PostgreSQL 17 Server\n(TLS/SSL Connection Pool)" : TCP/SSL Pool (pg driver / DATABASE_URL)
@enduml
```
