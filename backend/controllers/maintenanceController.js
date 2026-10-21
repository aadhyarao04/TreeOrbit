import asyncHandler from 'express-async-handler';
import mongoose from 'mongoose';
import MaintenanceTask from '../models/MaintenanceTask.js';
import Tree from '../models/Tree.js';
import User from '../models/User.js';
import { notifyOfficers, notifyUser } from '../services/notificationService.js';
import { validateMaintenanceTask, validateTaskCompletion } from '../utils/validation.js';

const taskStatuses = ['pending', 'assigned', 'in_progress', 'completed', 'verified', 'rejected'];

const parsePagination = (query) => {
  const page = Number(query.page || 1);
  const requestedLimit = Number(query.limit || 25);
  if (!Number.isInteger(page) || page < 1
    || !Number.isInteger(requestedLimit) || requestedLimit < 1) {
    return null;
  }
  return { page, limit: Math.min(requestedLimit, 100) };
};

const addNotification = async (createNotification, actionDescription, resourceId) => {
  try {
    await createNotification();
    return undefined;
  } catch (error) {
    console.error(`${actionDescription} was saved but notification delivery failed:`, error);
    return 'The task change was saved, but one or more notifications could not be delivered.';
  }
};

const taskFields = 'tree title description taskType priority createdBy assignedTo status completionDetails completionPhotoUrl reviewedBy reviewComment reviewedAt createdAt updatedAt';

export const getMaintenanceTasks = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query);
  if (!pagination) {
    res.status(400);
    throw new Error('Page and limit must be positive integers');
  }
  const query = req.user.role === 'officer'
    ? {}
    : { assignedTo: req.user._id };
  const summaryQuery = { ...query };
  if (req.query.status && req.query.status !== 'all') {
    if (!taskStatuses.includes(req.query.status)) {
      res.status(400);
      throw new Error('Invalid maintenance task status');
    }
    query.status = req.query.status;
  }

  const [tasks, total, statusCounts] = await Promise.all([
    MaintenanceTask.find(query)
      .select(taskFields)
      .populate('tree', 'species qrCodeId status locationCoords')
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((pagination.page - 1) * pagination.limit)
      .limit(pagination.limit),
    MaintenanceTask.countDocuments(query),
    MaintenanceTask.aggregate([
      { $match: summaryQuery },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);
  const counts = Object.fromEntries(statusCounts.map(({ _id, count }) => [_id, count]));

  res.json({
    tasks,
    pagination: {
      ...pagination,
      total,
      pages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
    summary: {
      open: (counts.pending || 0) + (counts.assigned || 0) + (counts.in_progress || 0),
      awaitingReview: counts.completed || 0,
      verified: counts.verified || 0,
    },
  });
});

export const getMaintenanceVolunteers = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query);
  if (!pagination) {
    res.status(400);
    throw new Error('Page and limit must be positive integers');
  }
  const query = { role: 'volunteer' };
  if (req.query.search) {
    if (typeof req.query.search !== 'string' || req.query.search.length > 100) {
      res.status(400);
      throw new Error('Volunteer search must be at most 100 characters');
    }
    const search = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
  }
  const [volunteers, total] = await Promise.all([
    User.find(query)
      .select('name email')
      .sort({ name: 1 })
      .skip((pagination.page - 1) * pagination.limit)
      .limit(pagination.limit)
      .lean(),
    User.countDocuments(query),
  ]);
  res.json({
    volunteers,
    pagination: {
      ...pagination,
      total,
      pages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
  });
});

export const createMaintenanceTask = asyncHandler(async (req, res) => {
  const validationError = validateMaintenanceTask(req.body);
  if (validationError) {
    res.status(400);
    throw new Error(validationError);
  }
  const tree = await Tree.findOne({ qrCodeId: req.body.qrCodeId }).select('_id');
  if (!tree) {
    res.status(404);
    throw new Error('Tree not found');
  }

  const task = await MaintenanceTask.create({
    tree: tree._id,
    title: req.body.title.trim(),
    description: req.body.description.trim(),
    taskType: req.body.taskType,
    priority: req.body.priority,
    createdBy: req.user._id,
  });
  res.status(201).json(task);
});

export const assignMaintenanceTask = asyncHandler(async (req, res) => {
  const { assignedTo } = req.body || {};
  if (typeof assignedTo !== 'string' || !/^[a-f\d]{24}$/i.test(assignedTo)
    || !mongoose.isValidObjectId(assignedTo)) {
    res.status(400);
    throw new Error('A valid volunteer account ID is required');
  }
  const volunteer = await User.findOne({ _id: assignedTo, role: 'volunteer' }).select('_id name');
  if (!volunteer) {
    res.status(400);
    throw new Error('Tasks can only be assigned to an eligible volunteer');
  }
  const task = await MaintenanceTask.findOneAndUpdate(
    { _id: req.params.taskId, status: { $in: ['pending', 'assigned'] } },
    { assignedTo: volunteer._id, status: 'assigned' },
    { returnDocument: 'after', runValidators: true }
  );
  if (!task) {
    const existingTask = await MaintenanceTask.exists({ _id: req.params.taskId });
    res.status(existingTask ? 409 : 404);
    throw new Error(existingTask
      ? 'Only pending or assigned tasks can be reassigned'
      : 'Maintenance task not found');
  }

  const notificationWarning = await addNotification(
    () => notifyUser({
      userId: volunteer._id,
      type: 'maintenance',
      title: 'Maintenance task assigned',
      message: `You have been assigned: ${task.title}.`,
      treeId: task.tree,
      maintenanceTaskId: task._id,
    }),
    'Maintenance task assignment',
    task._id
  );
  res.json({ ...task.toObject(), notificationWarning });
});

