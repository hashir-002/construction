import { Router } from 'express';
import {
  registerUser,
  login,
  logout,
  getProfile,
  updateProfile,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.post(['/register', '/register-admin'], registerUser);
router.post(['/login', '/admin-login'], login);
router.post('/logout', logout);
router.get('/profile', requireAuth, getProfile);
router.patch('/profile', requireAuth, updateProfile);

export default router;
