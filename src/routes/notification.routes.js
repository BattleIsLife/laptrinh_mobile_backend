import {Router} from 'express';
import { getNotifications, markAsRead, markAllAsRead } from '../controllers/notification.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
const router = Router();
router.use(verifyToken);
router.get('/api/notifications', getNotifications);
router.patch('/api/notifications/:id/read', markAsRead);
router.patch('/api/notifications/read-all', markAllAsRead);
export default router;