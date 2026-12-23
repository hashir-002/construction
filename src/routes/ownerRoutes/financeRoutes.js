import { Router } from 'express';
import {
  addClientPayment,
  addParty,
  addPayment,
  deleteParty,
  deletePayment,
  getFinancialTransactions,
  updateParty,
  updatePayment,
} from '../../controllers/ownerControllers/financeController.js';
import { requireAuth, requiredOwner } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/owner/add-client-payment/:id', requireAuth, requiredOwner, addClientPayment);
router.get('/owner/get-financial-transactions/:id', requireAuth, requiredOwner, getFinancialTransactions);
router.post('/owner/add-payment/:id', requireAuth, requiredOwner, addPayment);
router.post('/owner/add-party/:id', requireAuth, requiredOwner, addParty);
router.patch('/owner/update-party/:id', requireAuth, requiredOwner, updateParty);
router.patch('/owner/update-payment/:id', requireAuth, requiredOwner, updatePayment);
router.delete('/owner/delete-party/:id', requireAuth, requiredOwner, deleteParty);
router.delete('/owner/delete-payment/:id', requireAuth, requiredOwner, deletePayment);

export default router;
