import Student from '../models/Student.js';
import User from '../models/User.js';
import Intervention from '../models/Intervention.js';
import Faculty from '../models/Faculty.js';
import Department from '../models/Department.js';
import { getMockDepartments, getMockFaculty, getMockStudentById, getMockStudents, isPureMockMode } from '../utils/mockData.js';

export const getAnalyticsKPI = async () => {
  try {
    if (isPureMockMode()) {
      const students = getMockStudents();
      const totalStudents = students.length;
      const avgGpa = totalStudents > 0
        ? +(students.reduce((sum, student) => sum + student.gpa, 0) / totalStudents).toFixed(2)
        : 0;
      const avgAttendance = totalStudents > 0
        ? +(students.reduce((sum, student) => sum + student.attendance, 0) / totalStudents).toFixed(1)
        : 0;
      const atRiskCount = students.filter((student) => student.riskLevel === 'high').length;
      const mediumRiskCount = students.filter((student) => student.riskLevel === 'medium').length;
      return {
        totalStudents,
        avgGpa,
        avgAttendance,
        atRiskCount,
        mediumRiskCount,
        lowRiskCount: totalStudents - atRiskCount - mediumRiskCount,
      };
    }

    const students = await Student.find();
    
    const totalStudents = students.length;
    const avgGpa = students.length > 0
      ? (students.reduce((sum, s) => sum + s.gpa, 0) / students.length).toFixed(2)
      : 0;
    const avgAttendance = students.length > 0
      ? (students.reduce((sum, s) => sum + s.attendance, 0) / students.length).toFixed(1)
      : 0;
    const atRiskCount = students.filter(s => s.riskLevel === 'high').length;
    const mediumRiskCount = students.filter(s => s.riskLevel === 'medium').length;

    return {
      totalStudents,
      avgGpa: parseFloat(avgGpa),
      avgAttendance: parseFloat(avgAttendance),
      atRiskCount,
      mediumRiskCount,
      lowRiskCount: totalStudents - atRiskCount - mediumRiskCount
    };
  } catch (error) {
    throw error;
  }
};

export const getGpaTrend = async () => {
  try {
    if (isPureMockMode()) {
      return [
        { semester: 'Sem 1', avgGpa: 3.1, topPerformer: 3.7 },
        { semester: 'Sem 2', avgGpa: 3.2, topPerformer: 3.8 },
        { semester: 'Sem 3', avgGpa: 3.35, topPerformer: 3.9 },
        { semester: 'Sem 4', avgGpa: 3.5, topPerformer: 4.0 },
      ];
    }

    // Sample data for 8 semesters
    const semesters = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6', 'Sem 7', 'Sem 8'];
    const students = await Student.find();

    const trends = semesters.map((sem, index) => {
      const semNum = index + 1;
      const semesterStudents = students.filter(s => s.semester >= semNum);
      
      if (semesterStudents.length === 0) {
        return { semester: sem, avgGpa: 0, topPerformer: 0 };
      }

      const avgGpa = semesterStudents.reduce((sum, s) => sum + s.gpa, 0) / semesterStudents.length;
      const topGpa = Math.max(...semesterStudents.map(s => s.gpa));

      return {
        semester: sem,
        avgGpa: parseFloat(avgGpa.toFixed(2)),
        topPerformer: topGpa
      };
    });

    return trends;
  } catch (error) {
    throw error;
  }
};

export const getDepartmentPerformance = async () => {
  try {
    if (isPureMockMode()) {
      return getMockDepartments().map((department) => ({
        department: department.name,
        avgGpa: department.averageGPA,
        studentCount: department.totalStudents,
      }));
    }

    const [students, departments] = await Promise.all([
      Student.find(),
      Department.find().sort({ name: 1 }),
    ]);

    const performance = departments.map((dept) => {
      const deptStudents = students.filter((s) => s.department === dept.name);
      const avgGpa = deptStudents.length > 0
        ? (deptStudents.reduce((sum, s) => sum + s.gpa, 0) / deptStudents.length).toFixed(2)
        : 0;
      const studentCount = deptStudents.length;

      return {
        department: dept.name,
        avgGpa: parseFloat(avgGpa),
        studentCount
      };
    });

    return performance;
  } catch (error) {
    throw error;
  }
};

