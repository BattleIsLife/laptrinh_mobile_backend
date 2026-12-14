import pool from '../config/database.js';

const dbPool = pool;
const now = new Date();
// Danh sách các toán tử so sánh được phép dùng, đặt trong Set để tra cứu O(1) và chống SQL injection qua toán tử
const ALLOWED_OPERATORS = new Set(['=', '!=', '<>', '>', '>=', '<', '<=', 'LIKE', 'IN']);
// Hàm escape các ký tự đặc biệt của LIKE trong SQL (%, _, \) để người dùng gõ '100%' không biến thành wildcard
function escapeLike(value) {
    return String(value).replace(/[%_\\]/g, '\\$&');
}
export default class IncomeModel {
    static async getAllIncomeTransactions(user_id, page = 0, month = now.getMonth() + 1, year = now.getFullYear(), conditions, sort = 'DESC') {
        const offset = page * 10;
        const default_params = [user_id, month, year];
        const { where_sql, params } = this.filterBuilder(conditions);
        // console.log(where_sql)
        // console.log(params)
        const sql = "SELECT id, amount, source, income_type, DATE_FORMAT(transaction_date, '%Y-%m-%d') as transaction_date, description" +
            " FROM income_transactions WHERE user_id = ? AND MONTH(transaction_date) = ? AND YEAR(transaction_date) = ?" + where_sql + 
            " ORDER BY transaction_date " + sort + " LIMIT 10 OFFSET ?";
        console.log(sql);
        const [rows] = await dbPool.execute(sql, [...default_params, ...params, offset]);
        return rows;
    }
    static async getIncomeTransaction(id, user_id) {
        const sql = "SELECT id, amount, source, income_type, DATE_FORMAT(transaction_date, '%Y-%m-%d') as transaction_date, description"
            + " FROM income_transactions WHERE id = ? AND user_id = ?";
        const [rows] = await dbPool.execute(sql, [id, user_id]);
        return rows[0];
    }
    static async getStatistic(user_id, month = now.getMonth() + 1, year = now.getFullYear()) {
        const sql = "SELECT SUM(amount) as amount, DATE_FORMAT(transaction_date, '%Y-%m-%d') as date" +
            " FROM income_transactions WHERE user_id = ? AND MONTH(transaction_date) = ? AND YEAR(transaction_date) = ? GROUP BY transaction_date"
        // console.log(sql);
        const [rows] = await dbPool.execute(sql, [user_id, month, year]);
        return rows;
    }
    static async getTotalIncome(user_id, month = now.getMonth() + 1, year = now.getFullYear()) {
        const sql = "SELECT SUM(amount) as amount FROM " +
            " income_transactions WHERE user_id = ? AND MONTH(transaction_date) = ? AND YEAR(transaction_date) = ?"
        const [rows] = await dbPool.execute(sql, [user_id, month, year]);
        return rows[0].amount ?? 0; // nếu có giá trị thì trả về, ngược lại trả về 0
    }
    static async getIncomeStructure(user_id, month = now.getMonth() + 1, year = now.getFullYear()) {
        const sql = "SELECT income_type, SUM(amount) as amount" +
            " FROM income_transactions WHERE user_id = ? AND MONTH(transaction_date) = ? AND YEAR(transaction_date) = ? GROUP BY income_type ORDER BY SUM(amount) DESC"
        const [rows] = await dbPool.execute(sql, [user_id, month, year]);
        return rows;
    }
    static async addIncomeTransaction(data) {
        const sql = "INSERT INTO income_transactions (user_id, amount, source, income_type, transaction_date, description) VALUES (?, ?, ?, ?, ?, ?)";
        const [result] = await dbPool.execute(sql, [data.user_id, data.amount, data.source, data.income_type, data.transaction_date, data.description]);
        return result.insertId;
    }
    static async updateIncomeTransaction(data) {
        const sql = "UPDATE income_transactions SET amount = ?, source = ?, income_type = ?, transaction_date = ?, description = ? WHERE id = ?";
        const [result] = await dbPool.execute(sql, [data.amount, data.source, data.income_type, data.transaction_date, data.description, data.transaction_id]);
        return result.affectedRows;
    }
    static async deleteIncomeTransaction(id) {
        const sql = "DELETE FROM income_transactions WHERE id = ?";
        const [result] = await dbPool.execute(sql, [id]);
        return result.affectedRows;
    }   
    static filterBuilder(search_conditions = []) {
        // console.log(search_conditions)
        // Lưu danh sách giá trị thực tế tương ứng với từng dấu '?' theo đúng thứ tự xuất hiện trong clauses
        const params = [];
        // Lưu từng mệnh đề con, ví dụ: "et.user_id = ?", "et.category_id IN (?, ?)"
        let where_clauses = "";
        // Danh sách các cột được phép xuất hiện trong điều kiện lọc (q đại diện cho name và description)
        const allowed_columns = new Set(['q', 'income_type', 'amount']);
        if (!Array.isArray(search_conditions) || search_conditions.length === 0) {
            return { where_sql: '', params };
        }
        for (const condition of search_conditions) {
            // Nếu ko phải dạng mảng hoặc có đủ 3 thành phần (mỗi điều kiện là mảng dạng: [column_name, operator, value]) thì bỏ qua 
            if (!Array.isArray(condition) || !condition.length === 3) continue;
            const [column, rawOperator, rawValue] = condition;

            // Chuẩn hóa toán tử về chữ hoa và cắt khoảng trắng thừa (ví dụ 'like ' -> 'LIKE', 'in' -> 'IN')
            const operator = String(rawOperator).toUpperCase().trim();

            // Nếu column ko thuộc cột cho phép hoặc toán tử ko thuộc toán tử cho phép thì cũng bỏ qua
            if (!allowed_columns.has(column) || !ALLOWED_OPERATORS.has(operator)) {
                continue;
            }

            if (operator === 'IN') {
                // Đưa giá trị về dạng mảng 
                const values = Array.isArray(rawValue) ? rawValue : [rawValue];
                // Lọc bỏ các phần tử rỗng / null / undefined bên trong mảng
                const cleanValues = values.filter((v) => v !== undefined && v !== null && v !== '');
                // Nếu sau khi lọc không còn giá trị hợp lệ thì bỏ qua
                if (cleanValues.length === 0) continue;
                // Tạo chuỗi placeholder tương ứng số lượng phần tử, ví dụ 3 phần tử -> "?, ?, ?"
                const placeholders = cleanValues.map(() => '?').join(', ');
                // Ghép mệnh đề IN vào danh sách điều kiện
                where_clauses += ` AND ${column} IN (${placeholders})`;
                // Đẩy từng giá trị con vào mảng params theo đúng thứ tự dấu '?'
                params.push(...cleanValues);
                continue;
            }
            // Nhánh xử lý riêng cho toán tử LIKE
            if (operator === 'LIKE') {
                const trimmed = String(rawValue).trim();
                // Nếu sau khi trim là chuỗi rỗng thì bỏ qua
                if (!trimmed) continue;
                if(column === 'q'){ 
                    where_clauses += ` AND (source LIKE ? ESCAPE '\\\\' OR description LIKE ? ESCAPE '\\\\')`;
                    params.push(`%${escapeLike(trimmed)}%`);
                    params.push(`%${escapeLike(trimmed)}%`);
                }else{
                    // Dùng ESCAPE '\\' (trong chuỗi JS cần viết '\\\\') để khớp với ký tự escape ở escapeLike
                    where_clauses += ` AND ${column} LIKE ? ESCAPE '\\\\'`;
                    // Bọc từ khóa đã escape bằng hai dấu '%' để tìm gần đúng kiểu %keyword%
                    params.push(`%${escapeLike(trimmed)}%`);
                }
                continue;
            }
            // Các toán tử so sánh thông thường (=, !=, <>, >, >=, <, <=): dùng 1 dấu '?'
            where_clauses += ` AND ${column} ${operator} ?`;
            // Đẩy giá trị tương ứng vào params
            params.push(rawValue);
        }
        return { where_sql: where_clauses, params: params }
    }
}