import { Router } from 'express';
import {
  deleteUser,
  getUsers,
  updateUser,
} from '../../controllers/adminControllers/userController.js';
import { requireAuth, requiredAdmin } from '../../middleware/requireAuth.js';

const router = Router();

router.get('/admin/get-users', requireAuth, requiredAdmin, getUsers);
router.patch('/admin/update-user/:id', requireAuth, requiredAdmin, updateUser);
router.delete('/admin/delete-user/:id', requireAuth, requiredAdmin, deleteUser);

export default router;
