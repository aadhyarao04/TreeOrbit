import asyncHandler from 'express-async-handler';
import Tree from '../models/Tree.js';
import ConditionReport from '../models/ConditionReport.js';
import { notifyOfficers, notifyUser } from '../services/notificationService.js';
import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  validateConditionReport,
  validateTreeIdentifier,
  validateTreeInput,
} from '../utils/validation.js';

/*
------------------------------------------------
Register a new tree
POST /api/trees
Access: Private (Volunteer / Officer)
------------------------------------------------
*/

export const registerTree = asyncHandler(async (req, res) => {
  const validationError = validateTreeInput(req.body);
  if (validationError) {
    res.status(400);
    throw new Error(validationError);
  }

  const { species, plantationDate, latitude, longitude, locationType, photoUrl } = req.body;
  const qrCodeId = crypto.randomBytes(5).toString('hex');

  const tree = await Tree.create({
    species,
    plantationDate,
    locationCoords: {
      latitude,
      longitude
    },
    locationType,
    qrCodeId,
    photoUrl,
    plantedBy: req.user._id
  });

  res.status(201).json(tree);

});


/*
------------------------------------------------
Get all trees
GET /api/trees
Access: Public
------------------------------------------------
*/

export const getTrees = asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const requestedLimit = Number(req.query.limit || 25);
  if (!Number.isInteger(page) || page < 1
    || !Number.isInteger(requestedLimit) || requestedLimit < 1) {
    res.status(400);
    throw new Error('Page and limit must be positive integers');
  }
  const limit = Math.min(requestedLimit, 100);
  const query = {};
  if (req.query.needsAttention === 'true') {
    query.status = { $in: ['Needs Water', 'Damaged', 'Dead'] };
  }
  if (req.query.status && req.query.status !== 'All Trees') {
    if (!['Healthy', 'Needs Water', 'Damaged', 'Dead'].includes(req.query.status)) {
      res.status(400);
      throw new Error('Invalid tree status filter');
    }
    if (query.status) {
      query.status = { $in: [req.query.status] };
    } else {
      query.status = req.query.status;
    }
  }
  if (req.query.search) {
    const search = String(req.query.search).trim().slice(0, 100);
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { species: { $regex: escaped, $options: 'i' } },
      { qrCodeId: { $regex: escaped, $options: 'i' } },
    ];
  }
  const [trees, total] = await Promise.all([
    Tree.find(query)
      .populate('plantedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Tree.countDocuments(query),
  ]);

  res.json({
    trees,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

export const getTreeStats = asyncHandler(async (req, res) => {
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCMonth(start.getUTCMonth() - 5);

  const [statusCounts, plantingCounts] = await Promise.all([
    Tree.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Tree.aggregate([
      { $match: { plantationDate: { $gte: start } } },
      {
        $group: {
          _id: {
            year: { $year: '$plantationDate' },
            month: { $month: '$plantationDate' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
  ]);

  const counts = Object.fromEntries(statusCounts.map(({ _id, count }) => [_id, count]));
  const monthlyPlantings = [];
  for (let offset = 0; offset < 6; offset += 1) {
    const date = new Date(start);
    date.setUTCMonth(start.getUTCMonth() + offset);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    monthlyPlantings.push({
      name: date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
      planted: plantingCounts.find((item) => item._id.year === year && item._id.month === month)?.count || 0,
    });
  }

  res.json({
    total: Object.values(counts).reduce((sum, count) => sum + count, 0),
    healthy: counts.Healthy || 0,
    needsWater: counts['Needs Water'] || 0,
    damaged: counts.Damaged || 0,
    dead: counts.Dead || 0,
    monthlyPlantings,
  });
});


/*
------------------------------------------------
Get single tree (QR ID or Mongo ID)
GET /api/trees/:qrCodeId
Access: Public
------------------------------------------------
*/

export const getTreeById = asyncHandler(async (req, res) => {
  const id = req.params.qrCodeId;
  const identifierError = validateTreeIdentifier(id);
  if (identifierError) {
    res.status(400);
    throw new Error(identifierError);
  }

  let tree = await Tree.findOne({ qrCodeId: id })
    .populate('plantedBy', 'name');

  if (!tree && mongoose.isValidObjectId(id)) {
    tree = await Tree.findById(id)
      .populate('plantedBy', 'name');
  }

  if (!tree) {
    res.status(404);
    throw new Error('Tree not found');
  }

  const reports = await ConditionReport.find({
    tree: tree._id,
    reviewStatus: 'verified',
  })
    .select('status comment photoUrl createdAt')
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  res.json({
    ...tree.toObject(),
    reports: reports.map((report) => ({
      _id: report._id,
      status: report.status,
      comment: report.comment,
      photoUrl: report.photoUrl,
      date: report.createdAt,
      reviewStatus: 'verified',
    })),
  });
});

export const submitConditionReport = asyncHandler(async (req, res) => {
  const identifierError = validateTreeIdentifier(req.params.qrCodeId);
  if (identifierError) {
    res.status(400);
    throw new Error(identifierError);
  }
  const validationError = validateConditionReport(req.body);
  if (validationError) {
    res.status(400);
    throw new Error(validationError);
  }

  const treeFilter = req.params.qrCodeId.length === 24
    ? { _id: req.params.qrCodeId }
    : { qrCodeId: req.params.qrCodeId };
  const tree = await Tree.findOne(treeFilter);
  if (!tree) {
    res.status(404);
    throw new Error('Tree not found');
  }

  const report = await ConditionReport.create({
    tree: tree._id,
    submittedBy: req.user._id,
    status: req.body.status,
    comment: req.body.comment?.trim() || '',
    photoUrl: req.body.photoUrl || '',
  });

  let notificationWarning;
  try {
    await notifyOfficers({
      title: 'Condition report submitted',
      message: `${tree.species} (ID: ${tree.qrCodeId}) was reported as ${report.status}.`,
      treeId: tree._id,
      reportId: report._id,
    });
  } catch (error) {
    console.error('Condition report was saved but officer notifications failed:', error);
    notificationWarning = 'The report was saved, but officers could not be notified.';
  }
  res.status(201).json({ ...report.toObject(), notificationWarning });
});

export const getMyConditionReports = asyncHandler(async (req, res) => {
  const reports = await ConditionReport.find({ submittedBy: req.user._id })
    .populate('tree', 'species qrCodeId status')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json(reports);
});

export const getConditionReports = asyncHandler(async (req, res) => {
  const reports = await ConditionReport.find({
    reviewStatus: req.query.status === 'all' ? { $in: ['pending', 'verified', 'rejected'] } : 'pending',
  })
    .populate('tree', 'species qrCodeId locationCoords status')
    .populate('submittedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json(reports);
});

export const reviewConditionReport = asyncHandler(async (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400);
    throw new Error('Request body must be a JSON object');
  }
  const { decision, reviewComment = '' } = req.body;
  if (!['verified', 'rejected'].includes(decision)) {
    res.status(400);
    throw new Error('Decision must be verified or rejected');
  }
  if (typeof reviewComment !== 'string' || reviewComment.length > 1000) {
    res.status(400);
    throw new Error('Review comment must be a string of at most 1000 characters');
  }

  const report = await ConditionReport.findById(req.params.reportId);
  if (!report) {
    res.status(404);
    throw new Error('Condition report not found');
  }
  if (report.reviewStatus !== 'pending') {
    res.status(409);
    throw new Error('Condition report has already been reviewed');
  }

  const tree = decision === 'verified'
    ? await Tree.findById(report.tree)
    : null;
  if (decision === 'verified' && !tree) {
    res.status(404);
    throw new Error('Tree associated with the report no longer exists');
  }

  const reviewedReport = await ConditionReport.findOneAndUpdate(
    { _id: report._id, reviewStatus: 'pending' },
    {
      reviewStatus: decision,
      reviewedBy: req.user._id,
      reviewComment: reviewComment.trim(),
      reviewedAt: new Date(),
    },
    { returnDocument: 'after' }
  );
  if (!reviewedReport) {
    res.status(409);
    throw new Error('Condition report has already been reviewed');
  }

  if (decision === 'verified') {
    try {
      const result = await Tree.updateOne(
        { _id: tree._id },
        {
          $set: { status: reviewedReport.status },
          $push: {
            maintenanceHistory: {
              action: `Verified condition report: ${reviewedReport.status}`,
              performedBy: req.user._id,
            },
          },
        },
        { runValidators: true }
      );
      if (result.matchedCount === 0) {
        res.status(404);
        throw new Error('Tree associated with the report no longer exists');
      }
    } catch (error) {
      try {
        const rollbackResult = await ConditionReport.updateOne(
          { _id: reviewedReport._id, reviewStatus: 'verified', reviewedBy: req.user._id },
          {
            $set: {
              reviewStatus: 'pending',
              reviewedBy: null,
              reviewComment: '',
              reviewedAt: null,
            },
          }
        );
        if (rollbackResult.matchedCount !== 1) {
          throw new Error('Review state could not be restored');
        }
      } catch (rollbackError) {
        console.error('Tree status update and report-review rollback both failed:', {
          updateError: error,
          rollbackError,
          reportId: reviewedReport._id,
        });
        res.status(503);
        throw new Error('Report review could not be completed; operator reconciliation is required');
      }
      throw error;
    }
  }

  let notificationWarning;
  try {
    await notifyUser({
      userId: report.submittedBy,
      title: decision === 'verified' ? 'Report verified' : 'Report needs changes',
      message: decision === 'verified'
        ? 'Your tree condition report was verified.'
        : `Your tree condition report was rejected${reviewComment.trim() ? `: ${reviewComment.trim()}` : '.'}`,
      treeId: report.tree,
      reportId: report._id,
    });
  } catch (error) {
    console.error('Condition report was reviewed but the submitter notification failed:', error);
    notificationWarning = 'The report was reviewed, but the submitter could not be notified.';
  }
  res.json({ ...reviewedReport.toObject(), notificationWarning });
});
