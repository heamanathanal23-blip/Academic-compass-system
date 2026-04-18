import express from 'express';
import {
  getFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  deleteFaculty
} from '../controllers/facultyController.js';
import { auth, requireAdmin, requireAdminOrFaculty } from '../middleware/auth.js';

const router = express.Router();

router.get('/', auth, requireAdminOrFaculty, getFaculty);
router.get('/:id', auth, requireAdminOrFaculty, getFacultyById);
router.post('/', auth, requireAdminOrFaculty, createFaculty);
router.put('/:id', auth, requireAdminOrFaculty, updateFaculty);
router.delete('/:id', auth, requireAdmin, deleteFaculty);

export default router;
