import { Router } from 'express';
import {
  addCompany,
  getCompany,
  updateCompany,
} from '../../controllers/ownerControllers/companyController.js';
import { requireAuth, requiredOwner } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/owner/add-company', requireAuth, requiredOwner, addCompany);
router.get('/owner/get-company', requireAuth, requiredOwner, getCompany);
router.patch('/owner/update-company', requireAuth, requiredOwner, updateCompany);

export default router;
