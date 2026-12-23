import { Router } from 'express';
import {
  createShop,
  deleteShop,
  getShopDetails,
  updateShop,
} from '../../controllers/vendorController/shopController.js';
import { requireAuth, requiredVendor } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/vendor/create-shop', requireAuth, requiredVendor, createShop);
router.get('/vendor/get-shop-details', requireAuth, requiredVendor, getShopDetails);
router.patch('/vendor/update-shop', requireAuth, requiredVendor, updateShop);
router.delete('/vendor/delete-shop', requireAuth, requiredVendor, deleteShop);

export default router;
