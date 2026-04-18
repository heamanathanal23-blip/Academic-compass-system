import Department from '../models/Department.js';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';
import {
  buildDepartmentStats,
  getAllDepartmentsWithStats,
  syncDepartmentStatsByName,
} from '../services/departmentSyncService.js';
import { createMockDepartment, getMockDepartments, isPureMockMode } from '../utils/mockData.js';

export const getDepartments = async (req, res, next) => {
  try {
    if (isPureMockMode()) {
      return res.json({ departments: getMockDepartments() });
    }

    const departments = await getAllDepartmentsWithStats();

    res.json({ departments });
  } catch (error) {
    next(error);
  }
};

export const getDepartmentById = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id)
      .populate('headId', 'name email')
      .populate('faculty', 'name email')
      .populate('students', 'name studentId gpa attendance riskLevel');

    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    res.json({ department });
  } catch (error) {
    next(error);
  }
};

export const createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, headId } = req.body;

    if (isPureMockMode()) {
      const department = createMockDepartment({
        name,
        code: code.toUpperCase(),
        description,
        headId: headId || null,
      });
      return res.status(201).json({
        message: 'Department created successfully',
        department,
      });
    }

    // Validation
    if (!name || !code) {
      return res.status(400).json({ message: 'Please provide department name and code' });
    }

    const existingDept = await Department.findOne({ $or: [{ name }, { code }] });
    if (existingDept) {
      return res.status(400).json({ message: 'Department already exists' });
    }

    // Verify headId exists if provided
    if (headId) {
      const user = await User.findById(headId);
      if (!user) {
        return res.status(400).json({ message: 'Department head not found' });
      }
    }

    const department = await Department.create({
      name,
      code: code.toUpperCase(),
      description,
      headId: headId || null
    });

    res.status(201).json({
      message: 'Department created successfully',
      department
    });
  } catch (error) {
    next(error);
  }
};

export const updateDepartment = async (req, res, next) => {
  try {
    const { name, code, description, headId } = req.body;

    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    // Check for duplicate name or code
    if (name && name !== department.name) {
      const existing = await Department.findOne({ name });
      if (existing) {
        return res.status(400).json({ message: 'Department name already exists' });
      }
    }

    if (code && code !== department.code) {
      const existing = await Department.findOne({ code: code.toUpperCase() });
      if (existing) {
        return res.status(400).json({ message: 'Department code already exists' });
      }
    }

    // Verify headId if provided
    if (headId && headId !== String(department.headId)) {
      const user = await User.findById(headId);
      if (!user) {
        return res.status(400).json({ message: 'Department head not found' });
      }
    }

    // Update fields
    if (name) department.name = name;
    if (code) department.code = code.toUpperCase();
    if (description !== undefined) department.description = description;
    if (headId) department.headId = headId;

    await department.save();

    res.json({
      message: 'Department updated successfully',
      department
    });
  } catch (error) {
    next(error);
  }
};

export const deleteDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    // Check if department has students or faculty
    if (department.faculty.length > 0 || department.students.length > 0) {
      return res.status(400).json({ message: 'Cannot delete department with existing faculty or students' });
    }

    await Department.findByIdAndDelete(req.params.id);

    res.json({ message: 'Department deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const getDepartmentStats = async (req, res, next) => {
  try {
    const { deptId } = req.params;

    const department = await Department.findById(deptId);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    const [stats, students, faculty] = await Promise.all([
      buildDepartmentStats(department.name),
      Student.find({ department: department.name }),
      Faculty.find({ department: department.name }),
    ]);

    await syncDepartmentStatsByName(department.name);

    res.json({
      department: {
        _id: department._id,
        name: department.name,
        code: department.code,
        totalStudents: stats.totalStudents,
        totalFaculty: stats.totalFaculty,
        averageGPA: stats.averageGPA,
        averageAttendance: stats.averageAttendance,
        riskStudentCount: stats.riskStudentCount,
        students: students.map(s => ({
          _id: s._id,
          studentId: s.studentId,
          name: s.name,
          gpa: s.gpa,
          attendance: s.attendance,
          riskLevel: s.riskLevel
        })),
        faculty: faculty.map(f => ({
          _id: f._id,
          name: f.name,
          email: f.email,
          department: f.department
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

export const assignFacultyToDepartment = async (req, res, next) => {
  try {
    const { deptId } = req.params;
    const { facultyId } = req.body;

    const department = await Department.findById(deptId);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    const faculty = await Faculty.findById(facultyId);
    if (!faculty) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    if (!department.faculty.includes(facultyId)) {
      department.faculty.push(facultyId);
      faculty.department = department.name;
      await department.save();
      await faculty.save();
    }

    await syncDepartmentStatsByName(department.name);

    res.json({
      message: 'Faculty assigned to department successfully',
      department
    });
  } catch (error) {
    next(error);
  }
};

export const removeFacultyFromDepartment = async (req, res, next) => {
  try {
    const { deptId, facultyId } = req.params;

    const department = await Department.findById(deptId);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    department.faculty = department.faculty.filter(f => String(f) !== facultyId);
    await department.save();
    await syncDepartmentStatsByName(department.name);

    res.json({
      message: 'Faculty removed from department successfully',
      department
    });
  } catch (error) {
    next(error);
  }
};
