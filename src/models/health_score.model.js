import pool from "../config/database.js";

export default class HealhScoreModel {
    // Viết tạm hàm tính toán ở đây, không rõ có nên chuyển sang hàm khác không

    // Cho DTI
    static async getSumMonthlyPayment(user_id){
        const sql = `SELECT SUM(monthly_payment) AS monthly_payment FROM debts 
                     WHERE user_id = ? AND 
                     STATUS = 'ACTIVE'`;
        const [rows] = await pool.execute(sql, [user_id])
        return rows[0].monthly_payment ?? 0;
    }


    // Cho Saving Rate và Cashflow
    static async getSumIncome(user_id, month, year){
        const sql = `SELECT SUM(amount) AS sum_income FROM income_transactions 
                     WHERE user_id = ? AND 
                     MONTH(transaction_date) = ? AND 
                     YEAR(transaction_date) = ?`;
        const [rows] = await pool.execute(sql, [user_id, month, year])
        return rows[0].sum_income ?? 0;
    }

    static async getSumExpense(user_id, month, year){
        const sql = `SELECT SUM(amount) AS sum_expense FROM expense_transactions 
                     WHERE user_id = ? AND 
                     MONTH(transaction_date) = ? AND 
                     YEAR(transaction_date) = ?`;
        const [rows] = await pool.execute(sql, [user_id, month, year])
        return rows[0].sum_expense ?? 0;
    }

    // Dành cho tính số tháng quỹ khẩn cấp
    static async getSumEssentialExpense(user_id, month, year){
        const sql = `SELECT SUM(amount) AS sum_expense FROM expense_transactions 
                     WHERE user_id = ? AND 
                     MONTH(transaction_date) = ? AND 
                     YEAR(transaction_date) = ?
                     AND is_essential = TRUE`;
        const [rows] = await pool.execute(sql, [user_id, month, year])
        return rows[0].sum_expense ?? 0;
    }

    static async getSumSaving(user_id){
        const sql = `SELECT SUM(monthly_contribution) AS sum_saving FROM savings 
                     WHERE user_id = ? AND 
                     status = 'ACTIVE'`;
        const [rows] = await pool.execute(sql, [user_id])
        return rows[0].sum_saving ?? 0;
    }

    // Thêm snapshot
    static async addSnapshot(user_id, score, risk_level, savings_score, 
                                                  debt_score,
                                                  cashflow_score,
                                                  stability_score, //Điểm của emergency_fund_months
                                                  score_breakdown){
        const sql = `INSERT INTO financial_scores(user_id, score, risk_level, savings_score, 
                                                                       debt_score, 
                                                                       cashflow_score, 
                                                                       stability_score, 
                                                                       score_breakdown)
                                           VALUES(?, ?, ?, ?, ?, ?, ?, ?)`;
        const [rows] = await pool.execute(sql, [user_id, score, risk_level, savings_score, 
                                                  debt_score,
                                                  cashflow_score,
                                                  stability_score, //Điểm của emergency_fund_months
                                                  score_breakdown]);
        return rows.insertId ?? null;
    }

    // Thêm recommendations
    static async addRecommendation(user_id, financial_score_id, type, title, content, priority) {
        const sql = `INSERT INTO recommendations(user_id, financial_score_id, type, title, content, priority)
                     VALUES(?, ?, ?, ?, ?, ?)`;
        const [rows] = await pool.execute(sql, [user_id, financial_score_id, type, title, content, priority]);
        return rows.insertId ?? null;
    }
    // Lấy danh sách health_score theo user_id (mới nhất trước)
    static async getHealthScoresByUser(user_id) {
        const sql = `SELECT fc.id, 
                            fc.user_id, 
                            fc.score, 
                            fc.risk_level, 
                            r.priority, 
                            fc.savings_score, 
                            fc.debt_score, 
                            fc.cashflow_score, 
                            fc.stability_score, 
                            fc.calculated_at FROM financial_scores fc join recommendations r 
                     ON fc.id = r.financial_score_id 
                     WHERE fc.user_id = ?
                     ORDER BY calculated_at DESC, id DESC LIMIT 5 OFFSET 0`;
        const [rows] = await pool.execute(sql, [user_id]);
        return rows;
    }

    // Lấy 1 health_score cụ thể theo id và user_id
    static async getHealthScoreById(id, user_id) {
        const sql = `SELECT fc.id, 
                            fc.user_id, 
                            fc.score, 
                            fc.risk_level, 
                            r.priority,
                            fc.savings_score, 
                            fc.debt_score, 
                            fc.cashflow_score, 
                            fc.stability_score, 
                            r.title, 
                            r.content,
                            fc.score_breakdown,
                            fc.calculated_at FROM financial_scores fc join recommendations r 
                     ON fc.id = r.financial_score_id 
                     WHERE fc.id = ? AND fc.user_id = ?`;
        const [rows] = await pool.execute(sql, [id, user_id]);
        return rows[0] ?? null;
    }

}