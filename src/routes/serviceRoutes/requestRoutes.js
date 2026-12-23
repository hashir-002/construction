import { Router } from 'express';
import {
  acceptServiceRequest,
  bidPrice,
  getRequests,
} from '../../controllers/serviceController/requestController.js';
import {
  requireAuth,
  requiredServiceProvider,
} from '../../middleware/requireAuth.js';

const router = Router();

router.get('/service/get-requests', requireAuth, requiredServiceProvider, getRequests);
router.patch('/service/bidPrice/:id', requireAuth, requiredServiceProvider, bidPrice);
router.patch(
  '/service/accept-service-request/:id',
  requireAuth,
  requiredServiceProvider,
  acceptServiceRequest
);

export default router;
