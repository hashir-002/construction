import { Router } from 'express';
import {
  addWorker,
  clearDue,
  deleteWorker,
  getAllWorkers,
  getWorkerDetails,
  markAttendance,
  updateWorker,
} from '../../controllers/managerControllers/managerWorkerController.js';
import { requireAuth, requiredManager } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/manager/add-worker', requireAuth, requiredManager, addWorker);
router.get('/manager/get-all-workers/:id', requireAuth, requiredManager, getAllWorkers);
router.get('/manager/get-worker-details/:id', requireAuth, requiredManager, getWorkerDetails);
router.patch('/manager/update-worker/:id', requireAuth, requiredManager, updateWorker);
router.delete('/manager/delete-worker/:id', requireAuth, requiredManager, deleteWorker);
router.post('/manager/mark-attendance/:id', requireAuth, requiredManager, markAttendance);
router.patch('/manager/clear-due/:id', requireAuth, requiredManager, clearDue);

export default router;
