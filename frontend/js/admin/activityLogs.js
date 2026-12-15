/**
 * FILE: frontend/js/admin/activityLogs.js
 * CHỨC NĂNG: Trang Nhật ký hoạt động (Audit Trail) cho phép Admin/Thủ thư tra cứu,
 *            lọc theo nhóm thao tác (AUTH_, BOOK_, BORROW_, LOAN_, USER_...) và từ khóa.
 */
let activityLogsData = [];
let logFetchVersion = 0;

const logActionMeta = {
    AUTH_LOGIN: { label: 'Đăng nhập', badge: 'status-success' },
    AUTH_REGISTER: { label: 'Đăng ký độc giả', badge: 'status-success' },
    BOOK_CREATE: { label: 'Thêm sách mới', badge: 'status-success' },
    BOOK_UPDATE: { label: 'Cập nhật sách', badge: 'status-warning' },
    BOOK_DELETE: { label: 'Xóa sách', badge: 'status-danger' },
    CATEGORY_CREATE: { label: 'Thêm danh mục', badge: 'status-success' },
    CATEGORY_UPDATE: { label: 'Cập nhật danh mục', badge: 'status-warning' },
    CATEGORY_DELETE: { label: 'Xóa danh mục', badge: 'status-danger' },
    COPY_CREATE: { label: 'Thêm bản sao', badge: 'status-success' },
    COPY_DELETE: { label: 'Xóa bản sao', badge: 'status-danger' },
    BORROW_REQUEST_CREATE: { label: 'Gửi yêu cầu mượn', badge: 'status-warning' },
    BORROW_REQUEST_CANCEL: { label: 'Hủy yêu cầu mượn', badge: '' },
    BORROW_REQUEST_APPROVE: { label: 'Duyệt yêu cầu mượn', badge: 'status-success' },
    BORROW_REQUEST_REJECT: { label: 'Từ chối yêu cầu', badge: 'status-danger' },
    LOAN_RETURN_ITEM: { label: 'Trả từng cuốn', badge: 'status-success' },
    LOAN_RETURN_ALL: { label: 'Trả toàn bộ phiếu', badge: 'status-success' },
    USER_CREATE: { label: 'Tạo tài khoản', badge: 'status-success' },
    USER_RESET_PASSWORD: { label: 'Đặt lại mật khẩu', badge: 'status-warning' },
    USER_STATUS_CHANGE: { label: 'Đổi trạng thái thẻ', badge: 'status-danger' }
};

function formatLogTime(value) {
    if (!value) return '—';
    return new Date(value).toLocaleString('vi-VN');
}

function logRoleLabel(role) {
    if (role === 'super_admin') return 'Quản trị viên';
    if (role === 'librarian') return 'Thủ thư';
    if (role === 'reader') return 'Độc giả';
    return 'Hệ thống';
}

function logActionBadge(action) {
    const meta = logActionMeta[action] || {
        label: action,
        badge: ''
    };

    return `
        <span class="status-badge ${meta.badge}">
            ${escapeHTML(meta.label)}
        </span>
    `;
}

