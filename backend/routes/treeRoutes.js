import express from 'express';
import {
  registerTree,
  getTrees,
  getTreeStats,
  getTreeById,
  submitConditionReport,
  getMyConditionReports,
  getConditionReports,
  reviewConditionReport,
} from '../controllers/treeController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, requireRole('volunteer', 'officer'), registerTree)
  .get(getTrees);

router.get('/reports/mine', protect, getMyConditionReports);
router.get('/reports', protect, requireRole('officer'), getConditionReports);
router.patch('/reports/:reportId/review', protect, requireRole('officer'), reviewConditionReport);
router.get('/stats', protect, requireRole('officer'), getTreeStats);

router.route('/:qrCodeId')
  .get(getTreeById);

router.post('/:qrCodeId/reports', protect, submitConditionReport);

export default router;
