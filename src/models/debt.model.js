import pool from "../config/database.js";
import {
    dateToString,
    fromMinorUnits,
    toMinorUnits
} from "../utils/debt_validation.js";

const DEBT_UPDATE_FIELDS = new Set([
    "lender_name",
    "debt_type",
    "total_amount",
    "credit_limit",
    "monthly_payment",
    "interest_rate",
    "start_date",
    "end_date",
    "due_day_of_month"
]);

export default class DebtModel {

    static computePaymentStatus(amountPaid, amountDue, dueDate, paymentDate, now = new Date()) {
        const isOverdue = new Date(dueDate) < now;
        const isPaid = amountPaid >= amountDue;
        const isPartial = amountPaid > 0 && amountPaid < amountDue;

        if (isPaid) {
            if (paymentDate && new Date(paymentDate) > new Date(dueDate)) {
                return 'LATE';
            }
            return 'PAID';
        }

        if (isPartial) {
            return isOverdue ? 'MISSED' : 'PENDING';
        }

        return isOverdue ? 'MISSED' : 'PENDING';
    }

    static computeIsLate(amountPaid, amountDue, dueDate, paymentDate, now = new Date()) {
        if (paymentDate && new Date(paymentDate) > new Date(dueDate)) return true;
        if (amountPaid < amountDue && new Date(dueDate) < now) return true;
        return false;
    }

    static computeDaysLate(dueDate, now = new Date()) {
        const diff = now - new Date(dueDate);
        return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
    }

    static async refreshStatuses(userId) {
        const now = new Date();
        const [payments] = await pool.execute(
            `SELECT payment.id, payment.amount_paid, payment.amount_due,
                    payment.due_date, payment.payment_date
             FROM debt_payments AS payment
             JOIN debts AS debt ON debt.id = payment.debt_id
             WHERE debt.user_id = ?
               AND (payment.due_date < ? OR payment.amount_paid > 0)`,
            [userId, dateToString(now)]
        );

        for (const p of payments) {
            const amountPaid = Number(p.amount_paid);
            const amountDue = Number(p.amount_due);
            const dueDate = new Date(p.due_date);
            const paymentDate = p.payment_date ? new Date(p.payment_date) : null;

            const status = this.computePaymentStatus(amountPaid, amountDue, dueDate, paymentDate, now);
            const isLate = this.computeIsLate(amountPaid, amountDue, dueDate, paymentDate, now);
            const daysLate = this.computeDaysLate(dueDate, now);

            await pool.execute(
                `UPDATE debt_payments SET status = ?, is_late = ?, days_late = ? WHERE id = ?`,
                [status, isLate, daysLate, p.id]
            );
        }

        // Cập nhật debt status dựa trên payment statuses
        await pool.execute(
            `UPDATE debts AS d
             SET d.status = CASE
                 WHEN d.remaining_amount = 0 THEN 'SETTLED'
                 WHEN EXISTS (
                     SELECT 1 FROM debt_payments dp
                     WHERE dp.debt_id = d.id
                       AND dp.due_date < ?
                       AND dp.amount_paid < dp.amount_due
                 ) THEN 'OVERDUE'
                 ELSE 'ACTIVE'
             END
             WHERE d.user_id = ?`,
            [dateToString(now), userId]
        );
    }

    static async getDebts(userId) {
        await this.refreshStatuses(userId);
        const [rows] = await pool.execute(
            "SELECT * FROM debts WHERE user_id = ? ORDER BY created_at DESC",
            [userId]
        );
        return rows;
    }

    static async getDebtById(id, userId) {
        await this.refreshStatuses(userId);
        const [rows] = await pool.execute(
            "SELECT * FROM debts WHERE id = ? AND user_id = ?",
            [id, userId]
        );
        return rows[0] || null;
    }

