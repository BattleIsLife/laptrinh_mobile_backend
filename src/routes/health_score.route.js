import { Router } from 'express';
import { calculateHealthScore, getHealthScores } from '../controllers/health_score.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/api/users/health_score', verifyToken, calculateHealthScore);

// Lấy danh sách health_score
router.get('/api/users/health_score', verifyToken, getHealthScores);

export default router;