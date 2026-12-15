/**
 * FILE: frontend/js/auth.js
 * CHỨC NĂNG: Quản lý phiên đăng nhập trên trình duyệt (sessionStorage) và điều hướng theo vai trò RBAC
 */

// Lưu JWT token và thông tin người dùng sau khi đăng nhập thành công
function saveSession(data) {
    if (!data.token || !data.user) {
        throw new Error('Dữ liệu đăng nhập không hợp lệ');
    }

    sessionStorage.setItem('token', data.token);
    sessionStorage.setItem('user', JSON.stringify(data.user));
}

function getToken() {
    return sessionStorage.getItem('token');
}

function getUser() {
    try {
        return JSON.parse(sessionStorage.getItem('user'));
    } catch {
        return null;
    }
}

// Xóa phiên đăng nhập và quay về trang index.html
function logout() {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    window.location.replace('index.html');
}

// Tự động chuyển trang tương ứng theo quyền: Admin/Thủ thư -> admin.html, Độc giả -> reader.html
function redirectByRole() {
    const user = getUser();

    if (!user || !getToken()) {
        logout();
        return;
    }

    if (['super_admin', 'librarian'].includes(user.role)) {
        window.location.replace('admin.html');
    } else if (user.role === 'reader') {
        window.location.replace('reader.html');
    } else {
        logout();
    }
}

// Bảo vệ trang: Kiểm tra đăng nhập và đúng quyền cho phép trước khi khởi chạy giao diện
function requireAuth(allowedRoles = []) {
    const user = getUser();

    if (!getToken() || !user) {
        logout();
        return false;
    }

    if (allowedRoles.length && !allowedRoles.includes(user.role)) {
        redirectByRole();
        return false;
    }

    return true;
}