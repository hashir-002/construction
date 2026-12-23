import { Router } from 'express';
import {
  getCompany,
  joinCompany,
} from '../../controllers/managerControllers/managerCompanyController.js';
import { requireAuth, requiredManager } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/manager/join-company', requireAuth, requiredManager, joinCompany);
router.get('/manager/get-company', requireAuth, requiredManager, getCompany);

export default router;
