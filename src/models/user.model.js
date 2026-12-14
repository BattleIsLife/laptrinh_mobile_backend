import pool from "../config/database.js";
const PROFILE_FIELDS = new Set([
    'full_name',
    'phone',
    'email',
    'date_of_birth',
    'occupation',
    'number_of_dependents',
    'month_income',
    'monthly_income'
]);

export default class UserModel {
    static async updateUserOtp(email,
                               reset_otp, 
                               reset_otp_expires) {
        const sql = `UPDATE users SET reset_otp = ?, 
                                        reset_otp_expires = ? 
                       WHERE email = ?`;

        const [rows] = await pool.execute(sql, [reset_otp, reset_otp_expires, email]);
        return rows.affectedRows;
    }

    static async updateUserPassword(email,
                                    password)
    {
        const sql = `UPDATE users SET password_hash = ?
                       WHERE email = ?`;

        const [rows] = await pool.execute(sql, [password, email]);
        return rows.affectedRows;
    }
    static async getProfile(userId) {
        const [rows] = await pool.execute(
            `SELECT u.id, u.full_name, u.phone, u.email, u.date_of_birth, u.occupation,
                    u.number_of_dependents, u.monthly_income, u.created_at, u.updated_at,
                    (
                        SELECT score
                        FROM financial_scores
                        WHERE user_id = u.id
                        ORDER BY calculated_at DESC, id DESC
                        LIMIT 1
                    ) AS financial_health_score,
                    (
                        SELECT risk_level
                        FROM financial_scores
                        WHERE user_id = u.id
                        ORDER BY calculated_at DESC, id DESC
                        LIMIT 1
                    ) AS financial_health_risk_level,
                    (
                        SELECT score
                        FROM credit_scores
                        WHERE user_id = u.id
                        ORDER BY calculated_at DESC, id DESC
                        LIMIT 1
                    ) AS credit_score_value,
                    (
                        SELECT score_tier
                        FROM credit_scores
                        WHERE user_id = u.id
                        ORDER BY calculated_at DESC, id DESC
                        LIMIT 1
                    ) AS credit_score_tier
             FROM users u
             WHERE u.id = ?`,
            [userId]
        );
        const profile = rows[0];
        if (!profile) {
            return null;
        }

        const {
            financial_health_score,
            financial_health_risk_level,
            credit_score_value,
            credit_score_tier,
            ...profileData
        } = profile;

        const financialHealthStatus = {
            LOW: 'Rất tích cực',
            MEDIUM: 'Cần chú ý',
            HIGH: 'Rủi ro cao'
        };
        const creditTierText = {
            POOR: 'Kém',
            FAIR: 'Trung bình',
            GOOD: 'Tốt',
            VERY_GOOD: 'Rất tốt',
            EXCELLENT: 'Xuất sắc'
        };

        return {
            ...profileData,
            financial_health: {
                score: Number(financial_health_score) || 0,
                max_score: 100,
                status_text: financialHealthStatus[financial_health_risk_level] || 'Chưa có dữ liệu'
            },
            credit_score: {
                score: Number(credit_score_value) || 0,
                max_score: CREDIT_SCORE_MAX,
                tier_text: creditTierText[credit_score_tier] || 'Chưa có dữ liệu'
            }
        };
    }

    static async updateProfile(userId, changes) {
        const entries = Object.entries(changes).filter(([field]) => PROFILE_FIELDS.has(field));
        if (entries.length === 0) {
            throw new Error('Không có trường hợp lệ nào để cập nhật.');
        }

        const setClause = entries.map(([field]) => `${field} = ?`).join(', ');
        const values = entries.map(([, value]) => value);
        const [result] = await pool.execute(
            `UPDATE users SET ${setClause} WHERE id = ?`,
            [...values, userId]
        );

        return result.affectedRows;
    }
    
}

