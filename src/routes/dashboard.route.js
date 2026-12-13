import { Router } from 'express';
import { getDashboardData } from '../controllers/dashboard.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(verifyToken);
router.get('/api/dashboard', getDashboardData);

export default router;
