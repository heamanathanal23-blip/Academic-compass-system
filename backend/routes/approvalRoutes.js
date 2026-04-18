import express from 'express';
import {
  getPendingRequests,
  approveRequest,
  rejectRequest,
  getApprovedUsers,
} from '../controllers/approvalController.js';
import { auth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get all pending approval requests (Admin only)
router.get('/pending', auth, requireAdmin, getPendingRequests);

// Get approved users (Admin only)
router.get('/approved', auth, requireAdmin, getApprovedUsers);

// Approve a pending request (Admin only)
router.post('/:userId/approve', auth, requireAdmin, approveRequest);

// Reject a pending request (Admin only)
router.post('/:userId/reject', auth, requireAdmin, rejectRequest);

export default router;
