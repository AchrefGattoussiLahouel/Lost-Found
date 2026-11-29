import notificationService from "../services/notification.service.js";
import Errors from "../errors/index.js";

const getUserId = (req) => req.user?.id || req.user?._id;

class NotificationController {
  async getNotifications(req, res, next) {
    try {
      const userId = getUserId(req);

      if (!userId) {
        throw new Errors.UnauthorizedError();
      }

      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

      const result = await notificationService.getUserNotifications(
        userId,
        page,
        limit,
      );

      return res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getUnreadCount(req, res, next) {
    try {
      const userId = getUserId(req);

      if (!userId) {
        throw new Errors.UnauthorizedError();
      }

      const count = await notificationService.getUnreadCount(userId);

      return res.status(200).json({
        success: true,
        unreadCount: count,
      });
    } catch (error) {
      next(error);
    }
  }

  async markAsRead(req, res, next) {
    try {
      const userId = getUserId(req);

      if (!userId) {
        throw new Errors.UnauthorizedError();
      }

      const notification = await notificationService.markAsRead(
        req.params.id,
        userId,
      );

      if (!notification) {
        throw new Errors.NotFoundError("Notification not found");
      }

      return res.status(200).json({
        success: true,
        message: "Notification marked as read",
        notification,
      });
    } catch (error) {
      next(error);
    }
  }

  async markAllAsRead(req, res, next) {
    try {
      const userId = getUserId(req);

      if (!userId) {
        throw new Errors.UnauthorizedError();
      }

      const result = await notificationService.markAllAsRead(userId);

      return res.status(200).json({
        success: true,
        message: "All notifications marked as read",
        modifiedCount: result.modifiedCount,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new NotificationController();
