import pool from '../config/database.js';

const dbPool = pool;
const now = new Date();
export default class ExpenseModel {
    static async getAllExpenseTransactions(user_id, page = 0, month = now.getMonth() + 1, year = now.getFullYear()) {
        const offset = page * 10;
        const sql = "SELECT et.id, et.name, et.amount, c.name as category_name, et.is_essential, DATE_FORMAT(et.transaction_date, '%Y-%m-%d') as transaction_date, et.description" +
            " FROM expense_transactions et LEFT JOIN expense_categories c ON et.category_id = c.id" + 
            " WHERE user_id = ? AND MONTH(et.transaction_date) = ? AND YEAR(et.transaction_date) = ? ORDER BY et.transaction_date DESC LIMIT 10 OFFSET ?";
        const [rows] = await dbPool.execute(sql, [user_id, month, year, offset]);
        return rows;
    }
    static async getExpenseTransaction(id, user_id) {
        const sql = "SELECT et.id, et.name, et.amount, c.id as category_id, c.name as category_name, et.is_essential, DATE_FORMAT(et.transaction_date, '%Y-%m-%d') as transaction_date, et.description"+ 
        " FROM expense_transactions et LEFT JOIN expense_categories c ON et.category_id = c.id WHERE et.id = ? AND et.user_id = ?";
        const [rows] = await dbPool.execute(sql, [id, user_id]);
        return rows[0];
    }
    static async getStatistic(user_id, month = now.getMonth() + 1, year = now.getFullYear()) {
        const sql = "SELECT SUM(amount) as amount, DATE_FORMAT(transaction_date, '%Y-%m-%d') as date" +
            " FROM expense_transactions WHERE user_id = ? AND MONTH(transaction_date) = ? AND YEAR(transaction_date) = ? GROUP BY transaction_date"
        // console.log(sql);
        const [rows] = await dbPool.execute(sql, [user_id, month, year]);
        return rows;
    }
    static async getTotalExpense(user_id, month = now.getMonth() + 1, year = now.getFullYear()) {
        const sql = "SELECT SUM(amount) as amount FROM expense_transactions" +
            " WHERE user_id = ? AND MONTH(transaction_date) = ? AND YEAR(transaction_date) = ?"
        const [rows] = await dbPool.execute(sql, [user_id, month, year]);
        return rows[0].amount ?? 0; // nếu có giá trị thì trả về, ngược lại trả về 0
    }
    static async getExpenseStructure(user_id, month = now.getMonth() + 1, year = now.getFullYear()) {
        const sql = "SELECT c.id as category_id, c.name as category_name, SUM(et.amount) as amount FROM expense_transactions et LEFT JOIN expense_categories c ON et.category_id = c.id" +
            " WHERE et.user_id = ? AND MONTH(et.transaction_date) = ? AND YEAR(et.transaction_date) = ? GROUP BY c.id, c.name"
        const [rows] = await dbPool.execute(sql, [user_id, month, year]);
        return rows;
    }
    static async getEssentialAmount(user_id, month = now.getMonth() + 1, year = now.getFullYear()) {
        const sql = "SELECT SUM(amount) as amount FROM expense_transactions" +
            " WHERE is_essential = 1 AND user_id = ? AND MONTH(transaction_date) = ? AND YEAR(transaction_date) = ?"
        const [rows] = await dbPool.execute(sql, [user_id, month, year]);
        return rows[0].amount ?? 0; // nếu có giá trị thì trả về, ngược lại trả về 0
    }
    static async addExpenseTransaction(data) {
        const sql = "INSERT INTO expense_transactions (user_id, name, amount, category_id, is_essential, transaction_date, description) VALUES (?, ?, ?, ?, ?, ?, ?)";
        const [result] = await dbPool.execute(sql, [data.user_id, data.name, data.amount, data.category_id, data.is_essential, data.transaction_date, data.description]);
        return result.insertId;
    }
    static async updateExpenseTransaction(data) {
        const sql = "UPDATE expense_transactions SET amount = ?, name = ?, category_id = ?, is_essential = ?, transaction_date = ?, description = ? WHERE id = ?";
        const [result] = await dbPool.execute(sql, [data.amount, data.name, data.category_id, data.is_essential, data.transaction_date, data.description, data.transaction_id]);
        return result.affectedRows;
    }
    static async deleteExpenseTransaction(id) {
        const sql = "DELETE FROM expense_transactions WHERE id = ?";
        const [result] = await dbPool.execute(sql, [id]);
        return result.affectedRows;
    }   
}