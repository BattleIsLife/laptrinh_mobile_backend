import pool from '../config/database.js';

const dbPool = pool;

export default class IncomeTypeModel{
    static async getIncomeTypes(){
        const sql = "SELECT * FROM income_type";
        const [rows] = await dbPool.query(sql);
        return rows;
    }
    static async getIncomeType(name){
        const sql = "SELECT * FROM income_type WHERE name = ?";
        const [rows] = await dbPool.execute(sql, [name]);
        return rows[0];
    }
}