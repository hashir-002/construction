import { Router } from 'express';
import {
  addProgressPhoto,
  addProgressUpdate,
  deleteProgressPhoto,
  getProgresses,
  updateProgress,
} from '../../controllers/managerControllers/managerProgressController.js';
import { requireAuth, requiredManager } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/manager/add-progress-update/:id', requireAuth, requiredManager, addProgressUpdate);
router.get('/manager/get-progresses/:id', requireAuth, requiredManager, getProgresses);
router.patch('/manager/update-progress/:id', requireAuth, requiredManager, updateProgress);
router.post('/manager/add-progress-photo/:id', requireAuth, requiredManager, addProgressPhoto);
router.delete(
  '/manager/delete-progress-photo/:id',
  requireAuth,
  requiredManager,
  deleteProgressPhoto
);

export default router;
