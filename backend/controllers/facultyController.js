import Faculty from '../models/Faculty.js';
import User from '../models/User.js';
import Student from '../models/Student.js';
import { validateEmail } from '../utils/helpers.js';
import { syncDepartmentStatsForNames } from '../services/departmentSyncService.js';
import { createMockFaculty, createMockUser, getMockFaculty, getMockFacultyById, isPureMockMode } from '../utils/mockData.js';

export const getFaculty = async (req, res, next) => {
  try {
    const { department, search } = req.query;

    if (isPureMockMode()) {
      const filters = { department, search };
      if (req.user.role === 'faculty') filters.userId = req.user.userId;
      const faculty = getMockFaculty(filters).map((member) => ({
        ...member,
        studentCount: member.studentsAdvised?.length || 0,
      }));
      return res.json({ faculty });
    }

    const query = {};

    if (department) {
      query.department = department;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { facultyId: { $regex: search, $options: 'i' } }
      ];
    }

    if (req.user.role === 'faculty') {
      query.userId = req.user.userId;
    }

    const faculty = await Faculty.find(query).sort({ name: 1 });

    const facultyWithCounts = faculty.map((f) => ({
      ...f.toObject(),
      studentCount: f.studentsAdvised?.length || 0
    }));

    res.json({ faculty: facultyWithCounts });
  } catch (error) {
    next(error);
  }
};

export const getFacultyById = async (req, res, next) => {
  try {
    if (isPureMockMode()) {
      const faculty = getMockFacultyById(req.params.id);
      if (!faculty) {
        return res.status(404).json({ message: 'Faculty member not found' });
      }
      return res.json({
        faculty: {
          ...faculty,
          studentCount: faculty.studentsAdvised?.length || 0,
        },
      });
    }

    const faculty = await Faculty.findById(req.params.id);

    if (!faculty) {
      return res.status(404).json({ message: 'Faculty member not found' });
    }

    if (req.user.role === 'faculty' && String(faculty.userId) !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({
      faculty: {
        ...faculty.toObject(),
        studentCount: faculty.studentsAdvised?.length || 0
      }
    });
  } catch (error) {
    next(error);
  }
};

export const createFaculty = async (req, res, next) => {
  try {
    const { name, email, department, courses, password } = req.body;

    if (isPureMockMode()) {
      const user = createMockUser({
        name,
        email,
        password: password || 'password123',
        role: 'faculty',
        department,
        status: 'pending',
        isApproved: false,
      });

      const faculty = createMockFaculty({
        userId: user._id,
        name,
        email,
        department,
        courses: Array.isArray(courses) ? courses : [],
      });

      return res.status(201).json({
        message: 'Faculty created successfully',
        faculty: {
          ...faculty,
          studentCount: 0,
        },
      });
    }

    if (!name || !email || !department) {
      return res.status(400).json({ message: 'Please provide name, email, and department' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Please provide a valid email' });
    }

    if (password && password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already in use' });
    }

    const user = await User.create({
      name,
      email,
      password: password || 'password123',
      role: 'faculty',
      department
    });

    const faculty = await Faculty.create({
      facultyId: `FAC${Date.now()}${Math.floor(Math.random() * 1000)}`,
      userId: user._id,
      name,
      email,
      department,
      courses: Array.isArray(courses) ? courses : []
    });

    await syncDepartmentStatsForNames([department]);

    res.status(201).json({
      message: 'Faculty created successfully',
      faculty: {
        ...faculty.toObject(),
        studentCount: 0
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateFaculty = async (req, res, next) => {
  try {
    const { name, email, department, courses } = req.body;

    const faculty = await Faculty.findById(req.params.id);
    if (!faculty) {
      return res.status(404).json({ message: 'Faculty member not found' });
    }

    if (email && !validateEmail(email)) {
      return res.status(400).json({ message: 'Please provide a valid email' });
    }

    if (email && email !== faculty.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser && existingUser._id.toString() !== faculty.userId.toString()) {
        return res.status(400).json({ message: 'Email already in use' });
      }
    }

    const user = await User.findById(faculty.userId);
    const previousDepartment = faculty.department;

    if (name) {
      faculty.name = name;
      if (user) user.name = name;
    }

    if (email) {
      faculty.email = email;
      if (user) user.email = email;
    }

    if (department) {
      faculty.department = department;
      if (user) user.department = department;
    }

    if (courses) {
      faculty.courses = Array.isArray(courses) ? courses : [];
    }

    faculty.updatedAt = new Date();

    await faculty.save();
    if (user) await user.save();
    await syncDepartmentStatsForNames([previousDepartment, faculty.department]);

    res.json({
      message: 'Faculty updated successfully',
      faculty: {
        ...faculty.toObject(),
        studentCount: faculty.studentsAdvised?.length || 0
      }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteFaculty = async (req, res, next) => {
  try {
    const faculty = await Faculty.findById(req.params.id);

    if (!faculty) {
      return res.status(404).json({ message: 'Faculty member not found' });
    }

    await Student.updateMany({ advisorId: faculty.userId }, { $unset: { advisorId: '' } });
    await User.findByIdAndDelete(faculty.userId);
    await Faculty.findByIdAndDelete(req.params.id);
    await syncDepartmentStatsForNames([faculty.department]);

    res.json({ message: 'Faculty deleted successfully' });
  } catch (error) {
    next(error);
  }
};
