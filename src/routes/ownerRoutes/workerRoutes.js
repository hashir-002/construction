import { Router } from 'express';
import {
  addWorker,
  clearDue,
  deleteWorker,
  getAllWorkers,
  getWorkerDetails,
  markAttendance,
  updateWorker,
} from '../../controllers/ownerControllers/workerController.js';
import { requireAuth, requiredOwner } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/owner/add-worker', requireAuth, requiredOwner, addWorker);
router.get('/owner/get-all-workers/:id', requireAuth, requiredOwner, getAllWorkers);
router.get('/owner/get-worker-details/:id', requireAuth, requiredOwner, getWorkerDetails);
router.patch('/owner/update-worker/:id', requireAuth, requiredOwner, updateWorker);
router.delete('/owner/delete-worker/:id', requireAuth, requiredOwner, deleteWorker);
router.post('/owner/mark-attendance/:id', requireAuth, requiredOwner, markAttendance);
router.patch('/owner/clear-due/:id', requireAuth, requiredOwner, clearDue);

export default router;
