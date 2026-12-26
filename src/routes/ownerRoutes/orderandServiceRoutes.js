import { Router } from 'express';
import {
  bidPrice,
  bookService,
  cancelBooking,
  cancelOrder,
  getAllRequests,
  getDeliveries,
  getMyOrders,
  getProductDetails,
  getProducts,
  getProjectServices,
  orderProduct,
  sendVisitRequest,
} from '../../controllers/ownerControllers/orderandServiceController.js';
import { requireAuth, requiredOwner } from '../../middleware/requireAuth.js';

const router = Router();

router.get('/owner/get-products', requireAuth, requiredOwner, getProducts);
router.get('/owner/get-product-details/:id', requireAuth, requiredOwner, getProductDetails);
router.post('/owner/order-product/:id', requireAuth, requiredOwner, orderProduct);
router.get('/owner/get-my-orders', requireAuth, requiredOwner, getMyOrders);
router.patch('/owner/bid-price/:id', requireAuth, requiredOwner, bidPrice);
router.get('/owner/get-deliveries/:id', requireAuth, requiredOwner, getDeliveries);
router.delete('/owner/cancel-order/:id', requireAuth, requiredOwner, cancelOrder);
router.delete('/owner/cancel-booking/:id', requireAuth, requiredOwner, cancelBooking);
router.post('/owner/send-visit-request', requireAuth, requiredOwner, sendVisitRequest);
router.get('/owner/get-all-requests', requireAuth, requiredOwner, getAllRequests);
router.get('/owner/get-project-services/:id', requireAuth, requiredOwner, getProjectServices);
router.post('/owner/book-service', requireAuth, requiredOwner, bookService);

export default router;
