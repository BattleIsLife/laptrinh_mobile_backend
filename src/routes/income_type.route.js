import { Router } from 'express'
import { getIncomeTypes } from '../controllers/income_type.controller.js';
const router = Router();

router.get("/api/income_types", getIncomeTypes) // Lấy danh sách các danh mục chi tiêu

export default router;