    static generateInstallments(startDateStr, endDateStr, dueDayOfMonth, remainingAmount) {
        const dueDay = Number(dueDayOfMonth ?? 1);
        const startDate = new Date(`${startDateStr}T00:00:00Z`);
        const endDate = endDateStr ? new Date(`${endDateStr}T00:00:00Z`) : null;

        const dueDates = [];
        let year = startDate.getUTCFullYear();
        let month = startDate.getUTCMonth() + 2; // Kỳ đầu = tháng SAU start_date

        while (true) {
            const firstDayNextMonth = new Date(Date.UTC(year, month, 1));
            year = firstDayNextMonth.getUTCFullYear();
            month = firstDayNextMonth.getUTCMonth();

            const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
            const dueDate = new Date(Date.UTC(year, month, Math.min(dueDay, lastDay)));

            if (endDate && dueDate > endDate) break;
            dueDates.push(dueDate);

            month += 1;
        }

        const n = dueDates.length;
        if (n === 0) return [];

        const baseAmount = remainingAmount / BigInt(n);
        const remainder = remainingAmount % BigInt(n);

        const installments = [];
        for (let i = 0; i < n; i++) {
            let amountDue = baseAmount;
            if (i === n - 1) {
                amountDue += remainder;
            }
            installments.push({
                due_date: dueDates[i].toISOString().slice(0, 10),
                amount_due: fromMinorUnits(amountDue)
            });
        }

        return installments;
    }

    static async createDebt(userId, debtData) {
        const connection = await pool.getConnection();
        let transactionStarted = false;
        try {
            await connection.beginTransaction();
            transactionStarted = true;

            const remainingAmount = toMinorUnits(debtData.remaining_amount);
            const monthlyPayment = toMinorUnits(debtData.monthly_payment);

            if (remainingAmount > 0n && monthlyPayment <= 0n) {
                const error = new Error("monthly_payment phải lớn hơn 0 khi còn dư nợ");
                error.code = "INVALID_MONTHLY_PAYMENT";
                throw error;
            }

            const status = remainingAmount === 0n ? "SETTLED" : "ACTIVE";
            const [result] = await connection.execute(
                `INSERT INTO debts (
                    user_id, lender_name, debt_type, total_amount, remaining_amount,
                    credit_limit, monthly_payment, interest_rate, start_date, end_date,
                    due_day_of_month, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    userId,
                    debtData.lender_name,
                    debtData.debt_type,
                    String(debtData.total_amount),
                    String(debtData.remaining_amount),
                    String(debtData.credit_limit ?? 0),
                    String(debtData.monthly_payment),
                    String(debtData.interest_rate ?? 0),
                    debtData.start_date,
                    debtData.end_date ?? null,
                    debtData.due_day_of_month ?? 1,
                    status
                ]
            );

            if (remainingAmount > 0n) {
                const debtId = result.insertId;
                const installments = this.generateInstallments(
                    debtData.start_date,
                    debtData.end_date,
                    debtData.due_day_of_month,
                    remainingAmount
                );

                if (installments.length === 0) {
                    const error = new Error("Không thể sinh kỳ thanh toán (kiem tra start_date, end_date, due_day_of_month)");
                    error.code = "NO_INSTALLMENTS_GENERATED";
                    throw error;
                }

                for (const item of installments) {
                    await connection.execute(
                        `INSERT INTO debt_payments (debt_id, due_date, amount_due) VALUES (?, ?, ?)`,
                        [debtId, item.due_date, item.amount_due]
                    );
                }

                if (debtData.end_date) {
                    const [checkRows] = await connection.execute(
                        `SELECT SUM(amount_due) as total_due FROM debt_payments WHERE debt_id = ?`,
                        [debtId]
                    );
                    const totalDue = toMinorUnits(checkRows[0].total_due);
                    if (totalDue < remainingAmount) {
                        const error = new Error("ngày kết thúc quá sớm, không thể xếp hết dư nợ vào lịch");
                        error.code = "END_DATE_TOO_EARLY";
                        throw error;
                    }
                }
            }

            await connection.commit();
            transactionStarted = false;
            return this.getDebtById(result.insertId, userId);
        } catch (error) {
            if (transactionStarted) {
                await connection.rollback();
            }
            throw error;
        } finally {
            connection.release();
        }
    }

    static async updateDebt(id, userId, changes) {
        const entries = Object.entries(changes).filter(([field]) => DEBT_UPDATE_FIELDS.has(field));
        if (entries.length === 0) {
            throw new Error("Không có trường hợp lệ để cập nhật.");
        }

        const setClause = entries.map(([field]) => `${field} = ?`).join(", ");
        const values = entries.map(([, value]) => value instanceof Date
            ? dateToString(value)
            : typeof value === "number" ? String(value) : value);
        const [result] = await pool.execute(
            `UPDATE debts SET ${setClause} WHERE id = ? AND user_id = ?`,
            [...values, id, userId]
        );
        return result.affectedRows;
    }

    static async deleteDebt(id, userId) {
        const [result] = await pool.execute(
            "DELETE FROM debts WHERE id = ? AND user_id = ?",
            [id, userId]
        );
        return result.affectedRows;
    }
}