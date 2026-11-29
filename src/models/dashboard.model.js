import pool from '../config/database.js';
static async getSummary(userId) {
    await DebtModel.refreshStatuses(userId);
    const [summary] = await pool.execute(
        SELECT
            COALESCE(SUM(remianing_amount), 0) AS total_
