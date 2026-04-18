import { authService } from "./authService";
import {
  calculateRiskLevel,
  createStudentRecord,
  findFacultyByUserId,
  findStudentByUserId,
  getFaculty,
  getStudents,
  getUserById,
  getUsers,
  removeStudentRecord,
  updateStudentRecord,
  upsertRiskAlertForStudent,
} from "@/lib/firebaseData";
import { notificationService } from "./notificationService";

export const studentService = {
  getStudents: async (filters: any = {}) => {
    const [students, facultyList] = await Promise.all([getStudents(), getFaculty()]);

    return students
      .filter((student) => {
        if (filters.faculty && student.advisorId !== filters.faculty) return false;
        if (filters.department && student.department !== filters.department) return false;
        if (filters.approvedOnly && student.accessStatus !== "approved") return false;
        if (filters.userId && student.userId !== filters.userId) return false;
        if (filters.risk) {
          const risk = student.risk || student.riskLevel || "low";
          if (risk !== filters.risk) return false;
        }
        if (filters.search) {
          const query = String(filters.search).toLowerCase();
          const haystack = `${student.name || ""} ${student.studentId || ""} ${student.email || ""}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .map((student) => ({
        ...student,
        risk: student.risk || student.riskLevel || "low",
        assignedFacultyName:
          student.assignedFacultyName ||
          facultyList.find((faculty) => faculty.userId === student.advisorId)?.name ||
          null,
      }));
  },

  getAll: async (filters = {}) => {
    return studentService.getStudents(filters);
  },

  getById: async (id: string) => {
    const students = await getStudents();
    const student = students.find((item) => item._id === id || item.id === id);
    if (!student) {
      throw new Error("Student not found");
    }
    return student;
  },

  getByUserId: async (userId: string) => {
    const student = await findStudentByUserId(userId);
    if (!student) {
      throw new Error("Student not found");
    }
    return student;
  },

  create: async (data: any) => {
    const uid = data.userId || (await authService.createManagedAccount(data));
    const gpa = Number(data.gpa ?? 0);
    const attendance = Number(data.attendance ?? 0);
    const maxGpa = Number(data.maxGpa ?? 10);

    const student = await createStudentRecord({
      userId: uid,
      studentId: data.studentId || `STU${Date.now()}`,
      name: data.name,
      email: data.email,
      department: data.department,
      semester: Number(data.semester ?? 1),
      gpa,
      maxGpa,
      attendance,
      riskLevel: calculateRiskLevel(gpa, attendance),
      enrollmentYear: Number(data.enrollmentYear ?? new Date().getFullYear()),
      advisorId: data.advisorId || null,
      assignedFacultyName: data.assignedFacultyName || null,
      gpaHistory: [],
      attendanceHistory: [],
      accessStatus: data.status || "pending",
      accessRequestRole: "student",
      requests: data.requests || [],
      remarks: data.remarks || [],
    });

    await upsertRiskAlertForStudent(student);

    if (uid) {
      await notificationService.create({
        userId: uid,
        title: "Student profile created",
        message:
          data.status === "approved"
            ? "Your student account has been added and approved."
            : "Your student account has been added and is waiting for admin approval.",
        type: data.status === "approved" ? "success" : "info",
        entityType: "student",
        entityId: String(student._id || student.id || ""),
      });
    }
    return student;
  },

  update: async (id: string, data: any) => {
    const gpa = Number(data.gpa ?? 0);
    const attendance = Number(data.attendance ?? 0);
    const maxGpa = Number(data.maxGpa ?? 10);

    await updateStudentRecord(id, {
      ...data,
      gpa,
      maxGpa,
      attendance,
      riskLevel: calculateRiskLevel(gpa, attendance),
    });

    const updatedStudent = await studentService.getById(id);
    await upsertRiskAlertForStudent(updatedStudent);

    if (updatedStudent.userId) {
      await notificationService.create({
        userId: String(updatedStudent.userId),
        title: "Student profile updated",
        message: "Your student profile, department, or faculty allocation was updated.",
        type: "info",
        entityType: "student",
        entityId: String(updatedStudent._id || updatedStudent.id || ""),
      });
    }
    return updatedStudent;
  },

  delete: async (id: string) => {
    await removeStudentRecord(id);
    return { success: true };
  },

  search: async (query: string) => {
    return studentService.getAll({ search: query });
  },

  getUnlinkedApprovedRequests: async () => {
    const [users, students] = await Promise.all([getUsers(), getStudents()]);
    const linkedUserIds = new Set(students.map((student) => String(student.userId || "")));

    return users.filter(
      (user) =>
        user.role === "student" &&
        user.status === "approved" &&
        !linkedUserIds.has(String(user._id || user.id || ""))
    );
  },

  addRemark: async (id: string, remark: string, createdBy: string) => {
    const student = await studentService.getById(id);
    const remarks = Array.isArray(student.remarks) ? student.remarks : [];
    const nextRemarks = [
      ...remarks,
      {
        text: remark,
        createdBy,
        createdAt: new Date().toISOString(),
      },
    ];

    await updateStudentRecord(id, { remarks: nextRemarks });

    if (student.userId) {
      await notificationService.create({
        userId: String(student.userId),
        title: "New faculty remark",
        message: remark,
        type: "warning",
        entityType: "student",
        entityId: String(student._id || student.id || ""),
      });
    }

    return studentService.getById(id);
  },
};
