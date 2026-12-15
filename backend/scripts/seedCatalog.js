/**
 * SCRIPT: backend/scripts/seedCatalog.js
 * CHỨC NĂNG: Script tự động nạp dữ liệu mẫu gồm 30 đầu sách (S001–S030),
 *            danh mục, ảnh bìa và bản sao vật lý thông qua REST API.
 */
const API_URL = process.env.API_URL || 'https://quanlythuvien-backend-r6lo.onrender.com/api';
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'NTP21042004@';

const CATALOG = [
    { code: 'S001', title: 'Lập Trình Hướng Đối Tượng Với Java', author: 'Phạm Văn Ất', category: 'Công nghệ thông tin', publisher: 'NXB Khoa học và Kỹ thuật', year: 2021, qty: 15, cover: 'images/s001.jpg', description: 'Giáo trình trình bày chi tiết tư duy lập trình hướng đối tượng (OOP) với ngôn ngữ Java: lớp, đối tượng, tính đóng gói, kế thừa, đa hình, interface, xử lý ngoại lệ và lập trình giao diện ứng dụng.' },
    { code: 'S002', title: 'Nhập Môn Cơ Sở Dữ Liệu', author: 'Lê Tiến Vương', category: 'Công nghệ thông tin', publisher: 'NXB Giáo dục Việt Nam', year: 2020, qty: 20, cover: 'images/s002.png', description: 'Tài liệu nền tảng về hệ quản trị cơ sở dữ liệu quan hệ, mô hình thực thể kết hợp (ERD), chuẩn hóa dữ liệu, đại số quan hệ, ngôn ngữ truy vấn SQL và tối ưu hóa chỉ mục.' },
    { code: 'S003', title: 'Clean Code - Mã Sạch Và Con Đường Trở Thành Lập Trình Viên Giỏi', author: 'Robert C. Martin', category: 'Công nghệ thông tin', publisher: 'NXB Dân Trí', year: 2022, qty: 10, cover: 'images/s003.png', description: 'Cuốn sách kinh điển hướng dẫn các nguyên tắc viết mã nguồn sạch, đặt tên biến, tách hàm, cấu trúc lớp, xử lý lỗi và tái cấu trúc code (refactoring) chuyên nghiệp.' },
    { code: 'S004', title: 'Cấu Trúc Dữ Liệu Và Giải Thuật', author: 'Đỗ Xuân Lôi', category: 'Công nghệ thông tin', publisher: 'NXB Đại học Quốc gia Hà Nội', year: 2019, qty: 18, cover: 'images/s004.jpg', description: 'Nghiên cứu chuyên sâu về mảng, danh sách liên kết, ngăn xếp, hàng đợi, cây nhị phân tìm kiếm, cây cân bằng B-Tree, đồ thị và các thuật toán sắp xếp, tìm kiếm.' },
    { code: 'S005', title: 'Thiết Kế Hệ Thống Dữ Liệu Lớn', author: 'Martin Kleppmann', category: 'Công nghệ thông tin', publisher: 'NXB Thế Giới', year: 2023, qty: 8, cover: 'images/s005.png', description: 'Phân tích kiến trúc các hệ thống xử lý dữ liệu quy mô lớn: tính nhất quán, giao dịch ACID, nhân bản dữ liệu (replication), phân mảnh (partitioning) và xử lý luồng thời gian thực.' },
    { code: 'S006', title: 'Số Đỏ', author: 'Vũ Trọng Phụng', category: 'Văn học Việt Nam', publisher: 'NXB Văn học', year: 2018, qty: 12, cover: 'images/s006.png', description: 'Tiểu thuyết trào phúng xuất sắc của văn học Việt Nam hiện đại, châm biếm sâu cay xã hội tư sản thành thị nửa Tây nửa ta qua nhân vật Xuân Tóc Đỏ.' },
    { code: 'S007', title: 'Chí Phèo', author: 'Nam Cao', category: 'Văn học Việt Nam', publisher: 'NXB Văn học', year: 2019, qty: 14, cover: 'images/s007.png', description: 'Tác phẩm hiện thực phê phán kinh điển khắc họa bi kịch bị tha hóa của người nông dân lương thiện ở nông thôn Việt Nam trước Cách mạng tháng Tám.' },
    { code: 'S008', title: 'Dế Mèn Phiêu Lưu Ký', author: 'Tô Hoài', category: 'Văn học thiếu nhi', publisher: 'NXB Kim Đồng', year: 2020, qty: 25, cover: 'images/s008.jpg', description: 'Hành trình phiêu lưu đầy bài học trưởng thành, tình bạn và khát vọng hòa bình của chú Dế Mèn qua thế giới loài vật sinh động.' },
    { code: 'S009', title: 'Mắt Biếc', author: 'Nguyễn Nhật Ánh', category: 'Văn học Việt Nam', publisher: 'NXB Trẻ', year: 2021, qty: 20, cover: 'images/s009.png', description: 'Câu chuyện tình cảm trong sáng nhưng đầy day dứt giữa Ngạn và Hà Lan gắn liền với ký ức làng Đo Đo và tuổi học trò.' },
    { code: 'S010', title: 'Cho Tôi Xin Một Vé Đi Tuổi Thơ', author: 'Nguyễn Nhật Ánh', category: 'Văn học Việt Nam', publisher: 'NXB Trẻ', year: 2022, qty: 16, cover: 'images/s010.jpg', description: 'Tác phẩm đưa người đọc trở về thế giới tuổi thơ hồn nhiên, ngộ nghĩnh với những trò chơi và góc nhìn trong trẻo về cuộc sống.' },
    { code: 'S011', title: 'Nhà Giả Kim', author: 'Paulo Coelho', category: 'Văn học nước ngoài', publisher: 'NXB Hội Nhà Văn', year: 2020, qty: 22, cover: 'images/s011.jpg', description: 'Hành trình theo đuổi vận mệnh và lắng nghe tiếng gọi của trái tim của chàng trai chăn cừu Santiago từ Tây Ban Nha đến kim tự tháp Ai Cập.' },
    { code: 'S012', title: 'Tuổi Trẻ Đáng Giá Bao Nhiêu', author: 'Rosie Nguyễn', category: 'Kỹ năng sống', publisher: 'NXB Hội Nhà Văn', year: 2019, qty: 18, cover: 'images/s012.jpg', description: 'Cẩm nang truyền cảm hứng cho người trẻ Việt Nam về tinh thần tự học, trải nghiệm thực tế, rèn luyện kỹ năng và định hướng sự nghiệp.' },
    { code: 'S013', title: 'Đắc Nhân Tâm', author: 'Dale Carnegie', category: 'Kỹ năng sống', publisher: 'NXB Tổng hợp TP.HCM', year: 2021, qty: 30, cover: 'images/s013.png', description: 'Nghệ thuật giao tiếp, ứng xử khéo léo, lắng nghe chân thành và tạo dựng mối quan hệ bền vững trong công việc và đời sống.' },
    { code: 'S014', title: 'Thói Quen Nguyên Tử', author: 'James Clear', category: 'Kỹ năng sống', publisher: 'NXB Thế Giới', year: 2022, qty: 15, cover: 'images/s014.png', description: 'Phương pháp khoa học giúp xây dựng thói quen tốt và loại bỏ thói quen xấu thông qua những cải tiến nhỏ 1% mỗi ngày.' },
    { code: 'S015', title: 'Tư Duy Nhanh Và Chậm', author: 'Daniel Kahneman', category: 'Tâm lý học', publisher: 'NXB Thế Giới', year: 2021, qty: 10, cover: 'images/s015.png', description: 'Công trình nghiên cứu tâm lý học hành vi về hai hệ thống tư duy của não bộ con người và các thiên kiến nhận thức khi ra quyết định.' },
    { code: 'S016', title: 'Cha Giàu Cha Nghèo', author: 'Robert T. Kiyosaki', category: 'Kinh tế - Tài chính', publisher: 'NXB Trẻ', year: 2020, qty: 14, cover: 'images/s016.png', description: 'Kiến thức tài chính cá nhân, tư duy đầu tư, phân biệt tài sản và tiêu sản giúp xây dựng nền tảng tự do tài chính bền vững.' },
    { code: 'S017', title: 'Tâm Lý Học Về Tiền', author: 'Morgan Housel', category: 'Kinh tế - Tài chính', publisher: 'NXB Dân Trí', year: 2022, qty: 12, cover: 'images/s017.png', description: '19 câu chuyện ngắn sắc bén khám phá cách hành vi, cảm xúc và tâm lý con người tác động đến quản lý tài chính và đầu tư.' },
    { code: 'S018', title: 'Kinh Tế Học Hài Hước', author: 'Steven D. Levitt', category: 'Kinh tế - Tài chính', publisher: 'NXB Lao Động', year: 2019, qty: 9, cover: 'images/s018.png', description: 'Góc nhìn kinh tế học ứng dụng thú vị lý giải những hiện tượng đời sống bất ngờ thông qua dữ liệu thống kê và phân tích động cơ.' },
    { code: 'S019', title: 'Nguyên Lý Marketing', author: 'Philip Kotler', category: 'Kinh tế - Quản trị', publisher: 'NXB Lao Động Xã Hội', year: 2021, qty: 15, cover: 'images/s019.jpg', description: 'Giáo trình chuẩn mực về marketing hiện đại: nghiên cứu thị trường, phân khúc khách hàng, định vị thương hiệu và chiến lược 4P trong kỷ nguyên số.' },
    { code: 'S020', title: 'Khởi Nghiệp Tinh Gọn', author: 'Eric Ries', category: 'Kinh tế - Quản trị', publisher: 'NXB Tổng hợp TP.HCM', year: 2020, qty: 11, cover: 'images/s020.png', description: 'Phương pháp xây dựng doanh nghiệp khởi nghiệp theo chu trình Xây dựng - Đo lường - Học hỏi nhằm giảm thiểu rủi ro và tối ưu sản phẩm.' },
    { code: 'S021', title: 'Sapiens - Lược Sử Loài Người', author: 'Yuval Noah Harari', category: 'Lịch sử - Khoa học', publisher: 'NXB Tri Thức', year: 2021, qty: 13, cover: 'images/s021.jpg', description: 'Bức tranh toàn cảnh lịch sử tiến hóa của loài Homo sapiens từ cuộc cách mạng nhận thức, nông nghiệp đến khoa học và công nghệ hiện đại.' },
    { code: 'S022', title: 'Lược Sử Thời Gian', author: 'Stephen Hawking', category: 'Khoa học vũ trụ', publisher: 'NXB Trẻ', year: 2019, qty: 10, cover: 'images/s022.png', description: 'Tác phẩm khoa học đại chúng nổi tiếng giải thích các khái niệm về Vụ Nổ Lớn (Big Bang), hố đen vũ trụ, không-thời gian và cơ học lượng tử.' },
    { code: 'S023', title: 'Vũ Trụ Trong Vỏ Hạt Dẻ', author: 'Stephen Hawking', category: 'Khoa học vũ trụ', publisher: 'NXB Trẻ', year: 2020, qty: 8, cover: 'images/s023.jpg', description: 'Những khám phá mới mẻ về vật lý lý thuyết, thuyết tương đối, lý thuyết dây và tương lai của vũ trụ qua ngôn ngữ dễ tiếp cận.' },
    { code: 'S024', title: 'Bách Khoa Toàn Thư Lịch Sử Thế Giới', author: 'Nhiều tác giả', category: 'Lịch sử', publisher: 'NXB Kim Đồng', year: 2022, qty: 7, cover: 'images/s024.jpg', description: 'Hệ thống tư liệu trực quan về các nền văn minh cổ đại, trung đại, cận đại và các cột mốc lịch sử quan trọng của nhân loại.' },
    { code: 'S025', title: 'Đại Việt Sử Ký Toàn Thư', author: 'Ngô Sĩ Liên', category: 'Lịch sử Việt Nam', publisher: 'NXB Khoa học Xã hội', year: 2018, qty: 6, cover: 'images/s025.jpg', description: 'Bộ quốc sử biên niên trọng yếu ghi chép lịch sử dân tộc Việt Nam từ thời Hồng Bàng đến triều đại nhà Lê.' },
    { code: 'S026', title: 'Hoàng Tử Bé', author: 'Antoine de Saint-Exupéry', category: 'Văn học thiếu nhi', publisher: 'NXB Kim Đồng', year: 2021, qty: 20, cover: 'images/s026.png', description: 'Câu chuyện triết lý nhẹ nhàng nhưng sâu sắc về tình bạn, tình yêu và ý nghĩa cuộc sống qua ánh nhìn trong sáng của Hoàng Tử Bé.' },
    { code: 'S027', title: 'Harry Potter Và Hòn Đá Phù Thủy', author: 'J.K. Rowling', category: 'Văn học nước ngoài', publisher: 'NXB Trẻ', year: 2022, qty: 15, cover: 'images/s027.jpg', description: 'Tập mở đầu loạt tiểu thuyết giả tưởng kỳ diệu về cậu bé phù thủy Harry Potter tại Trường Pháp thuật và Ma thuật Hogwarts.' },
    { code: 'S028', title: 'Tiếng Anh Giao Tiếp Cho Người Mới Bắt Đầu', author: 'Trang Anh', category: 'Ngoại ngữ', publisher: 'NXB Hồng Đức', year: 2021, qty: 18, cover: 'images/s028.png', description: 'Hướng dẫn phát âm chuẩn, mẫu câu hội thoại thông dụng và phản xạ giao tiếp tiếng Anh thực tế trong học tập và công việc.' },
    { code: 'S029', title: 'Giải Thích Ngữ Pháp Tiếng Anh', author: 'Mai Lan Hương', category: 'Ngoại ngữ', publisher: 'NXB Đà Nẵng', year: 2020, qty: 25, cover: 'images/s029.png', description: 'Hệ thống hóa toàn bộ kiến thức ngữ pháp tiếng Anh từ cơ bản đến nâng cao kèm bài tập thực hành có đáp án chi tiết.' },
    { code: 'S030', title: 'Giáo Trình Triết Học Mác - Lênin', author: 'Bộ Giáo dục và Đào tạo', category: 'Giáo trình đại học', publisher: 'NXB Chính trị Quốc gia', year: 2021, qty: 40, cover: 'images/s030.jpg', description: 'Giáo trình chuẩn dùng cho sinh viên các trường đại học, trình bày chủ nghĩa duy vật biện chứng, duy vật lịch sử và phương pháp luận khoa học.' }
];

