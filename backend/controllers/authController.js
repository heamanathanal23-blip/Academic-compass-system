import User from '../models/User.js';
import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';
import { generateToken, validateEmail } from '../utils/helpers.js';
import bcryptjs from 'bcryptjs';
import { createMockFaculty, createMockStudent, createMockUser, getMockUser, getMockUserById, isPureMockMode } from '../utils/mockData.js';

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, department, status } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide name, email and password' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Please provide a valid email' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Use database
    if (isPureMockMode()) {
      const existingUser = getMockUser(email);
      if (existingUser) {
        return res.status(400).json({ message: 'Email already in use' });
      }

      const user = createMockUser({
        name,
        email,
        password,
        role: role || 'student',
        department,
        status: status || (role === 'admin' ? 'approved' : 'pending'),
        isApproved: status === 'approved' || role === 'admin',
      });

      if (user.role === 'student') {
        createMockStudent({
          userId: user._id,
          name,
          email,
          department: department || 'Computer Science',
          semester: 1,
          gpa: 0,
          attendance: 0,
          riskLevel: 'high',
          enrollmentYear: new Date().getFullYear(),
          advisorId: '2',
        });
      }

      if (user.role === 'faculty') {
        createMockFaculty({
          userId: user._id,
          name,
          email,
          department: department || 'Computer Science',
        });
      }

      const token = generateToken(user._id, user.role);
      return res.status(201).json({
        message: 'User registered successfully. Awaiting admin approval.',
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        },
      });
    }

    // Use database
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already in use' });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'student',
      department,
      status: status || (role === 'admin' ? 'approved' : 'pending'),
      isApproved: (status === 'approved' || role === 'admin')
    });

    // If student, create student record
    if (user.role === 'student') {
      await Student.create({
        userId: user._id,
        studentId: `STU${Date.now()}`,
        name,
        email,
        department: department || 'Computer Science',
        semester: 1,
        gpa: 0,
        attendance: 0,
        enrollmentYear: new Date().getFullYear()
      });
    }

    // If faculty, create faculty record
    if (user.role === 'faculty') {
      await Faculty.create({
        userId: user._id,
        facultyId: `FAC${Date.now()}`,
        name,
        email,
        department: department || 'Computer Science'
      });
    }

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      message: 'User registered successfully. Awaiting admin approval.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    if (isPureMockMode()) {
      const user = getMockUser(email);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const token = generateToken(user._id, user.role);
      return res.json({
        message: 'Login successful',
        token,
        isFirstApprovalLogin: false,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department,
          status: user.status,
        },
      });
    }

    // Use database
    // Find user
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if this is first login after approval
    const isFirstApprovalLogin = user.status === 'approved' && 
                                 user.approvedAt && 
                                 (!user.lastLoginAt || user.lastLoginAt < user.approvedAt);

    // Update last login time
    user.lastLoginAt = new Date();
    await user.save();

    const token = generateToken(user._id, user.role);

    res.json({
      message: 'Login successful',
      token,
      isFirstApprovalLogin,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        status: user.status,
        approvedAt: user.approvedAt
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getCurrentUser = async (req, res, next) => {
  try {
    if (isPureMockMode()) {
      const user = getMockUserById(req.user.userId);

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      return res.json({
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department,
          status: user.status,
        },
      });
    }

    let user;

    user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department
      }
    });
  } catch (error) {
    next(error);
  }
};

export const checkEmailExists = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    if (isPureMockMode()) {
      const user = getMockUser(email);
      return res.json({
        exists: !!user,
        user: user
          ? {
              id: user._id,
              name: user.name,
              email: user.email,
              role: user.role,
              status: user.status,
            }
          : null,
      });
    }

    const user = await User.findOne({ email });

    res.json({
      exists: !!user,
      user: user ? {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status
      } : null
    });
  } catch (error) {
    next(error);
  }
};
