import Department from '../models/Department.js';
import User from '../models/User.js';
import Faculty from '../models/Faculty.js';
import Student from '../models/Student.js';
import { calculateRiskLevel } from '../utils/helpers.js';
import { syncDepartmentStatsForNames } from './departmentSyncService.js';

const departments = [
  { name: 'Computer Science', code: 'CS', description: 'Computer Science Department' },
  { name: 'Electrical Engineering', code: 'EE', description: 'Electrical Engineering Department' },
  { name: 'Mechanical Engineering', code: 'ME', description: 'Mechanical Engineering Department' },
  { name: 'Business Administration', code: 'BA', description: 'Business Administration Department' },
  { name: 'Civil Engineering', code: 'CE', description: 'Civil Engineering Department' },
];

const ensureDepartment = async (department) => {
  const existing = await Department.findOne({ code: department.code });
  if (existing) return existing;
  return Department.create(department);
};

const ensureUser = async (payload) => {
  const existing = await User.findOne({ email: payload.email });
  if (existing) return existing;
  return User.create(payload);
};

export const bootstrapDevelopmentData = async () => {
  await Promise.all(departments.map(ensureDepartment));

  const admin = await ensureUser({
    name: 'Admin User',
    email: 'admin@university.edu',
    password: 'password123',
    role: 'admin',
    department: 'Computer Science',
    status: 'approved',
    isApproved: true,
    approvedAt: new Date(),
  });

  const facultyUser = await ensureUser({
    name: 'Dr. Sarah Williams',
    email: 'faculty@university.edu',
    password: 'password123',
    role: 'faculty',
    department: 'Computer Science',
    status: 'approved',
    isApproved: true,
    approvedAt: new Date(),
  });

  const studentUser = await ensureUser({
    name: 'Student User',
    email: 'student@university.edu',
    password: 'password123',
    role: 'student',
    department: 'Computer Science',
    status: 'approved',
    isApproved: true,
    approvedAt: new Date(),
  });

  const faculty = await Faculty.findOneAndUpdate(
    { userId: facultyUser._id },
    {
      $setOnInsert: {
        facultyId: 'FAC001',
        userId: facultyUser._id,
        name: facultyUser.name,
        email: facultyUser.email,
        department: facultyUser.department,
        courses: ['CS101', 'CS201'],
      },
    },
    { new: true, upsert: true }
  );

  await Student.findOneAndUpdate(
    { userId: studentUser._id },
    {
      $setOnInsert: {
        studentId: 'STU001',
        userId: studentUser._id,
        name: studentUser.name,
        email: studentUser.email,
        department: studentUser.department,
        semester: 3,
        gpa: 3.5,
        attendance: 85,
        riskLevel: calculateRiskLevel(3.5, 85),
        enrollmentYear: new Date().getFullYear() - 1,
        advisorId: facultyUser._id,
      },
    },
    { new: true, upsert: true }
  );

  const advisedStudents = await Student.find({ advisorId: facultyUser._id }).select('_id');
  await Faculty.findByIdAndUpdate(faculty._id, {
    studentsAdvised: advisedStudents.map((student) => student._id),
  });

  await syncDepartmentStatsForNames(['Computer Science']);

  return {
    adminEmail: admin.email,
    facultyEmail: facultyUser.email,
    studentEmail: studentUser.email,
    password: 'password123',
  };
};
