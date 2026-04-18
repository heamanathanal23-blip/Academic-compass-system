import express from 'express';
import {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentStats,
  assignFacultyToDepartment,
  removeFacultyFromDepartment
} from '../controllers/departmentController.js';
import { auth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get all departments
router.get('/', auth, getDepartments);

// Get department by ID
router.get('/:id', auth, getDepartmentById);

// Get department stats
router.get('/:deptId/stats', auth, getDepartmentStats);

// Create department (Admin only)
router.post('/', auth, requireAdmin, createDepartment);

// Update department (Admin only)
router.put('/:id', auth, requireAdmin, updateDepartment);

// Delete department (Admin only)
router.delete('/:id', auth, requireAdmin, deleteDepartment);

// Assign faculty to department (Admin only)
router.post('/:deptId/assign-faculty', auth, requireAdmin, assignFacultyToDepartment);

// Remove faculty from department (Admin only)
router.delete('/:deptId/faculty/:facultyId', auth, requireAdmin, removeFacultyFromDepartment);

export default router;
