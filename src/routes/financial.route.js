import { Router } from 'express';
import { getFinancialData } from '../controllers/financial.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/api/financial/data', verifyToken, getFinancialData)

export default router;