import pool from "../config/database.js";
export default class DashboardModel {

    // 1. Thông tin user & số thông báo chưa đọc
    static async getDashboardData(userId) {
        const [userRows] = await pool.execute(
            `SELECT u.full_name,
                    (SELECT COUNT(*) FROM notifications WHERE user_id = u.id AND is_read = FALSE) AS unread_notifications
             FROM users u WHERE u.id = ?`,
            [userId]
        );
        const user = userRows[0] || {};

        // 2. Điểm sức khỏe tài chính mới nhất
        const [fsRows] = await pool.execute(
            `SELECT score, risk_level, savings_score, debt_score, cashflow_score, stability_score
             FROM financial_scores WHERE user_id = ? ORDER BY calculated_at DESC LIMIT 1`,
            [userId]
        );
        const fs = fsRows[0] || {};

        // 2b. Lịch sử điểm 5 tháng gần nhất (vẽ biểu đồ)
        const [histRows] = await pool.execute(
            `SELECT CONCAT('T', MONTH(calculated_at)) AS month, score
             FROM financial_scores WHERE user_id = ?
             ORDER BY calculated_at DESC LIMIT 5`,
            [userId]
        );
        const history = histRows.reverse().map(r => ({ month: r.month, score: Number(r.score) }));
        const scoreChange = history.length >= 2
            ? history[history.length - 1].score - history[history.length - 2].score
            : null;
        const changeText = scoreChange === null
            ? '--'
            : `${scoreChange > 0 ? '+' : ''}${scoreChange} điểm`;

        // 3. Thu nhập & Chi tiêu tháng hiện tại
        const now = new Date();
        const year = now.getFullYear()
        const month = now.getMonth();
        const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
        const nextMonth = now.getMonth() === 11
            ? `${year + 1}-01-01`
            : `${year}-${String(now.getMonth() + 2).padStart(2, '0')}-01`;

        const [[incomeSum]] = await pool.execute(
            `SELECT COALESCE(SUM(amount), 0) AS total FROM income_transactions
             WHERE user_id = ? AND transaction_date >= ? AND transaction_date < ?`,
            [userId, monthStart, nextMonth]
        );
        const [[expenseSum]] = await pool.execute(
            `SELECT COALESCE(SUM(amount), 0) AS total FROM expense_transactions
             WHERE user_id = ? AND transaction_date >= ? AND transaction_date < ?`,
            [userId, monthStart, nextMonth]
        );
        const totalIncome = Number(incomeSum.total);
        const totalExpense = Number(expenseSum.total);
        const netCashflow = totalIncome - totalExpense;
        const savingsRate = totalIncome > 0 ? Number(((netCashflow / totalIncome) * 100).toFixed(1)) : 0;

        // 4. Điểm tín dụng mới nhất
        const [csRows] = await pool.execute(
            `SELECT score, score_tier, score_breakdown
             FROM credit_scores WHERE user_id = ? ORDER BY calculated_at DESC LIMIT 1`,
            [userId]
        );
        const cs = csRows[0] || {};


        // 4b. Xếp hạng cộng đồng
        let communityRank = { top_percentage: 36, higher_than_percentage: 64 };
        if (cs.score) {
            const userScore = cs.score
            const [[rankRow]] = await pool.execute(
                `SELECT
                    COUNT(*) AS total_users,
                    SUM(CASE WHEN score < ? THEN 1 ELSE 0 END) AS lower_users
                     FROM (
                            SELECT user_id, MAX(score) AS score
                            FROM credit_scores
                            GROUP BY user_id
                         ) t`,
                [userScore]
            );
            const total = Number(rankRow?.total_users || 1);
            const lower = Number(rankRow?.lower_users || 0);
            const higherThan = Math.round((lower / total) * 100);
            const topPct = Math.max(1, 100 - higherThan)
            communityRank = { top_percentage: topPct, higher_than_percentage: higherThan };
        }

        // 5. Cảnh báo cần chú ý
        const [alertRows] = await pool.execute(
            `SELECT id, type, title, content, priority,
                    CASE priority WHEN 'HIGH' THEN 'danger' WHEN 'MEDIUM' THEN 'warning' ELSE 'info' END AS tag_color
             FROM recommendations
             WHERE user_id = ? AND is_read = FALSE AND priority IN ('HIGH', 'MEDIUM')
             ORDER BY FIELD(priority, 'HIGH', 'MEDIUM'), created_at DESC LIMIT 5`,
            [userId]
        );
        // Format response
        return {
            user_info: {
                full_name: user.full_name || '',
                unread_notifications: Number(user.unread_notifications) || 0
            },
            financial_health: {
                score: fs.score || 0,
                max_score: 100,
                status_text: fs.risk_level === 'LOW' ? 'Rất tích cực' : fs.risk_level === 'MEDIUM' ? 'Cần chú ý' : 'Rủi ro cao',
                rating: fs.risk_level === 'LOW' ? 'Tốt' : fs.risk_level === 'MEDIUM' ? 'Trung bình' : 'Yếu',
                change_text: changeText,
                history: history.length ? history : [{ month: 'T5', score: 75 }, { month: 'T6', score: 76 }, { month: 'T7', score: 78 }, { month: 'T8', score: 78 }, { month: 'T9', score: 82 }]
            },
            monthly_finance: {
                month_year: now.toLocaleString('vi-VN', { month: '2-digit', year: 'numeric' }).replace('/', '/'),
                total_income: totalIncome,
                total_expense: totalExpense,
                net_cashflow: netCashflow,
                savings_rate: savingsRate
            },
            credit_score: {
                score: cs.score || 0,
                max_score: 850,
                tier_text: cs.score_tier || 'Mức Tốt',
                risk_text: 'Rủi ro thấp',
                community_rank: communityRank
            },
            alerts: alertRows.map(r => ({
                id: r.id,
                type: r.type,
                title: r.title,
                tag: r.priority === 'HIGH' ? 'Ưu tiên' : 'Cảnh báo',
                tag_color: r.tag_color,
                content: r.content
            }))
        };
    }
}
