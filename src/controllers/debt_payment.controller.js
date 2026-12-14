import DebtModel from "../models/debt.model.js";
import DebtPaymentModel from "../models/debt_payment.model.js";
import {
    isValidDecimalNumber,
    isValidId,
    isValidDate
} from "../utils/debt_validation.js";

const validationResponse = (res, errors) => res.status(400).json({
    status: "false",
    code: "INVALID_REQUEST",
    message: "Dữ liệu gửi lên không hợp lệ",
    errors
});

const validatePaymentRecord = (body) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { errors: { body: "Request body phải là một object JSON" }, amount_paid: null, payment_date: null };
    }

    const errors = Object.create(null);
    for (const field of Object.keys(body)) {
        if (!["amount_paid", "payment_date"].includes(field)) {
            errors[field] = "Chỉ được gửi amount_paid và payment_date khi ghi nhận thanh toán";
        }
    }
    if (!Object.prototype.hasOwnProperty.call(body, "amount_paid")) {
        errors.amount_paid = "amount_paid là trường bắt buộc";
    } else if (!isValidDecimalNumber(body.amount_paid) || body.amount_paid <= 0) {
        errors.amount_paid = "amount_paid phải là số dương, tối đa 13 chữ số nguyên và 2 chữ số thập phân";
    }
    if (Object.prototype.hasOwnProperty.call(body, "payment_date") && body.payment_date !== null) {
        if (!isValidDate(body.payment_date)) {
            errors.payment_date = "payment_date phải là ngày hợp lệ theo định dạng YYYY-MM-DD hoặc null";
        }
    }

    return { 
        errors, 
        amount_paid: body.amount_paid, 
        payment_date: body.payment_date ?? null 
    };
};

export const refreshDebtPayments = async (req, res) => {
    const userId = req.user?.id;
    if (!isValidId(userId)) {
        return res.status(401).json({ status: "false", message: "Token không chứa ID người dùng hợp lệ" });
    }
    try {
        await DebtModel.refreshStatuses(userId);
        return res.status(200).json({ status: "success", message: "Cập nhật trạng thái các kỳ thanh toán thành công" });
    } catch (error) {
        console.error("Làm mới trạng thái các kỳ thanh toán thất bại:", error);
        return res.status(500).json({
            status: "false",
            code: "INTERNAL_SERVER_ERROR",
            message: "Có lỗi ở phía máy chủ"
        });
    }
};

export const reviewOverduePayments = async (req, res) => {
    const userId = req.user?.id;
    if (!isValidId(userId)) {
        return res.status(401).json({ status: "false", message: "Token không chứa ID người dùng hợp lệ" });
    }
    try {
        const result = await DebtPaymentModel.reviewOverduePayments(userId);
        return res.status(200).json({ 
            status: "success", 
            message: "Rà soát kỳ quá hạn thành công", 
            data: result 
        });
    } catch (error) {
        console.error("Rà soát kỳ quá hạn thất bại:", error);
        return res.status(500).json({
            status: "false",
            code: "INTERNAL_SERVER_ERROR",
            message: "Có lỗi ở phía máy chủ"
        });
    }
};

export const getDebtPayments = async (req, res) => {
    const userId = req.user?.id;
    if (!isValidId(userId)) {
        return res.status(401).json({ status: "false", message: "Token không chứa ID người dùng hợp lệ" });
    }

    try {
        const payments = await DebtPaymentModel.getDebtPayments(userId);
        return res.status(200).json({ status: "success", data: payments });
    } catch (error) {
        console.error("Failed to get debt payments:", error);
        return res.status(500).json({
            status: "false",
            code: "INTERNAL_SERVER_ERROR",
            message: "Có lỗi ở phía máy chủ"
        });
    }
};

export const getDebtPaymentsWithCutoff = async (req, res) => {
    const userId = req.user?.id;
    if (!isValidId(userId)) {
        return res.status(401).json({ status: "false", message: "Token không chứa ID người dùng hợp lệ" });
    }
    const dueDay = req.query.due_day ? Number(req.query.due_day) : 1;
    if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
        return validationResponse(res, { due_day: "due_day phải là số nguyên từ 1 đến 31" });
    }

    try {
        const payments = await DebtPaymentModel.getDebtPaymentsWithCutoff(userId, dueDay);
        return res.status(200).json({ status: "success", data: payments });
    } catch (error) {
        console.error("Failed to get debt payments with cutoff:", error);
        return res.status(500).json({
            status: "false",
            code: "INTERNAL_SERVER_ERROR",
            message: "Có lỗi ở phía máy chủ"
        });
    }
};

