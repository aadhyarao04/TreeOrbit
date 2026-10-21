import asyncHandler from 'express-async-handler';
import Adoption from '../models/Adoption.js';
import Tree from '../models/Tree.js';
import { validateTreeIdentifier } from '../utils/validation.js';

export const getAvailableTrees = asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const requestedLimit = Number(req.query.limit || 25);
  if (!Number.isInteger(page) || page < 1
    || !Number.isInteger(requestedLimit) || requestedLimit < 1) {
    res.status(400);
    throw new Error('Page and limit must be positive integers');
  }
  const limit = Math.min(requestedLimit, 100);
  const match = { status: { $ne: 'Dead' } };
  if (req.query.search) {
    if (typeof req.query.search !== 'string' || req.query.search.length > 100) {
      res.status(400);
      throw new Error('Search must be at most 100 characters');
    }
    const search = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (search) {
      match.$or = [
        { species: { $regex: search, $options: 'i' } },
        { qrCodeId: { $regex: search, $options: 'i' } },
      ];
    }
  }
  const [result] = await Tree.aggregate([
    { $match: match },
    {
      $lookup: {
        from: Adoption.collection.name,
        localField: '_id',
        foreignField: 'tree',
        pipeline: [{ $match: { status: 'active' } }, { $limit: 1 }],
        as: 'activeAdoptions',
      },
    },
    { $match: { $expr: { $eq: [{ $size: '$activeAdoptions' }, 0] } } },
    { $sort: { createdAt: -1 } },
    {
      $facet: {
        trees: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              species: 1,
              plantationDate: 1,
              locationCoords: 1,
              locationType: 1,
              status: 1,
              qrCodeId: 1,
              photoUrl: 1,
            },
          },
        ],
        total: [{ $count: 'count' }],
      },
    },
  ]);
  const total = result.total[0]?.count || 0;
  res.json({
    trees: result.trees,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getMyAdoptions = asyncHandler(async (req, res) => {
  const adoptions = await Adoption.find({ adopter: req.user._id, status: 'active' })
    .populate('tree', 'species qrCodeId status locationCoords photoUrl')
    .sort({ adoptedAt: -1 });
  res.json(adoptions);
});

export const adoptTree = asyncHandler(async (req, res) => {
  const identifierError = validateTreeIdentifier(req.params.qrCodeId);
  if (identifierError) {
    res.status(400);
    throw new Error(identifierError);
  }
  const treeFilter = req.params.qrCodeId.length === 24
    ? { _id: req.params.qrCodeId }
    : { qrCodeId: req.params.qrCodeId };
  const tree = await Tree.findOne(treeFilter).select('_id species status');
  if (!tree) {
    res.status(404);
    throw new Error('Tree not found');
  }
  if (tree.status === 'Dead') {
    res.status(409);
    throw new Error('A dead tree cannot be adopted');
  }

  const adoption = await Adoption.create({
    tree: tree._id,
    adopter: req.user._id,
  });
  res.status(201).json(adoption);
});

export const endAdoption = asyncHandler(async (req, res) => {
  const adoption = await Adoption.findOne({
    _id: req.params.adoptionId,
    status: 'active',
  });
  if (!adoption) {
    res.status(404);
    throw new Error('Active adoption not found');
  }
  if (!adoption.adopter.equals(req.user._id) && req.user.role !== 'officer') {
    res.status(403);
    throw new Error('You may only end your own adoption');
  }
  const endedAdoption = await Adoption.findOneAndUpdate(
    { _id: adoption._id, status: 'active' },
    { status: 'ended', endedAt: new Date() },
    { returnDocument: 'after', runValidators: true }
  );
  if (!endedAdoption) {
    res.status(409);
    throw new Error('Adoption has already ended');
  }
  res.json(endedAdoption);
});
