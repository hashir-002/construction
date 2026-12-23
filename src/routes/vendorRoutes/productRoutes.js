import { Router } from 'express';
import {
  addProduct,
  deleteProduct,
  getProductDetails,
  getProducts,
  updateProduct,
} from '../../controllers/vendorController/productController.js';
import { requireAuth, requiredVendor } from '../../middleware/requireAuth.js';

const router = Router();

router.post('/vendor/add-product', requireAuth, requiredVendor, addProduct);
router.get('/vendor/get-products', requireAuth, requiredVendor, getProducts);
router.get('/vendor/get-product-details/:id', requireAuth, requiredVendor, getProductDetails);
router.patch('/vendor/update-product/:id', requireAuth, requiredVendor, updateProduct);
router.delete('/vendor/delete-product/:id', requireAuth, requiredVendor, deleteProduct);

export default router;
