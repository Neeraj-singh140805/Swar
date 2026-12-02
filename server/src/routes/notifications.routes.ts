import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.middleware';

export const notificationsRouter = Router();

// Get user notifications
notificationsRouter.get('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { notifications, unreadCount } = db.getNotifications(req.user!.id);
    res.json({
      success: true,
      data: {
        notifications,
        unreadCount
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Mark single notification read
notificationsRouter.put('/:id/read', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = db.markNotificationRead(req.params.id, req.user!.id);
    res.json({
      success: ok,
      message: ok ? 'Notification marked as read' : 'Notification not found'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Mark all notifications read
notificationsRouter.put('/read-all', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const count = db.markAllNotificationsRead(req.user!.id);
    res.json({
      success: true,
      message: `${count} notifications marked as read`
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