// Tải toàn bộ trang Nhật ký hoạt động kèm 4 thẻ thống kê tổng quan
async function loadActivityLogs(version) {
    try {
        const data = await apiRequest('/activity-logs');

        if (version !== pageVersion) return;

        const summary = data.summary || {};
        activityLogsData = data.logs || [];

        pageContent.innerHTML = `
            <div class="stats-grid">
                ${statCard('Tổng nhật ký', summary.total_logs)}
                ${statCard('Hoạt động hôm nay', summary.today_logs, 'success')}
                ${statCard('Xác thực & Tài khoản', summary.auth_logs, 'warning')}
                ${statCard('Giao dịch Mượn / Trả', summary.loan_logs)}
            </div>

            <div class="toolbar">
                <div class="toolbar-filters">
                    <input type="search"
                        id="logSearch"
                        class="search-input"
                        placeholder="Tìm theo tài khoản, họ tên hoặc chi tiết...">

                    <select id="logActionFilter">
                        <option value="">Tất cả thao tác</option>
                        <option value="AUTH_">Đăng nhập & Đăng ký</option>
                        <option value="BOOK_">Quản lý Sách</option>
                        <option value="CATEGORY_">Quản lý Danh mục</option>
                        <option value="COPY_">Quản lý Bản sao</option>
                        <option value="BORROW_">Yêu cầu mượn</option>
                        <option value="LOAN_">Trả sách</option>
                        <option value="USER_">Quản lý Tài khoản</option>
                    </select>

                    <button class="btn-secondary" id="logSearchButton">
                        Lọc dữ liệu
                    </button>
                </div>

                <button class="btn-secondary" id="refreshLogs">
                    Làm mới
                </button>
            </div>

            <div id="activityLogsTable"></div>
        `;

        document.getElementById('logSearchButton')
            .addEventListener('click', fetchFilteredActivityLogs);

        document.getElementById('logSearch')
            .addEventListener('keydown', event => {
                if (event.key === 'Enter') {
                    fetchFilteredActivityLogs();
                }
            });

        document.getElementById('logActionFilter')
            .addEventListener('change', fetchFilteredActivityLogs);

        document.getElementById('refreshLogs')
            .addEventListener('click', () => navigateTo('activityLogs'));

        renderActivityLogsTable();

    } catch (error) {
        if (version !== pageVersion) return;

        pageContent.innerHTML = `
            <div class="error-message">
                ${escapeHTML(error.message)}
            </div>
        `;
    }
}

// Gọi API lọc nhật ký theo từ khóa và nhóm thao tác đã chọn
async function fetchFilteredActivityLogs() {
    const table = document.getElementById('activityLogsTable');
    if (!table) return;

    const version = ++logFetchVersion;
    const search = document.getElementById('logSearch').value.trim();
    const action = document.getElementById('logActionFilter').value;

    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (action) params.set('action', action);

    table.innerHTML = `
        <div class="loading-message">
            Đang tải nhật ký hoạt động...
        </div>
    `;

    try {
        const data = await apiRequest(`/activity-logs?${params.toString()}`);

        if (version !== logFetchVersion || !table.isConnected) return;

        activityLogsData = data.logs || [];
        renderActivityLogsTable();

    } catch (error) {
        if (version !== logFetchVersion || !table.isConnected) return;

        table.innerHTML = `
            <div class="error-message">
                ${escapeHTML(error.message)}
            </div>
        `;
    }
}

// Vẽ bảng danh sách nhật ký hoạt động ra giao diện
function renderActivityLogsTable() {
    const table = document.getElementById('activityLogsTable');
    if (!table) return;

    if (!activityLogsData.length) {
        table.innerHTML = `
            <div class="panel empty-message">
                Chưa có nhật ký hoạt động phù hợp.
            </div>
        `;
        return;
    }

    table.innerHTML = `
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Thời gian</th>
                        <th>Người thực hiện</th>
                        <th>Vai trò</th>
                        <th>Hành động</th>
                        <th>Chi tiết thao tác</th>
                    </tr>
                </thead>
                <tbody>
                    ${activityLogsData.map(log => `
                        <tr>
                            <td>#${Number(log.id)}</td>
                            <td>${escapeHTML(formatLogTime(log.created_at))}</td>
                            <td>
                                <strong>${escapeHTML(log.full_name || log.username || 'Hệ thống')}</strong>
                                ${log.username ? `<div style="font-size: 12px; color: var(--text-secondary);">@${escapeHTML(log.username)}</div>` : ''}
                            </td>
                            <td>${escapeHTML(logRoleLabel(log.role))}</td>
                            <td>${logActionBadge(log.action)}</td>
                            <td>${escapeHTML(log.details || '—')}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}
