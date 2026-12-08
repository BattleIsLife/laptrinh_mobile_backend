import pool from '../config/database.js'

const dbPool = pool;
const now = new Date();
export default class BudgetModel {
    static async getAllBudgets(user_id, month = now.getMonth() + 1, year = now.getFullYear()) {
        const sql = "SELECT b.id, b.category_id, c.name as category_name, b.amount as budget_amount FROM budgets b" +
            " LEFT JOIN expense_categories c ON b.category_id = c.id" +
            " WHERE b.user_id = ? AND b.month = ? AND b.year = ? ORDER BY b.id";
        const [rows] = await dbPool.execute(sql, [user_id, month, year])
        return rows;
    }
    // Lấy tổng chi tiêu theo 1 danh mục trong tháng đó
    static async getTotalSpendAmountByCategory(user_id, category_id, month = now.getMonth() + 1, year = now.getFullYear()) {
        const sql = "SELECT SUM(amount) as spend_amount FROM expense_transactions" +
            " WHERE user_id = ? AND category_id = ? AND MONTH(transaction_date) = ? AND YEAR(transaction_date) = ?";
        const [rows] = await dbPool.execute(sql, [user_id, category_id, month, year]);
        return rows[0].spend_amount ?? 0; // nếu có giá trị thì trả về, ngược lại trả về 0
    }
    // Lấy số giao dịch theo danh mục trong tháng đó
    static async countExpenseByCategory(user_id, category_id, month = now.getMonth() + 1, year = now.getFullYear()) {
        const sql = "SELECT COUNT(id) as transaction_count FROM expense_transactions" +
            " WHERE user_id = ? AND category_id = ? AND MONTH(transaction_date) = ? AND YEAR(transaction_date) = ?";
        const [rows] = await dbPool.execute(sql, [user_id, category_id, month, year]);
        return rows[0].transaction_count ?? 0; // nếu có giá trị thì trả về, ngược lại trả về 0
    }
    static async getBudget(id, user_id) {
        const sql = "SELECT b.id, b.category_id, c.name as category_name, b.month, b.year, b.amount as budget_amount FROM budgets b" +
            " LEFT JOIN expense_categories c ON b.category_id = c.id WHERE b.id = ? AND b.user_id = ?";
        const [rows] = await dbPool.execute(sql, [id, user_id])
        return rows[0];
    }
    static async checkDuplicateBudget(user_id, category_id, month, year) {
        const sql = "SELECT id FROM budgets WHERE user_id = ? AND category_id= ? AND month = ? AND year = ?";
        const [rows] = await dbPool.execute(sql, [user_id, category_id, month, year])
        return rows;
    }
    static async addBudget(data) {
        const sql = "INSERT INTO budgets (user_id, category_id, amount, month, year) VALUES (?, ?, ?, ?, ?)";
        const [result] = await dbPool.execute(sql, [data.user_id, data.category_id, data.amount, data.month, data.year]);
        return result.insertId;
    }
    static async checkDuplicateBudget2(id, user_id, category_id, month, year) {
        const sql = "SELECT id FROM budgets WHERE id != ? AND user_id = ? AND category_id= ? AND month = ? AND year = ?";
        const [rows] = await dbPool.execute(sql, [id, user_id, category_id, month, year])
        return rows;
    }
    static async updateBudget(id, data) {
        const sql = "UPDATE budgets SET category_id = ?, amount = ?, month = ?, year= ? WHERE id = ?";
        const [result] = await dbPool.execute(sql, [data.category_id, data.amount, data.month, data.year, id]);
        return result.affectedRows;
    }
    static async deleteBudget(id){
        const sql = "DELETE FROM budgets WHERE id = ?";
        const [result] = await dbPool.execute(sql, [id]);
        return result.affectedRows;
    }
}