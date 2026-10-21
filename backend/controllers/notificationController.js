import asyncHandler from 'express-async-handler';
import Notification from '../models/Notification.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .populate('tree', 'species qrCodeId')
    .populate('report', 'status reviewStatus')
    .populate('maintenanceTask', 'title status')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json(notifications);
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.notificationId, user: req.user._id },
    { readAt: new Date() },
    { returnDocument: 'after' }
  );
  if (!notification) {
    res.status(404);
    throw new Error('Notification not found');
  }
  res.json(notification);
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, readAt: null },
    { readAt: new Date() }
  );
  res.json({ message: 'Notifications marked as read' });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.notificationId,
    user: req.user._id,
  });
  if (!notification) {
    res.status(404);
    throw new Error('Notification not found');
  }
  res.status(204).end();
});
