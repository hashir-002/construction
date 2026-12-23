import { Router } from 'express';
import {
  addProject,
  deleteProject,
  getProjectDetails,
  getProjects,
  updateProject,
} from '../../controllers/ownerControllers/projectController.js';
import { requireAuth, requiredOwner } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/owner/add-project', requireAuth, requiredOwner, addProject);
router.get('/owner/get-projects', requireAuth, requiredOwner, getProjects);
router.get('/owner/get-project-details/:id', requireAuth, requiredOwner, getProjectDetails);
router.patch('/owner/update-project/:id', requireAuth, requiredOwner, updateProject);
router.delete('/owner/delete-project/:id', requireAuth, requiredOwner, deleteProject);

export default router;
