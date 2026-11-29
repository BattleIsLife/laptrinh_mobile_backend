import DebtModel from "../models/debt.model.js";
import DebtPaymentModel from "../models/debt_payment.model.js";
import {
    isValidDecimalNumber,
    isValidId
} from "../utils/debt_validation.js";

const validationResponse = (res, errors) => res.status(400).json({
    status: "false",
    code: "INVALID_REQUEST",
    message: "Dữ liệu gửi lên không hợp lệ",
    errors
});

const validatePaymentRecord = (body) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { errors: { body: "Request body phải là một object JSON" }, amount_paid: null };
    }

    const errors = Object.create(null);
    for (const field of Object.keys(body)) {
        if (field !== "amount_paid") {
            errors[field] = "Chỉ được gửi amount_paid khi ghi nhận thanh toán";
        }
    }
    if (!Object.prototype.hasOwnProperty.call(body, "amount_paid")) {
        errors.amount_paid = "amount_paid là trường bắt buộc";
    } else if (!isValidDecimalNumber(body.amount_paid) || body.amount_paid <= 0) {
        errors.amount_paid = "amount_paid phải là số dương, tối đa 13 chữ số nguyên và 2 chữ số thập phân";
    }

    return { errors, amount_paid: body.amount_paid };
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
        console.error("lam moi trạng thái các kỳ thanh toán that bai:", error);
        return res.status(500).json({
            status: "false",
            code: "INTERNAL_SERVER_ERROR",
            message: "Có lỗi ở phía máy chủ"
        });
    }
}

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
export const getunpaidDebtPayments = async (req, res) => {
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
            validation.amount_paid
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
