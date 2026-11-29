import { Router } from "express";
import {
    getDebtPayments,
    getDebtPaymentsWithCutoff,
    getUnpaidDebtPayments,
    getUnpaidDebtPaymentsWithCutoff,
    getDebtPaymentById,
    recordDebtPayment,
    refreshDebtPayments,
    reviewOverduePayments
} from "../controllers/debt_payment.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyToken);

router.get("/api/debt-payments/unpaid", getUnpaidDebtPayments);
router.get("/api/debt-payments/unpaid/cutoff", getUnpaidDebtPaymentsWithCutoff);
router.get("/api/debt-payments", getDebtPayments);
router.get("/api/debt-payments/cutoff", getDebtPaymentsWithCutoff);
router.get("/api/debt-payments/:id", getDebtPaymentById);
router.patch("/api/debt-payments/:id", recordDebtPayment);
router.post("/api/debt-payments/refresh", refreshDebtPayments);
router.post("/api/debt-payments/review-overdue", reviewOverduePayments);

export default router;