export const getUnpaidDebtPayments = async (req, res) => {
    const userId = req.user?.id;
    if (!isValidId(userId)) {
        return res.status(401).json({ status: "false", message: "Token không chứa ID người dùng hợp lệ" });
    }

    try {
        const unpaidPayments = await DebtPaymentModel.getUnpaidDebtPayments(userId);
        return res.status(200).json({ status: "success", data: unpaidPayments });
    } catch (error) {
        console.error("Không nhận được các khoản thanh toán nợ chưa trả:", error);
        return res.status(500).json({
            status: "false",
            code: "INTERNAL_SERVER_ERROR",
            message: "Có lỗi ở phía máy chủ"
        });
    }
};

export const getUnpaidDebtPaymentsWithCutoff = async (req, res) => {
    const userId = req.user?.id;
    if (!isValidId(userId)) {
        return res.status(401).json({ status: "false", message: "Token không chứa ID người dùng hợp lệ" });
    }
    const dueDay = req.query.due_day ? Number(req.query.due_day) : 1;
    if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
        return validationResponse(res, { due_day: "due_day phải là số nguyên từ 1 đến 31" });
    }

    try {
        const unpaidPayments = await DebtPaymentModel.getUnpaidDebtPaymentsWithCutoff(userId, dueDay);
        return res.status(200).json({ status: "success", data: unpaidPayments });
    } catch (error) {
        console.error("Không nhận được các khoản thanh toán nợ chưa trả (with cutoff):", error);
        return res.status(500).json({
            status: "false",
            code: "INTERNAL_SERVER_ERROR",
            message: "Có lỗi ở phía máy chủ"
        });
    }
};

export const getDebtPaymentById = async (req, res) => {
    const userId = req.user?.id;
    if (!isValidId(userId)) {
        return res.status(401).json({ status: "false", message: "Token không chứa ID người dùng hợp lệ" });
    }
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ status: "false", code: "INVALID_REQUEST", message: "ID kỳ thanh toán không hợp lệ" });
    }

    try {
        const payment = await DebtPaymentModel.getDebtPaymentById(req.params.id, userId);
        if (!payment) {
            return res.status(404).json({ status: "false", message: "Không tìm thấy kỳ thanh toán" });
        }
        return res.status(200).json({ status: "success", data: payment });
    } catch (error) {
        console.error("Failed to get debt payment:", error);
        return res.status(500).json({
            status: "false",
            code: "INTERNAL_SERVER_ERROR",
            message: "Có lỗi ở phía máy chủ"
        });
    }
};

export const recordDebtPayment = async (req, res) => {
    const userId = req.user?.id;
    if (!isValidId(userId)) {
        return res.status(401).json({ status: "false", message: "Token không chứa ID người dùng hợp lệ" });
    }
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ status: "false", code: "INVALID_REQUEST", message: "ID kỳ thanh toán không hợp lệ" });
    }

    const validation = validatePaymentRecord(req.body);
    if (Object.keys(validation.errors).length > 0) {
        return validationResponse(res, validation.errors);
    }

    try {
        const result = await DebtPaymentModel.recordPayment(
            req.params.id,
            userId,
            validation.amount_paid,
            validation.payment_date
        );
        if (!result) {
            return res.status(404).json({ status: "false", message: "Không tìm thấy kỳ thanh toán" });
        }
        return res.status(200).json({
            status: "success",
            message: "Ghi nhận thanh toán thành công",
            data: result
        });
    } catch (error) {
        if ([
            "PAYMENT_ALREADY_SETTLED",
            "PAYMENT_EXCEEDS_INSTALLMENT",
            "PAYMENT_EXCEEDS_BALANCE"
        ].includes(error.code)) {
            return res.status(409).json({
                status: "false",
                code: error.code,
                message: error.message
            });
        }
        console.error("Failed to record debt payment:", error);
        return res.status(500).json({
            status: "false",
            code: "INTERNAL_SERVER_ERROR",
            message: "Có lỗi ở phía máy chủ"
        });
    }
};