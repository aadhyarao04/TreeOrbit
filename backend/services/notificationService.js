import Notification from '../models/Notification.js';
import User from '../models/User.js';

export const notifyOfficers = async ({
  type = 'report',
  title,
  message,
  treeId,
  reportId,
  maintenanceTaskId,
}) => {
  const officers = await User.find({ role: 'officer' }).select('_id').lean();
  if (officers.length === 0) return;

  await Notification.insertMany(officers.map(({ _id }) => ({
    user: _id,
    type,
    title,
    message,
    tree: treeId,
    report: reportId,
    maintenanceTask: maintenanceTaskId,
  })));
};

export const notifyUser = async ({
  userId,
  title,
  message,
  treeId,
  reportId,
  maintenanceTaskId,
  type = 'report',
}) => {
  await Notification.create({
    user: userId,
    type,
    title,
    message,
    tree: treeId,
    report: reportId,
    maintenanceTask: maintenanceTaskId,
  });
};
