import express from 'express';
import { register, login, getCurrentUser, checkEmailExists } from '../controllers/authController.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/check-email', checkEmailExists);
router.get('/me', auth, getCurrentUser);

export default router;