async function request(endpoint, method = 'GET', body = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_URL}${endpoint}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const err = new Error(data.message || `HTTP ${res.status}`);
        err.status = res.status;
        throw err;
    }
    return data;
}

async function run() {
    console.log('1. Đăng nhập Admin...');
    const login = await request('/auth/login', 'POST', {
        username: ADMIN_USER,
        password: ADMIN_PASS
    });
    const token = login.token;

    // 2. Cập nhật ảnh bìa cho 2 sách CNTT cũ (ID 1 và ID 3) nếu chưa có
    console.log('2. Kiểm tra và bổ sung ảnh bìa cho 2 sách cũ...');
    const existingBooks = await request('/books', 'GET', null, token);

    const legacyCovers = {
        1: 'images/java-nang-cao.png',
        3: 'images/lap-trinh-web.png'
    };

    for (const [bookIdStr, coverPath] of Object.entries(legacyCovers)) {
        const bookId = Number(bookIdStr);
        const book = existingBooks.find(b => Number(b.id) === bookId);
        if (book && !book.cover_url) {
            await request(`/books/${bookId}`, 'PUT', {
                title: book.title,
                author: book.author,
                category_ids: book.category_ids || [],
                publisher: book.publisher,
                publication_year: book.publication_year,
                description: book.description,
                cover_url: coverPath
            }, token);
            console.log(`   -> Đã cập nhật ảnh bìa cho sách #${bookId}: ${book.title}`);
        }
    }

    // 3. Đồng bộ danh mục sách
    console.log('3. Đồng bộ danh mục sách...');
    let categories = await request('/categories', 'GET', null, token);
    const catMap = new Map(categories.map(c => [c.name.trim().toLowerCase(), c.id]));

    for (const item of CATALOG) {
        const key = item.category.trim().toLowerCase();
        if (!catMap.has(key)) {
            const created = await request('/categories', 'POST', {
                name: item.category,
                description: `Danh mục sách thuộc lĩnh vực ${item.category}`
            }, token);
            catMap.set(key, created.category.id);
            console.log(`   -> Tạo danh mục mới: ${item.category}`);
        }
    }

    // 4. Thêm 30 đầu sách mới (kèm tự động sinh AI embedding)
    console.log('4. Thêm 30 đầu sách mới và tạo AI Embedding...');
    const refreshedBooks = await request('/books', 'GET', null, token);
    const bookByTitle = new Map(refreshedBooks.map(b => [b.title.trim().toLowerCase(), b]));

    const catalogBookIds = [];
    for (const item of CATALOG) {
        const titleKey = item.title.trim().toLowerCase();
        let book = bookByTitle.get(titleKey);
        const catId = catMap.get(item.category.trim().toLowerCase());

        if (!book) {
            const created = await request('/books', 'POST', {
                title: item.title,
                author: item.author,
                category_ids: catId ? [catId] : [],
                publisher: item.publisher,
                publication_year: item.year,
                description: item.description,
                cover_url: item.cover
            }, token);
            book = created.book;
            console.log(`   -> [MỚI] ${item.code}: ${item.title}`);
        } else {
            if (book.cover_url !== item.cover) {
                await request(`/books/${book.id}`, 'PUT', {
                    title: book.title,
                    author: book.author,
                    category_ids: book.category_ids?.length ? book.category_ids : (catId ? [catId] : []),
                    publisher: book.publisher || item.publisher,
                    publication_year: book.publication_year || item.year,
                    description: book.description || item.description,
                    cover_url: item.cover
                }, token);
                console.log(`   -> [CẬP NHẬT ẢNH] ${item.code}: ${item.cover}`);
            } else {
                console.log(`   -> [ĐÃ CÓ] ${item.code}: ${item.title}`);
            }
        }
        catalogBookIds.push({ ...item, id: book.id });
    }

    // 5. Bổ sung bản sao vật lý theo sức chứa hiện tại
    console.log('5. Kiểm tra sức chứa và thêm bản sao vật lý...');
    const capacity = await request('/copies/capacity', 'GET', null, token);
    console.log(`   -> Sức chứa hiện tại: ${capacity.total_copies} / ${capacity.max_capacity} cuốn.`);

    const existingCopies = await request('/copies', 'GET', null, token);
    const copyCodes = new Set(existingCopies.map(c => c.copy_code.toUpperCase()));
    const countByBook = new Map();
    for (const c of existingCopies) {
        countByBook.set(c.book_id, (countByBook.get(c.book_id) || 0) + 1);
    }

    let remaining = capacity.remaining_capacity;
    let addedCopies = 0;

    // Nếu sức chứa hiện tại vẫn là 100 (chưa deploy nâng lên 1000), ưu tiên thêm tối thiểu 2 bản sao/cuốn để tất cả 30 sách đều mượn được ngay
    const isLimited100 = capacity.max_capacity < 500;
    const perBookCap = isLimited100 ? 2 : 999;

    for (const item of catalogBookIds) {
        const currentCount = countByBook.get(item.id) || 0;
        const targetCount = Math.min(item.qty, perBookCap);

        for (let idx = 1; idx <= item.qty; idx++) {
            if (countByBook.get(item.id) >= targetCount || remaining <= 0) break;
            const code = `${item.code}-${String(idx).padStart(2, '0')}`;
            if (copyCodes.has(code)) continue;

            try {
                await request('/copies', 'POST', {
                    book_id: item.id,
                    copy_code: code
                }, token);
                copyCodes.add(code);
                countByBook.set(item.id, (countByBook.get(item.id) || 0) + 1);
                remaining--;
                addedCopies++;
            } catch (err) {
                console.log(`   -> Dừng thêm bản sao tại ${code}: ${err.message}`);
                remaining = 0;
                break;
            }
        }
        if (remaining <= 0) break;
    }

    console.log(`Hoàn tất! Đã thêm ${addedCopies} bản sao mới.`);
    if (isLimited100) {
        console.log('LƯU Ý: Backend Render đang chạy giới hạn cũ 100 cuốn. Sau khi merge nhánh lên main (nâng sức chứa lên 1000), hãy chạy lại "node backend/scripts/seedCatalog.js" để tự động nạp đủ 476 bản sao!');
    }
}

run().catch(err => {
    console.error('Lỗi seed dữ liệu:', err);
    process.exit(1);
});
