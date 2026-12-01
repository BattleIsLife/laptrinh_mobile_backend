import pool from '../config/database.js';
export default class NotificationModel {
    static async getNotifications(userId, unreadOnly = false, limit = 20, page = 1) { 
        const offset = (page - 1) * limit;
        const unreadFilter = unreadOnly ? 'AND is_read = FALSE' : '';
        // Lấy danh sách thông báo từ cơ sở dữ liệu, có thể lọc theo trạng thái chưa đọc và phân trang
        const [rows] = await pool.execute(
            `SELECT id, title, message, is_read, created_at
             FROM notifications
             WHERE user_id = ? ${unreadFilter}
             ORDER BY created_at DESC
             LIMIT ? OFFSET ?`,
            [userId, limit, offset]
        );
        // Lấy tổng số thông báo (hoặc tổng số thông báo chưa đọc nếu unreadOnly = true)
        const [countRows] = await pool.execute(
            `SELECT COUNT(*) AS total, SUM(is_read = FALSE) AS unread_count
             FROM notifications
             WHERE user_id = ? ${unreadFilter}`,
            [userId]
        );
        // Chuẩn hóa dữ liệu thông báo để trả về, nhóm theo ngày nếu cần
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
        const data = rows.map(row => {
            const created = new Date(row.created_at)
            const isToday = created.toISOString().split('T')[0] === todayStr;
            const timeGroup = isToday ? 'Hôm nay' : created.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
            const createdAtTime = isToday ? created.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : created.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
            return {
                id: r.id,
                type: r.type,
                title: r.title,
                content: r.content,
                is_read: Boolean(r.is_read),
                time_group: timeGroup,
                created_at_time: createdAtTime,
                ...this.parseMetadata(r.metadata, r.type)
            };
        });
        return { notifications: data, total: countRows[0].total, unread_count: countRows[0].unread_count };
    }
} 
        