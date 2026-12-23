import { Router } from 'express';
import {
  acceptOrderRequest,
  acceptVisitRequest,
  bidPrice,
  createReceipt,
  getDeliveries,
  getOrderRequests,
  startDelivery,
  startRequestedDelivery,
} from '../../controllers/vendorController/orderController.js';
import { requireAuth, requiredVendor } from '../../middleware/requireAuth.js';

const router = Router();

router.get('/vendor/get-order-requests', requireAuth, requiredVendor, getOrderRequests);
router.patch('/vendor/accept-visit-request/:id', requireAuth, requiredVendor, acceptVisitRequest);
router.patch('/vendor/accept-order-request/:id', requireAuth, requiredVendor, acceptOrderRequest);
router.patch('/vendor/bid-price/:id', requireAuth, requiredVendor, bidPrice);
router.post('/vendor/start-delivery', requireAuth, requiredVendor, startDelivery);
router.get('/vendor/get-deliveries', requireAuth, requiredVendor, getDeliveries);
router.patch(
  '/vendor/start-requested-delivery/:id',
  requireAuth,
  requiredVendor,
  startRequestedDelivery
);
router.post('/vendor/create-receipt', requireAuth, requiredVendor, createReceipt);

export default router;
