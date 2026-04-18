import Department from '../models/Department.js';
import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';

const round = (value, digits = 2) => {
  if (!Number.isFinite(value)) return 0;
  return Number(value.toFixed(digits));
};

export const buildDepartmentStats = async (departmentName) => {
  const [students, faculty] = await Promise.all([
    Student.find({ department: departmentName }),
    Faculty.find({ department: departmentName }),
  ]);

  const totalStudents = students.length;
  const averageGPA =
    totalStudents > 0
      ? round(students.reduce((sum, student) => sum + (student.gpa || 0), 0) / totalStudents)
      : 0;
  const averageAttendance =
    totalStudents > 0
      ? round(students.reduce((sum, student) => sum + (student.attendance || 0), 0) / totalStudents)
      : 0;
  const riskStudentCount = students.filter(
    (student) => student.riskLevel === 'high' || student.riskLevel === 'medium'
  ).length;

  return {
    totalStudents,
    totalFaculty: faculty.length,
    averageGPA,
    averageAttendance,
    riskStudentCount,
    studentIds: students.map((student) => student._id),
    facultyIds: faculty.map((member) => member._id),
  };
};

export const syncDepartmentStatsByName = async (departmentName) => {
  if (!departmentName) return null;

  const department = await Department.findOne({ name: departmentName });
  if (!department) return null;

  const stats = await buildDepartmentStats(departmentName);

  department.students = stats.studentIds;
  department.faculty = stats.facultyIds;
  department.totalStudents = stats.totalStudents;
  department.averageGPA = stats.averageGPA;
  department.averageAttendance = stats.averageAttendance;
  department.riskStudentCount = stats.riskStudentCount;
  department.updatedAt = new Date();

  await department.save();

  return {
    ...department.toObject(),
    totalFaculty: stats.totalFaculty,
  };
};

export const syncDepartmentStatsForNames = async (departmentNames = []) => {
  const uniqueNames = [...new Set(departmentNames.filter(Boolean))];
  return Promise.all(uniqueNames.map((name) => syncDepartmentStatsByName(name)));
};

export const getAllDepartmentsWithStats = async () => {
  const departments = await Department.find()
    .populate('headId', 'name email')
    .sort({ name: 1 });

  return Promise.all(
    departments.map(async (department) => {
      const stats = await buildDepartmentStats(department.name);

      return {
        ...department.toObject(),
        faculty: stats.facultyIds,
        students: stats.studentIds,
        totalStudents: stats.totalStudents,
        totalFaculty: stats.totalFaculty,
        averageGPA: stats.averageGPA,
        averageAttendance: stats.averageAttendance,
        riskStudentCount: stats.riskStudentCount,
      };
    })
  );
};