export const startMaintenanceTask = asyncHandler(async (req, res) => {
  const task = await MaintenanceTask.findOneAndUpdate(
    {
      _id: req.params.taskId,
      assignedTo: req.user._id,
      status: { $in: ['assigned', 'rejected'] },
    },
    { status: 'in_progress', reviewedBy: null, reviewComment: '', reviewedAt: null },
    { returnDocument: 'after', runValidators: true }
  );
  if (!task) {
    const ownedTask = await MaintenanceTask.exists({
      _id: req.params.taskId,
      assignedTo: req.user._id,
    });
    res.status(ownedTask ? 409 : 404);
    throw new Error(ownedTask
      ? 'Only assigned or rejected tasks can be started'
      : 'Assigned maintenance task not found');
  }
  res.json(task);
});

export const completeMaintenanceTask = asyncHandler(async (req, res) => {
  const validationError = validateTaskCompletion(req.body);
  if (validationError) {
    res.status(400);
    throw new Error(validationError);
  }
  const task = await MaintenanceTask.findOneAndUpdate(
    { _id: req.params.taskId, assignedTo: req.user._id, status: 'in_progress' },
    {
      status: 'completed',
      completionDetails: req.body.completionDetails.trim(),
      completionPhotoUrl: req.body.photoUrl || '',
    },
    { returnDocument: 'after', runValidators: true }
  );
  if (!task) {
    const ownedTask = await MaintenanceTask.exists({
      _id: req.params.taskId,
      assignedTo: req.user._id,
    });
    res.status(ownedTask ? 409 : 404);
    throw new Error(ownedTask
      ? 'Only in-progress tasks can be submitted as complete'
      : 'Assigned maintenance task not found');
  }

  const notificationWarning = await addNotification(
    () => notifyOfficers({
      type: 'maintenance',
      title: 'Maintenance work completed',
      message: `Volunteer submitted completion details for: ${task.title}.`,
      treeId: task.tree,
      maintenanceTaskId: task._id,
    }),
    'Maintenance completion',
    task._id
  );
  res.json({ ...task.toObject(), notificationWarning });
});

export const reviewMaintenanceTask = asyncHandler(async (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400);
    throw new Error('Request body must be a JSON object');
  }
  const { decision, reviewComment = '' } = req.body;
  if (!['verified', 'rejected'].includes(decision)) {
    res.status(400);
    throw new Error('Decision must be verified or rejected');
  }
  if (typeof reviewComment !== 'string' || reviewComment.length > 1000
    || (decision === 'rejected' && reviewComment.trim().length < 3)) {
    res.status(400);
    throw new Error('A review comment of at most 1000 characters is required when rejecting work');
  }
  const task = await MaintenanceTask.findOneAndUpdate(
    { _id: req.params.taskId, status: 'completed' },
    {
      status: decision,
      reviewedBy: req.user._id,
      reviewComment: reviewComment.trim(),
      reviewedAt: new Date(),
    },
    { returnDocument: 'after', runValidators: true }
  );
  if (!task) {
    const existingTask = await MaintenanceTask.exists({ _id: req.params.taskId });
    res.status(existingTask ? 409 : 404);
    throw new Error(existingTask
      ? 'Only completed maintenance work can be reviewed'
      : 'Maintenance task not found');
  }

  let historyWarning;
  if (decision === 'verified') {
    try {
      const historyUpdate = await Tree.updateOne(
        { _id: task.tree },
        {
          $push: {
            maintenanceHistory: {
              action: `Verified maintenance: ${task.title}`,
              performedBy: req.user._id,
            },
          },
        }
      );
      if (historyUpdate.matchedCount === 0) {
        historyWarning = 'The task was verified, but its tree no longer exists for maintenance history.';
      }
    } catch (error) {
      console.error('Maintenance task was verified but tree history could not be updated:', error);
      historyWarning = 'The task was verified, but tree maintenance history could not be updated.';
    }
  }

  const notificationWarning = await addNotification(
    () => notifyUser({
      userId: task.assignedTo,
      type: 'maintenance',
      title: decision === 'verified' ? 'Maintenance work verified' : 'Maintenance work needs revision',
      message: decision === 'verified'
        ? `Your work on "${task.title}" was verified.`
        : `Your work on "${task.title}" was rejected: ${reviewComment.trim()}`,
      treeId: task.tree,
      maintenanceTaskId: task._id,
    }),
    'Maintenance review',
    task._id
  );
  res.json({
    ...task.toObject(),
    notificationWarning,
    historyWarning,
  });
});
