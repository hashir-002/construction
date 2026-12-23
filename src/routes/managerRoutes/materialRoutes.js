import { Router } from 'express';
import {
  addMaterialConsumption,
  addStockRequest,
  getMaterials,
  getPurchaseTransactions,
} from '../../controllers/managerControllers/managerMaterialController.js';
import { requireAuth, requiredManager } from '../../middleware/requireAuth.js';

const router = Router();

router.get('/manager/get-materials/:id', requireAuth, requiredManager, getMaterials);
router.post(
  '/manager/add-material-consumption/:id',
  requireAuth,
  requiredManager,
  addMaterialConsumption
);
router.get(
  '/manager/get-purchase-transactions/:id/material/:materialId',
  requireAuth,
  requiredManager,
  getPurchaseTransactions
);
router.post(
  '/manager/add-stock-request/:id',
  requireAuth,
  requiredManager,
  addStockRequest
);

export default router;