export const getRiskDistribution = async () => {
  try {
    if (isPureMockMode()) {
      const students = getMockStudents();
      return {
        lowRisk: students.filter((student) => student.riskLevel === 'low').length,
        mediumRisk: students.filter((student) => student.riskLevel === 'medium').length,
        highRisk: students.filter((student) => student.riskLevel === 'high').length,
        total: students.length,
      };
    }

    const students = await Student.find();

    const lowRisk = students.filter(s => s.riskLevel === 'low').length;
    const mediumRisk = students.filter(s => s.riskLevel === 'medium').length;
    const highRisk = students.filter(s => s.riskLevel === 'high').length;

    return {
      lowRisk,
      mediumRisk,
      highRisk,
      total: students.length
    };
  } catch (error) {
    throw error;
  }
};

export const getFacultyPerformance = async (departmentFilter = null) => {
  try {
    if (isPureMockMode()) {
      return getMockFaculty({ department: departmentFilter || undefined }).map((faculty) => {
        const advisedStudents = getMockStudents().filter((student) => student.advisorId === faculty.userId);
        const avgGpa = advisedStudents.length
          ? +(advisedStudents.reduce((sum, student) => sum + student.gpa, 0) / advisedStudents.length).toFixed(2)
          : 0;
        const passRate = advisedStudents.length
          ? +((advisedStudents.filter((student) => student.gpa >= 2).length / advisedStudents.length) * 100).toFixed(1)
          : 0;
        return {
          facultyId: faculty._id,
          name: faculty.name,
          department: faculty.department,
          studentCount: advisedStudents.length,
          avgGpa,
          passRate,
          riskCount: advisedStudents.filter((student) => student.riskLevel === 'high').length,
        };
      });
    }

    const query = {};
    if (departmentFilter) query.department = departmentFilter;

    const faculty = await Faculty.find(query);
    
    const performance = await Promise.all(
      faculty.map(async (f) => {
        const advisedStudents = await Student.find({ advisorId: f.userId });
        
        let avgGpa = 0;
        let passRate = 0;
        let riskCount = 0;

        if (advisedStudents.length > 0) {
          avgGpa = (advisedStudents.reduce((sum, s) => sum + s.gpa, 0) / advisedStudents.length).toFixed(2);
          passRate = ((advisedStudents.filter(s => s.gpa >= 2.0).length / advisedStudents.length) * 100).toFixed(1);
          riskCount = advisedStudents.filter(s => s.riskLevel === 'high').length;
        }

        return {
          facultyId: f._id,
          name: f.name,
          department: f.department,
          studentCount: advisedStudents.length,
          avgGpa: parseFloat(avgGpa),
          passRate: parseFloat(passRate),
          riskCount
        };
      })
    );

    return performance;
  } catch (error) {
    throw error;
  }
};

export const getStudentDashboard = async (studentId) => {
  try {
    if (isPureMockMode()) {
      const student = getMockStudentById(studentId);
      if (!student) {
        throw new Error('Student not found');
      }
      return {
        student,
        gpa: student.gpa,
        attendance: student.attendance,
        risk: student.riskLevel,
        coursesEnrolled: 4,
        interventions: [],
        gpaHistory: student.gpaHistory || [],
        attendanceHistory: student.attendanceHistory || [],
        recommendations: ['Keep following your current study plan.'],
      };
    }

    const student = await Student.findOne({ userId: studentId }).populate('advisorId', 'name email');
    
    if (!student) {
      throw new Error('Student not found');
    }

    const interventions = await Intervention.find({ 
      studentId,
      status: { $ne: 'resolved' }
    }).sort({ createdAt: -1 });

    return {
      student,
      gpa: student.gpa,
      attendance: student.attendance,
      risk: student.riskLevel,
      coursesEnrolled: 0,
      interventions,
      gpaHistory: student.gpaHistory || [],
      attendanceHistory: student.attendanceHistory || [],
      recommendations: student.riskLevel === 'high'
        ? [
            'Meet with your faculty advisor this week.',
            'Prioritize attendance recovery in your current semester courses.',
          ]
        : student.riskLevel === 'medium'
          ? ['Review recent performance trends and focus on weak subjects.']
          : ['Keep maintaining your current academic progress.']
    };
  } catch (error) {
    throw error;
  }
};
