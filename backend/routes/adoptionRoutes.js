import express from 'express';
import {
  adoptTree,
  endAdoption,
  getAvailableTrees,
  getMyAdoptions,
} from '../controllers/adoptionController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/available', getAvailableTrees);
router.get('/mine', getMyAdoptions);
router.post('/:qrCodeId', adoptTree);
router.delete('/:adoptionId', endAdoption);

export default router;
