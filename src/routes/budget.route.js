import { Router } from 'express'
import { getBudgets, getBudget, addBudget, updateBudget, deleteBudget} from '../controllers/budget.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
const router = Router();

router.route("/api/budget")
.get(verifyToken, getBudgets) // Lấy danh sách các ngân sách
.post(verifyToken, addBudget) // Tạo một ngân sách

router.route("/api/budget/:id")
.get(verifyToken, getBudget) // Lấy thông tin 1 ngân sách
.put(verifyToken, updateBudget) // Cập nhật một ngân sách
.delete(verifyToken, deleteBudget) // Xóa một ngân sách

export default router;