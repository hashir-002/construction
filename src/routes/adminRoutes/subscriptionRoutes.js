import { Router } from 'express';
import {
  createCompanySubscription,
  createProviderSubscription,
  createVendorSubscription,
  invalidateSubscription,
} from '../../controllers/adminControllers/subscriptionController.js';
import { requireAuth, requiredAdmin } from '../../middleware/requireAuth.js';

const router = Router();

router.post(
  '/admin/create-company-subscription/:id',
  requireAuth,
  requiredAdmin,
  createCompanySubscription
);
router.post(
  '/admin/create-vendor-subscription/:id',
  requireAuth,
  requiredAdmin,
  createVendorSubscription
);
router.post(
  '/admin/create-provider-subscription/:id',
  requireAuth,
  requiredAdmin,
  createProviderSubscription
);
router.patch(
  '/admin/invalidate-subscription/:id',
  requireAuth,
  requiredAdmin,
  invalidateSubscription
);

export default router;
