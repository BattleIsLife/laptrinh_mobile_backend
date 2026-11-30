import pool from "../config/database.js";
import DebtModel from "./debt.model.js";
import { fromMinorUnits, toMinorUnits, dateToString } from "../utils/debt_validation.js";

export default class DebtPaymentModel {

    static async getDebtPayments(userId) {
        await DebtModel.refreshStatuses(userId);
        const [rows] = await pool.execute(
            `SELECT payment.*, 
                    (payment.amount_due - payment.amount_paid) AS remaining_due,
                    debt.due_day_of_month,
                    debt.lender_name,
                    debt.debt_type
             FROM debt_payments AS payment
             JOIN debts AS debt ON debt.id = payment.debt_id
             WHERE debt.user_id = ? 
               AND payment.amount_paid >= payment.amount_due
             ORDER BY payment.payment_date DESC, payment.id DESC`,
            [userId]
        );
        return rows;
    }

    static async getUnpaidDebtPayments(userId) {
        await DebtModel.refreshStatuses(userId);
        const [rows] = await pool.execute(
            `SELECT payment.*, 
                    (payment.amount_due - payment.amount_paid) AS remaining_due,
                    debt.due_day_of_month,
                    debt.lender_name,
                    debt.debt_type
             FROM debt_payments AS payment
             JOIN debts AS debt ON debt.id = payment.debt_id
             WHERE debt.user_id = ? 
               AND payment.amount_paid < payment.amount_due
             ORDER BY payment.due_date ASC, payment.id ASC`,
            [userId]
        );
        return rows;
    }

    static async getDebtPaymentsWithCutoff(userId, dueDayOfMonth) {
        await DebtModel.refreshStatuses(userId);
        const now = new Date();
        let cutoffYear = now.getFullYear();
        let cutoffMonth = now.getMonth();
        let cutoffDay = now.getDate();

        if (cutoffDay < dueDayOfMonth) {
            cutoffDay = dueDayOfMonth;
        } else {
            cutoffMonth += 1;
            cutoffDay = dueDayOfMonth;
        }

        const cutoffDate = new Date(Date.UTC(cutoffYear, cutoffMonth, cutoffDay));

        const [rows] = await pool.execute(
            `SELECT payment.*, 
                    (payment.amount_due - payment.amount_paid) AS remaining_due,
                    debt.due_day_of_month,
                    debt.lender_name,
                    debt.debt_type
             FROM debt_payments AS payment
             JOIN debts AS debt ON debt.id = payment.debt_id
             WHERE debt.user_id = ? 
               AND payment.amount_paid >= payment.amount_due
               AND payment.due_date <= ?
             ORDER BY payment.payment_date DESC, payment.id DESC`,
            [userId, cutoffDate.toISOString().slice(0, 10)]
        );
        return rows;
    }

    static async getUnpaidDebtPaymentsWithCutoff(userId, dueDayOfMonth) {
        await DebtModel.refreshStatuses(userId);
        const now = new Date();
        let cutoffYear = now.getFullYear();
        let cutoffMonth = now.getMonth();
        let cutoffDay = now.getDate();

        if (cutoffDay < dueDayOfMonth) {
            cutoffDay = dueDayOfMonth;
        } else {
            cutoffMonth += 1;
            cutoffDay = dueDayOfMonth;
        }

        const cutoffDate = new Date(Date.UTC(cutoffYear, cutoffMonth, cutoffDay));

        const [rows] = await pool.execute(
            `SELECT payment.*, 
                    (payment.amount_due - payment.amount_paid) AS remaining_due,
                    debt.due_day_of_month,
                    debt.lender_name,
                    debt.debt_type
             FROM debt_payments AS payment
             JOIN debts AS debt ON debt.id = payment.debt_id
             WHERE debt.user_id = ? 
               AND payment.amount_paid < payment.amount_due
               AND payment.due_date <= ?
             ORDER BY payment.due_date ASC, payment.id ASC`,
            [userId, cutoffDate.toISOString().slice(0, 10)]
        );
        return rows;
    }

    static async getDebtPaymentById(id, userId) {
        await DebtModel.refreshStatuses(userId);
        const [rows] = await pool.execute(
            `SELECT payment.*,
                    debt.due_day_of_month,
                    debt.lender_name,
                    debt.debt_type,
                    debt.remaining_amount
             FROM debt_payments AS payment
             JOIN debts AS debt ON debt.id = payment.debt_id
             WHERE payment.id = ? AND debt.user_id = ?`,
            [id, userId]
        );
        return rows[0] || null;
    }

