import { Router } from 'express';
import {
  addService,
  deleteService,
  getService,
  updateService,
} from '../../controllers/serviceController/shopController.js';
import {
  requireAuth,
  requiredServiceProvider,
} from '../../middleware/requireAuth.js';

const router = Router();

router.post('/service/add-service', requireAuth, requiredServiceProvider, addService);
router.get('/service/get-service', requireAuth, requiredServiceProvider, getService);
router.patch('/service/update-service', requireAuth, requiredServiceProvider, updateService);
router.delete('/service/delete-service', requireAuth, requiredServiceProvider, deleteService);

export default router;
