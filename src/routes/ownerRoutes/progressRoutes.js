import { Router } from 'express';
import {
  addProgressPhoto,
  addProgressUpdate,
  deleteProgressPhoto,
  getProgresses,
  updateProgress,
} from '../../controllers/ownerControllers/progressController.js';
import { requireAuth, requiredOwner } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/owner/add-progress-update/:id', requireAuth, requiredOwner, addProgressUpdate);
router.get('/owner/get-progresses/:id', requireAuth, requiredOwner, getProgresses);
router.patch('/owner/update-progress/:id', requireAuth, requiredOwner, updateProgress);
router.post('/owner/add-progress-photo/:id', requireAuth, requiredOwner, addProgressPhoto);
router.delete('/owner/delete-progress-photo/:id', requireAuth, requiredOwner, deleteProgressPhoto);

export default router;
