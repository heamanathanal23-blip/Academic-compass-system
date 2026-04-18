import Student from '../models/Student.js';
import User from '../models/User.js';
import Faculty from '../models/Faculty.js';
import { calculateRiskLevel } from '../utils/helpers.js';
import { validateEmail } from '../utils/helpers.js';
import { checkAndCreateAlerts } from '../services/alertService.js';
import { createMockStudent, createMockUser, deleteMockStudent, getAllMockStudents, getMockFaculty, getMockStudentById, isPureMockMode, updateMockStudent } from '../utils/mockData.js';
import { syncDepartmentStatsForNames } from '../services/departmentSyncService.js';

export const getStudents = async (req, res, next) => {
  try {
    const { department, riskLevel, search, faculty, assignedOnly } = req.query;

    if (isPureMockMode()) {
      let filters = { department, riskLevel, search };
      if (req.user.role === 'student') filters.userId = req.user.userId;
      if (req.user.role === 'faculty') {
        const facultyRecord = getMockFaculty({ userId: req.user.userId })[0];
        if (!facultyRecord) return res.json({ students: [] });
        filters.department = facultyRecord.department;
        if (faculty || assignedOnly === 'true') filters.advisorId = req.user.userId;
      }
      return res.json({ students: getAllMockStudents(filters) });
    }


    let query = {};

    if (department) {
      query.department = department;
    }

    if (riskLevel) {
      query.riskLevel = riskLevel;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } }
      ];
    }

    if (req.user.role === 'student') {
      query.userId = req.user.userId;
    }

    if (req.user.role === 'faculty') {
      const facultyRecord = await Faculty.findOne({ userId: req.user.userId });
      if (!facultyRecord) {
        return res.json({ students: [] });
      }

      query.department = facultyRecord.department;

      if (faculty || assignedOnly === 'true') {
        query.advisorId = req.user.userId;
      }
    }

    const students = await Student.find(query)
      .populate('advisorId', 'name email')
      .sort({ name: 1 });

    res.json({ students });
  } catch (error) {
    next(error);
  }
};

export const getStudentById = async (req, res, next) => {
  try {
    if (isPureMockMode()) {
      const student = getMockStudentById(req.params.id);
      if (!student) {
        return res.status(404).json({ message: 'Student not found' });
      }
      if (req.user.role === 'student' && String(student.userId) !== req.user.userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      return res.json({ student });
    }

    const student = await Student.findById(req.params.id)
      .populate('advisorId', 'name email');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (req.user.role === 'student' && String(student.userId) !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.user.role === 'faculty') {
      const facultyRecord = await Faculty.findOne({ userId: req.user.userId });
      const sameDepartment = facultyRecord && facultyRecord.department === student.department;
      const assignedStudent = student.advisorId && String(student.advisorId._id || student.advisorId) === req.user.userId;

      if (!sameDepartment && !assignedStudent) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    res.json({ student });
  } catch (error) {
    next(error);
  }
};

export const createStudent = async (req, res, next) => {
  try {
    const { name, email, department, semester, gpa, attendance, enrollmentYear, advisorId, password } = req.body;

    if (isPureMockMode()) {
      const user = createMockUser({
        name,
        email,
        password: password || 'password123',
        role: 'student',
        department,
        status: 'pending',
        isApproved: false,
      });

      const student = createMockStudent({
        userId: user._id,
        name,
        email,
        department,
        semester: semester || 1,
        gpa: Number(gpa || 0),
        attendance: Number(attendance || 0),
        enrollmentYear: enrollmentYear || new Date().getFullYear(),
        advisorId,
        riskLevel: calculateRiskLevel(Number(gpa || 0), Number(attendance || 0)),
      });

      return res.status(201).json({
        message: 'Student created successfully',
        student,
      });
    }

    // Validation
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
      role: 'student',
      department
    });

    const student = await Student.create({
      studentId: `STU${Date.now()}`,
      userId: user._id,
      name,
      email,
      department,
      semester: semester || 1,
      gpa: gpa || 0,
      attendance: attendance || 0,
      enrollmentYear: enrollmentYear || new Date().getFullYear(),
      advisorId,
      riskLevel: calculateRiskLevel(gpa || 0, attendance || 0)
    });

    // Create alerts if needed
    await checkAndCreateAlerts(student);
    await syncDepartmentStatsForNames([department]);

    res.status(201).json({
      message: 'Student created successfully',
      student
    });
  } catch (error) {
    next(error);
  }
};

export const updateStudent = async (req, res, next) => {
  try {
    const { gpa, attendance, semester, department } = req.body;

    if (isPureMockMode()) {
      const student = getMockStudentById(req.params.id);
      if (!student) {
        return res.status(404).json({ message: 'Student not found' });
      }
      const updated = updateMockStudent(req.params.id, {
        ...(gpa !== undefined ? { gpa: Number(gpa) } : {}),
        ...(attendance !== undefined ? { attendance: Number(attendance) } : {}),
        ...(semester ? { semester } : {}),
        ...(department ? { department } : {}),
        riskLevel: calculateRiskLevel(
          gpa !== undefined ? Number(gpa) : student.gpa,
          attendance !== undefined ? Number(attendance) : student.attendance
        ),
      });
      return res.json({ message: 'Student updated successfully', student: updated });
    }
    
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const previousDepartment = student.department;

    // Update fields
    if (gpa !== undefined) {
      if (student.gpaHistory) {
        student.gpaHistory.push({ semester: student.semester, gpa: student.gpa });
      } else {
        student.gpaHistory = [{ semester: student.semester, gpa: student.gpa }];
      }
      student.gpa = gpa;
    }

    if (attendance !== undefined) {
      if (student.attendanceHistory) {
        student.attendanceHistory.push({ semester: student.semester, attendance: student.attendance });
      } else {
        student.attendanceHistory = [{ semester: student.semester, attendance: student.attendance }];
      }
      student.attendance = attendance;
    }

    if (semester) student.semester = semester;
    if (department) student.department = department;

    // Recalculate risk level
    student.riskLevel = calculateRiskLevel(student.gpa, student.attendance);
    student.updatedAt = new Date();

    await student.save();

    // Check and create alerts
    await checkAndCreateAlerts(student);
    await syncDepartmentStatsForNames([previousDepartment, student.department]);

    res.json({
      message: 'Student updated successfully',
      student
    });
  } catch (error) {
    next(error);
  }
};

export const deleteStudent = async (req, res, next) => {
  try {
    if (isPureMockMode()) {
      const student = deleteMockStudent(req.params.id);
      if (!student) {
        return res.status(404).json({ message: 'Student not found' });
      }
      return res.json({ message: 'Student deleted successfully' });
    }

    const student = await Student.findByIdAndDelete(req.params.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    await syncDepartmentStatsForNames([student.department]);

    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const getStudentsByDepartment = async (req, res, next) => {
  try {
    const { department } = req.params;

    const students = await Student.find({ department })
      .populate('advisorId', 'name email')
      .sort({ name: 1 });

    res.json({
      department,
      count: students.length,
      students
    });
  } catch (error) {
    next(error);
  }
};
