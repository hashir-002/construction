import { Router } from 'express';
import {
  addMaterial,
  addMaterialConsumption,
  addPurchasedMaterialTransaction,
  acceptStockRequest,
  deleteMaterial,
  getMaterialConsumption,
  getMaterials,
  getPurchaseTransactions,
  getStockRequests,
} from '../../controllers/ownerControllers/materialController.js';
import { requireAuth, requiredOwner } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/owner/add-material', requireAuth, requiredOwner, addMaterial);
router.get('/owner/get-materials/:id', requireAuth, requiredOwner, getMaterials);
router.delete('/owner/delete-material/:id', requireAuth, requiredOwner, deleteMaterial);
router.post(
  '/owner/add-purchased-material-transaction/:id',
  requireAuth,
  requiredOwner,
  addPurchasedMaterialTransaction
);
router.post(
  '/owner/add-material-consumption/:id',
  requireAuth,
  requiredOwner,
  addMaterialConsumption
);
router.get(
  '/owner/get-material-consumption/:id',
  requireAuth,
  requiredOwner,
  getMaterialConsumption
);
router.get(
  '/owner/get-purchase-transactions/:id/material/:materialId',
  requireAuth,
  requiredOwner,
  getPurchaseTransactions
);
router.get('/owner/get-stock-requests', requireAuth, requiredOwner, getStockRequests);
router.patch(
  '/owner/accept-stock-request/:id',
  requireAuth,
  requiredOwner,
  acceptStockRequest
);

export default router;
