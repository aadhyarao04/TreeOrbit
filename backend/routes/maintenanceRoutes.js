import express from 'express';
import {
  assignMaintenanceTask,
  completeMaintenanceTask,
  createMaintenanceTask,
  getMaintenanceTasks,
  getMaintenanceVolunteers,
  reviewMaintenanceTask,
  startMaintenanceTask,
} from '../controllers/maintenanceController.js';
import { protect, requireRole } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/volunteers', requireRole('officer'), getMaintenanceVolunteers);
router.post('/', requireRole('officer'), createMaintenanceTask);
router.get('/', requireRole('volunteer', 'officer'), getMaintenanceTasks);
router.patch('/:taskId/assign', requireRole('officer'), assignMaintenanceTask);
router.patch('/:taskId/start', requireRole('volunteer'), startMaintenanceTask);
router.patch('/:taskId/complete', requireRole('volunteer'), completeMaintenanceTask);
router.patch('/:taskId/review', requireRole('officer'), reviewMaintenanceTask);

export default router;
