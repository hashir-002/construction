import { Router } from 'express';
import {
  registerUser,
  login,
  logout,
} from '../controllers/authController.js';

const router = Router();

router.post(['/register', '/register-admin'], registerUser);
router.post(['/login', '/admin-login'], login);
router.post('/logout', logout);

export default router;
