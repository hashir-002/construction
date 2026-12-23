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
} from '../../controllers/accountantControllers/accountantFinanceController.js';
import { requireAuth, requiredAccountant } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/accountant/add-client-payment/:id', requireAuth, requiredAccountant, addClientPayment);
router.get(
  '/accountant/get-financial-transactions/:id',
  requireAuth,
  requiredAccountant,
  getFinancialTransactions
);
router.post('/accountant/add-payment/:id', requireAuth, requiredAccountant, addPayment);
router.post('/accountant/add-party/:id', requireAuth, requiredAccountant, addParty);
router.patch('/accountant/update-party/:id', requireAuth, requiredAccountant, updateParty);
router.patch('/accountant/update-payment/:id', requireAuth, requiredAccountant, updatePayment);
router.delete('/accountant/delete-party/:id', requireAuth, requiredAccountant, deleteParty);
router.delete('/accountant/delete-payment/:id', requireAuth, requiredAccountant, deletePayment);

export default router;
