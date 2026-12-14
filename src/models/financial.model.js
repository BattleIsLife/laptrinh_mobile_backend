import pool from "../config/database.js";
const dbPool = pool;
export default class FinancialModel {
    static async getTotalIncome(user_id) {
        const sql = "SELECT SUM(amount) as total_income FROM income_transactions WHERE user_id = ? AND MONTH(transaction_date) = MONTH(NOW())";
        const [rows] = await dbPool.execute(sql, [user_id]);
        return rows[0].total_income ?? 0;
    }
    static async getTotalExpense(user_id) {
        const sql = "SELECT SUM(amount) as total_expense FROM expense_transactions WHERE user_id = ? AND MONTH(transaction_date) = MONTH(NOW())";
        const [rows] = await dbPool.execute(sql, [user_id]);
        return rows[0].total_expense ?? 0;
    }
    static async getTotalDebtRemainingAmount(user_id) {
        const sql = "SELECT SUM(remaining_amount) as total_remaining_amount FROM debts WHERE user_id = ? AND (status = 'ACTIVE' OR status = 'OVERDUE')";
        const [rows] = await dbPool.execute(sql, [user_id]);
        return rows[0] != null ? rows[0].total_remaining_amount : 0;
    }
    static async countDebtActive(user_id) {
        const sql = "SELECT COUNT(id) as count_active_debt FROM debts WHERE user_id = ? AND (status = 'ACTIVE' OR status = 'OVERDUE')";
        const [rows] = await dbPool.execute(sql, [user_id]);
        return rows[0].count_active_debt;
    }
    static async getTotalSaving(user_id) {
        const sql = "SELECT SUM(current_amount) as total_saving FROM savings WHERE user_id = ? AND status = 'ACTIVE'";
        const [rows] = await dbPool.execute(sql, [user_id]);
        return rows[0].total_saving ?? 0;
    }
    static async countSaving(user_id) {
        const sql = "SELECT COUNT(id) as count_saving FROM savings WHERE user_id = ? AND status = 'ACTIVE'";
        const [rows] = await dbPool.execute(sql, [user_id]);
        return rows[0].count_saving;
    }
    static async getTotalAsset(user_id) {
        const sql = "SELECT SUM(current_value) as total_asset FROM assets WHERE user_id = ?";
        const [rows] = await dbPool.execute(sql, [user_id]);
        return rows[0].total_asset ?? 0;
    }
    static async countAssetType(user_id) {
        const sql = "SELECT COUNT(DISTINCT(asset_type)) as count_asset_type FROM assets WHERE user_id = ?";
        const [rows] = await dbPool.execute(sql, [user_id]);
        return rows[0].count_asset_type;
    }

}