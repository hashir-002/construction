import { Router } from 'express';
import {
  getCompany,
  joinCompany,
} from '../../controllers/accountantControllers/accountantCompanyController.js';
import { requireAuth, requiredAccountant } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/accountant/join-company', requireAuth, requiredAccountant, joinCompany);
router.get('/accountant/get-company', requireAuth, requiredAccountant, getCompany);

export default router;
