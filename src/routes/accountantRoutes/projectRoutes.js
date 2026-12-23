import { Router } from 'express';
import {
  getProjectDetails,
  getProjects,
} from '../../controllers/accountantControllers/accountantProjectController.js';
import { requireAuth, requiredAccountant } from '../../middleware/requireAuth.js';

const router = Router();

router.get('/accountant/get-projects', requireAuth, requiredAccountant, getProjects);
router.get(
  '/accountant/get-project-details/:id',
  requireAuth,
  requiredAccountant,
  getProjectDetails
);

export default router;
