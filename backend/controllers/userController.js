import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import bcrypt from 'bcryptjs';
import { normalizeEmail, validateCredentials, validateRegistration } from '../utils/validation.js';
import ConditionReport from '../models/ConditionReport.js';
import Adoption from '../models/Adoption.js';

/*
--------------------------------------------------
REGISTER USER
--------------------------------------------------
*/

// @desc    Register a new user
// @route   POST /api/users
// @access  Public

export const registerUser = asyncHandler(async (req, res) => {
  const validationError = validateRegistration(req.body);
  if (validationError) {
    res.status(400);
    throw new Error(validationError);
  }

  const {
    name,
    email,
    password,
    street,
    city,
    state,
    pincode,
    latitude,
    longitude
  } = req.body;
  const normalizedEmail = normalizeEmail(email);
  const userExists = await User.findOne({ email: normalizedEmail });

  if (userExists) {
    res.status(409);
    throw new Error('User already exists');
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await User.create({

    name,
    email: normalizedEmail,
    password: hashedPassword,
    role: 'citizen',

    address: {
      street,
      city,
      state,
      pincode
    },

    ...(latitude !== undefined && latitude !== '' && longitude !== undefined && longitude !== ''
      ? { locationCoords: { latitude: Number(latitude), longitude: Number(longitude) } }
      : {})

  });

  if (user) {

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role),
    });

  } else {

    res.status(400);
    throw new Error('Invalid user data');

  }

});


/*
--------------------------------------------------
LOGIN USER
--------------------------------------------------
*/

// @desc    Auth user & get token
// @route   POST /api/users/login
// @access  Public

export const authUser = asyncHandler(async (req, res) => {
  const validationError = validateCredentials(req.body);
  if (validationError) {
    res.status(400);
    throw new Error(validationError);
  }

  const { email, password } = req.body;
  const user = await User.findOne({ email: normalizeEmail(email) });

  if (user && (await bcrypt.compare(password, user.password))) {

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role),
    });

  } else {

    res.status(401);
    throw new Error('Invalid email or password');

  }

});


/*
--------------------------------------------------
GET USER PROFILE
--------------------------------------------------
*/

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private

export const getUserProfile = asyncHandler(async (req, res) => {

  const user = await User.findById(req.user._id);

  if (user) {
    const [reportsSubmitted, verifiedReports, activeAdoptions, recentReports, recentAdoptions] = await Promise.all([
      ConditionReport.countDocuments({ submittedBy: user._id }),
      ConditionReport.countDocuments({ submittedBy: user._id, reviewStatus: 'verified' }),
      Adoption.countDocuments({ adopter: user._id, status: 'active' }),
      ConditionReport.find({ submittedBy: user._id })
        .populate('tree', 'species')
        .select('status reviewStatus createdAt tree')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Adoption.find({ adopter: user._id, status: 'active' })
        .populate('tree', 'species')
        .select('adoptedAt tree')
        .sort({ adoptedAt: -1 })
        .limit(10)
        .lean(),
    ]);
    const recentActivities = [
      ...recentReports.map((report) => ({
        type: 'Report',
        tree: report.tree?.species || 'Tree',
        status: report.status,
        reviewStatus: report.reviewStatus,
        date: report.createdAt,
      })),
      ...recentAdoptions.map((adoption) => ({
        type: 'Adoption',
        tree: adoption.tree?.species || 'Tree',
        date: adoption.adoptedAt,
      })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      address: user.address,
      locationCoords: user.locationCoords,
      stats: { reportsSubmitted, verifiedReports, activeAdoptions },
      recentActivities,
    });

  } else {

    res.status(404);
    throw new Error('User not found');

  }

});