    static async recordPayment(paymentId, userId, paymentAmount, paymentDate = null) {
        const connection = await pool.getConnection();
        let transactionStarted = false;
        try {
            await connection.beginTransaction();
            transactionStarted = true;

            const [paymentReference] = await connection.execute(
                `SELECT payment.debt_id
                 FROM debt_payments AS payment
                 JOIN debts AS debt ON debt.id = payment.debt_id
                 WHERE payment.id = ? AND debt.user_id = ?`,
                [paymentId, userId]
            );
            if (paymentReference.length === 0) {
                await connection.rollback();
                transactionStarted = false;
                return null;
            }

            const debtId = paymentReference[0].debt_id;
            const [debtRows] = await connection.execute(
                `SELECT remaining_amount, monthly_payment
                 FROM debts
                 WHERE id = ? AND user_id = ?
                 FOR UPDATE`,
                [debtId, userId]
            );
            const [paymentRows] = await connection.execute(
                `SELECT id, debt_id, due_date, amount_due, amount_paid
                 FROM debt_payments
                 WHERE id = ? AND debt_id = ?
                 FOR UPDATE`,
                [paymentId, debtId]
            );
            if (debtRows.length === 0 || paymentRows.length === 0) {
                await connection.rollback();
                transactionStarted = false;
                return null;
            }

            const payment = paymentRows[0];
            const amountDue = toMinorUnits(payment.amount_due);
            const amountAlreadyPaid = toMinorUnits(payment.amount_paid);
            const remainingForPayment = amountDue - amountAlreadyPaid;
            const remainingDebt = toMinorUnits(debtRows[0].remaining_amount);
            const monthlyPayment = toMinorUnits(debtRows[0].monthly_payment);
            const amountToRecord = toMinorUnits(paymentAmount);

            if (remainingForPayment <= 0n) {
                const error = new Error("Kỳ thanh toán này đã được thanh toán đủ");
                error.code = "PAYMENT_ALREADY_SETTLED";
                throw error;
            }
            if (amountToRecord > remainingForPayment) {
                const error = new Error("Số tiền trả không được lớn hơn số tiền còn thiếu của kỳ này");
                error.code = "PAYMENT_EXCEEDS_INSTALLMENT";
                throw error;
            }
            if (amountToRecord > remainingDebt) {
                const error = new Error("Số tiền trả không được lớn hơn dư nợ còn lại");
                error.code = "PAYMENT_EXCEEDS_BALANCE";
                throw error;
            }

            const totalPaid = amountAlreadyPaid + amountToRecord;
            const now = new Date();
            const actualPaymentDate = paymentDate ?? dateToString(now);

            const isLate = DebtModel.computeIsLate(
                Number(totalPaid), Number(amountDue), payment.due_date, actualPaymentDate, now
            );
            const daysLate = DebtModel.computeDaysLate(payment.due_date, now);
            const paymentStatus = DebtModel.computePaymentStatus(
                Number(totalPaid), Number(amountDue), payment.due_date, actualPaymentDate, now
            );

            const newRemainingDebt = remainingDebt - amountToRecord;

            await connection.execute(
                `UPDATE debt_payments
                 SET amount_paid = ?, payment_date = ?,
                     is_late = ?, days_late = ?, status = ?
                 WHERE id = ?`,
                [
                    fromMinorUnits(totalPaid),
                    actualPaymentDate,
                    isLate,
                    daysLate,
                    paymentStatus,
                    paymentId
                ]
            );

            const [overdueRows] = await connection.execute(
                `SELECT COUNT(*) AS overdue_count
                 FROM debt_payments
                 WHERE debt_id = ? AND due_date < ?
                   AND amount_paid < amount_due`,
                [debtId, dateToString(now)]
            );
            const debtStatus = newRemainingDebt <= 0n
                ? "SETTLED"
                : (Number(overdueRows[0].overdue_count) > 0 ? "OVERDUE" : "ACTIVE");
            await connection.execute(
                `UPDATE debts SET remaining_amount = ?, status = ?
                 WHERE id = ? AND user_id = ?`,
                [fromMinorUnits(newRemainingDebt <= 0n ? 0n : newRemainingDebt), debtStatus, debtId, userId]
            );

            const [updatedPaymentRows] = await connection.execute(
                "SELECT * FROM debt_payments WHERE id = ?",
                [paymentId]
            );
            await connection.commit();
            transactionStarted = false;
            return {
                payment: updatedPaymentRows[0],
                debt: {
                    id: debtId,
                    remaining_amount: fromMinorUnits(newRemainingDebt <= 0n ? 0n : newRemainingDebt),
                    status: debtStatus
                }
            };
        } catch (error) {
            if (transactionStarted) {
                await connection.rollback();
            }
            throw error;
        } finally {
            connection.release();
        }
    }

    static async reviewOverduePayments(userId) {
        await DebtModel.refreshStatuses(userId);
        const [result] = await pool.execute(
            `UPDATE debt_payments AS payment
             JOIN debts AS debt ON debt.id = payment.debt_id
             SET payment.status = 'MISSED',
                 payment.is_late = TRUE,
                 payment.days_late = GREATEST(DATEDIFF(CURDATE(), payment.due_date), 0)
             WHERE debt.user_id = ?
               AND payment.due_date < CURDATE()
               AND payment.amount_paid = 0
               AND payment.status = 'PENDING'`,
            [userId]
        );
        return { updatedCount: result.affectedRows };
    }
}