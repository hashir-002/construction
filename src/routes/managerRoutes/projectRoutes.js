import { Router } from 'express';
import {
  getProjectDetails,
  getProjects,
} from '../../controllers/managerControllers/managerProjectController.js';
import { requireAuth, requiredManager } from '../../middleware/requireAuth.js';

const router = Router();

router.get('/manager/get-project', requireAuth, requiredManager, getProjects);
router.get(
  '/manager/get-project-details/:id',
  requireAuth,
  requiredManager,
  getProjectDetails
);

export default router;
