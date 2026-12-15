/**
 * FILE: backend/services/embedding.js
 * CHỨC NĂNG: Tải mô hình AI Xenova/multilingual-e5-small và biến đổi văn bản thành vector 384 chiều
 * CÔNG NGHỆ: @huggingface/transformers chạy trực tiếp trên CPU Node.js (lượng tử hóa q8)
 */
const MODEL_NAME = 'Xenova/multilingual-e5-small';

let extractorPromise = null; // Lưu cache Promise để chỉ tải mô hình AI 1 lần duy nhất (Singleton)

/**
 * Khởi tạo và trả về pipeline trích xuất đặc trưng (feature-extraction) của mô hình E5 Small
 */
async function getExtractor() {
    if (!extractorPromise) {
        extractorPromise = (async () => {
            const { pipeline } = await import(
                '@huggingface/transformers'
            );

            console.log('Đang tải mô hình AI...');

            const extractor = await pipeline(
                'feature-extraction',
                MODEL_NAME,
                {
                    dtype: 'q8',
                    device: 'cpu'
                }
            );

            console.log('Mô hình AI đã sẵn sàng');

            return extractor;
        })().catch(error => {
            extractorPromise = null;
            throw error;
        });
    }

    return extractorPromise;
}

/**
 * Sinh vector Embedding 384 chiều từ một đoạn văn bản
 * @param {string} text - Nội dung cần mã hóa thành vector
 * @param {'query'|'passage'} type - Chuẩn mô hình E5 bắt buộc gắn tiền tố:
 *        'passage' khi mã hóa dữ liệu sách lưu kho, 'query' khi mã hóa câu tìm kiếm của người dùng.
 * @returns {Promise<number[]>} Mảng số thực 384 chiều đã chuẩn hóa độ dài L2 = 1
 */
async function generateEmbedding(text, type = 'passage') {
    if (typeof text !== 'string' || !text.trim()) {
        throw new Error('Nội dung không hợp lệ');
    }

    if (!['query', 'passage'].includes(type)) {
        throw new Error('Loại Embedding không hợp lệ');
    }

    const extractor = await getExtractor();

    // Gắn tiền tố 'query: ' hoặc 'passage: ', dùng mean pooling và normalize L2 để tính Cosine Similarity chính xác
    const output = await extractor(
        `${type}: ${text.trim()}`,
        {
            pooling: 'mean',
            normalize: true
        }
    );

    const embedding = Array.from(output.data);

    if (
        embedding.length !== 384 ||
        !embedding.every(Number.isFinite)
    ) {
        throw new Error('Vector không hợp lệ');
    }

    return embedding;
}

/**
 * Ghép các trường thông tin quan trọng của cuốn sách thành 1 chuỗi văn bản có cấu trúc để AI học ngữ nghĩa
 */
function createBookText(book) {
    return [
        `Tên sách: ${book.title || ''}`,
        `Tác giả: ${book.author || ''}`,
        `Danh mục: ${book.category_name || ''}`,
        `Nhà xuất bản: ${book.publisher || ''}`,
        `Năm xuất bản: ${book.publication_year || ''}`,
        `Mô tả: ${book.description || ''}`
    ].join('\n');
}

module.exports = {
    generateEmbedding,
    createBookText
};