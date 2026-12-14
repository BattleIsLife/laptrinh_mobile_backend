import pool from '../config/database.js';

const dbPool = pool;

export default class ExpenseCategoryModel{
    static async getExpenseCaterogies(){
        const sql = "SELECT * FROM expense_categories";
        const [rows] = await dbPool.query(sql);
        return rows;
    }
    static async getExpenseCaterogy(id){
        const sql = "SELECT * FROM expense_categories WHERE id = ?";
        const [rows] = await dbPool.execute(sql, [id]);
        return rows[0];
    }
}