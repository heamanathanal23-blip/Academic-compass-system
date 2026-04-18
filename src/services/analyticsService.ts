import {
  findFacultyByUserId,
  findStudentByUserId,
  getDepartmentsRaw,
  getFaculty,
  getInterventions,
  getStudents,
  getUsers,
} from "@/lib/firebaseData";

export const analyticsService = {
  getKPI: async () => {
    const students = await getStudents();
    const totalStudents = students.length;
    const avgGpa =
      totalStudents > 0
        ? +(students.reduce((sum, student) => sum + Number(student.gpa || 0), 0) / totalStudents).toFixed(2)
        : 0;
    const avgAttendance =
      totalStudents > 0
        ? +(students.reduce((sum, student) => sum + Number(student.attendance || 0), 0) / totalStudents).toFixed(1)
        : 0;
    const atRiskCount = students.filter((student) => student.riskLevel === "high").length;
    const mediumRiskCount = students.filter((student) => student.riskLevel === "medium").length;

    return {
      totalStudents,
      avgGpa,
      avgAttendance,
      atRiskCount,
      mediumRiskCount,
      lowRiskCount: totalStudents - atRiskCount - mediumRiskCount,
    };
  },

  getGpaTrend: async () => {
    const students = await getStudents();
    const semesters = Array.from({ length: 8 }, (_, index) => `Sem ${index + 1}`);

    return semesters.map((semesterLabel, index) => {
      const semester = index + 1;
      const semesterStudents = students.filter((student) => Number(student.semester || 0) >= semester);
      const avgGpa =
        semesterStudents.length > 0
          ? +(semesterStudents.reduce((sum, student) => sum + Number(student.gpa || 0), 0) / semesterStudents.length).toFixed(2)
          : 0;
      const topPerformer =
        semesterStudents.length > 0
          ? Math.max(...semesterStudents.map((student) => Number(student.gpa || 0)))
          : 0;

      return {
        semester: semesterLabel,
        avgGpa,
        topPerformer,
      };
    });
  },

  getDepartmentPerformance: async () => {
    const [departments, students] = await Promise.all([getDepartmentsRaw(), getStudents()]);

    return departments.map((department) => {
      const departmentStudents = students.filter((student) => student.department === department.name);
      const avgGpa =
        departmentStudents.length > 0
          ? +(departmentStudents.reduce((sum, student) => sum + Number(student.gpa || 0), 0) / departmentStudents.length).toFixed(2)
          : 0;

      return {
        department: department.name,
        avgGpa,
        studentCount: departmentStudents.length,
      };
    });
  },

  getRiskDistribution: async () => {
    const students = await getStudents();
    const low = students.filter((student) => student.riskLevel === "low").length;
    const medium = students.filter((student) => student.riskLevel === "medium").length;
    const high = students.filter((student) => student.riskLevel === "high").length;

    return {
      low,
      medium,
      high,
      lowRisk: low,
      mediumRisk: medium,
      highRisk: high,
      total: students.length,
    };
  },

  getFacultyPerformance: async (department = "") => {
    const [facultyList, students] = await Promise.all([getFaculty(), getStudents()]);

    return facultyList
      .filter((faculty) => !department || faculty.department === department)
      .map((faculty) => {
        const advisedStudents = students.filter((student) => student.advisorId === faculty.userId);
        const avgGpa =
          advisedStudents.length > 0
            ? +(advisedStudents.reduce((sum, student) => sum + Number(student.gpa || 0), 0) / advisedStudents.length).toFixed(2)
            : 0;
        const passRate =
          advisedStudents.length > 0
            ? +(
                (advisedStudents.filter((student) => Number(student.gpa || 0) >= 2).length / advisedStudents.length) *
                100
              ).toFixed(1)
            : 0;

        return {
          facultyId: faculty._id,
          name: faculty.name,
          department: faculty.department,
          studentCount: advisedStudents.length,
          avgGpa,
          passRate,
          riskCount: advisedStudents.filter((student) => student.riskLevel === "high").length,
        };
      });
  },

  getStudentDashboard: async (studentUserId: string) => {
    const [student, interventions, facultyList] = await Promise.all([
      findStudentByUserId(studentUserId),
      getInterventions(),
      getFaculty(),
    ]);

    if (!student) {
      throw new Error("Student not found");
    }

    const studentInterventions = interventions.filter(
      (intervention) => intervention.studentId === student._id
    );

    const assignedFaculty = facultyList.find((faculty) => faculty.userId === student.advisorId);
    const maxGpa = Number(student.maxGpa || 10);
    const courses =
      Array.isArray(assignedFaculty?.subjects) && assignedFaculty.subjects.length > 0
        ? assignedFaculty.subjects.map((subject: string) => ({
            name: subject,
            grade: Number(student.gpa || 0) >= maxGpa * 0.8 ? "A" : Number(student.gpa || 0) >= maxGpa * 0.6 ? "B" : "Needs Focus",
            progress: Math.min(
              100,
              Math.round((Number(student.attendance || 0) + (Number(student.gpa || 0) / maxGpa) * 100) / 2)
            ),
          }))
        : [];

    return {
      student,
      gpa: Number(student.gpa || 0),
      maxGpa,
      attendance: Number(student.attendance || 0),
      risk: student.riskLevel || "low",
      department: student.department || "",
      semester: Number(student.semester || 0),
      assignedFaculty: assignedFaculty
        ? {
            name: assignedFaculty.name,
            email: assignedFaculty.email,
            department: assignedFaculty.department,
            workload: assignedFaculty.workload || "",
          }
        : null,
      coursesEnrolled: courses.length,
      interventions: studentInterventions,
      courses,
      remarks: Array.isArray(student.remarks) ? student.remarks : [],
      gpaHistory: student.gpaHistory || [],
      attendanceHistory: student.attendanceHistory || [],
      recommendations:
        student.riskLevel === "high"
          ? [
              "Meet your advisor this week.",
              "Focus on attendance recovery in your weakest courses.",
            ]
          : student.riskLevel === "medium"
            ? ["Review your recent performance trends and target one weak subject this week."]
            : ["Keep following your current study routine and maintain consistency."],
    };
  },

  getFacultyDashboard: async (facultyUserId: string) => {
    const [faculty, students, interventions] = await Promise.all([
      findFacultyByUserId(facultyUserId),
      getStudents(),
      getInterventions(),
    ]);

    if (!faculty) {
      throw new Error("Faculty member not found");
    }

    const assignedStudents = students.filter(
      (student) => student.advisorId === facultyUserId && (student.accessStatus || student.status) === "approved"
    );
    const avgGpa =
      assignedStudents.length > 0
        ? +(assignedStudents.reduce((sum, student) => sum + Number(student.gpa || 0), 0) / assignedStudents.length).toFixed(2)
        : 0;
    const avgAttendance =
      assignedStudents.length > 0
        ? +(
            assignedStudents.reduce((sum, student) => sum + Number(student.attendance || 0), 0) /
            assignedStudents.length
          ).toFixed(1)
        : 0;

    return {
      faculty,
      assignedStudents,
      totalAssignedStudents: assignedStudents.length,
      avgGpa,
      avgAttendance,
      atRiskCount: assignedStudents.filter((student) => student.riskLevel === "high").length,
      workload: faculty.workload || "",
      subjects: Array.isArray(faculty.subjects) ? faculty.subjects : [],
      interventions: interventions.filter((item) => item.facultyId === facultyUserId),
    };
  },

  getAdminSummary: async () => {
    const [kpi, users, students, facultyList, interventions] = await Promise.all([
      analyticsService.getKPI(),
      getUsers(),
      getStudents(),
      getFaculty(),
      getInterventions(),
    ]);

    return {
      ...kpi,
      totalFaculty: facultyList.length,
      pendingAccessRequests: users.filter((user) => user.status === "pending").length,
      approvedStudents: students.filter((student) => (student.accessStatus || student.status) === "approved").length,
      approvedFaculty: facultyList.filter((member) => (member.accessStatus || member.status) === "approved").length,
      interventionsPlanned: interventions.filter((item) => item.status === "planned").length,
    };
  },
};
