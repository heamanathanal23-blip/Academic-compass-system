import { authService } from "./authService";
import {
  createFacultyRecord,
  findFacultyByUserId,
  getFaculty,
  getStudents,
  getUsers,
  removeFacultyRecord,
  updateFacultyRecord,
} from "@/lib/firebaseData";
import { notificationService } from "./notificationService";

export const facultyService = {
  getAll: async (filters: any = {}) => {
    const [facultyList, students] = await Promise.all([getFaculty(), getStudents()]);

    return facultyList
      .filter((member) => {
        if (filters.userId && member.userId !== filters.userId) return false;
        if (filters.approvedOnly && member.accessStatus !== "approved") return false;
        if (filters.department && member.department !== filters.department) return false;
        return true;
      })
      .map((member) => ({
        ...member,
        studentCount: students.filter(
          (student) =>
            student.advisorId === member.userId &&
            (student.accessStatus || student.status) === "approved"
        ).length,
        assignedStudents: students.filter(
          (student) =>
            student.advisorId === member.userId &&
            (student.accessStatus || student.status) === "approved"
        ),
      }));
  },

  getById: async (id: string) => {
    const facultyList = await getFaculty();
    const faculty = facultyList.find((item) => item._id === id || item.id === id);
    if (!faculty) {
      throw new Error("Faculty member not found");
    }
    return faculty;
  },

  getByUserId: async (userId: string) => {
    const faculty = await findFacultyByUserId(userId);
    if (!faculty) {
      throw new Error("Faculty member not found");
    }
    return faculty;
  },

  create: async (data: any) => {
    const uid = data.userId || (await authService.createManagedAccount(data));
    const faculty = await createFacultyRecord({
      userId: uid,
      facultyId: data.facultyId || `FAC${Date.now()}`,
      name: data.name,
      email: data.email,
      department: data.department,
      courses: data.courses || [],
      subjects: data.subjects || [],
      workload: data.workload || "",
      accessStatus: data.status || "pending",
      accessRequestRole: "faculty",
      assignedStudentIds: data.assignedStudentIds || [],
      assignedStudentNames: data.assignedStudentNames || [],
      requests: data.requests || [],
    });

    if (uid) {
      await notificationService.create({
        userId: uid,
        title: "Faculty profile created",
        message:
          data.status === "approved"
            ? "Your faculty profile has been added and approved."
            : "Your faculty profile has been added and is waiting for admin approval.",
        type: data.status === "approved" ? "success" : "info",
        entityType: "faculty",
        entityId: String(faculty._id || faculty.id || ""),
      });
    }

    return faculty;
  },

  update: async (id: string, data: any) => {
    await updateFacultyRecord(id, data);
    const faculty = await facultyService.getById(id);

    if (faculty.userId) {
      await notificationService.create({
        userId: String(faculty.userId),
        title: "Faculty profile updated",
        message: "Your department, workload, or student allocation has been updated.",
        type: "info",
        entityType: "faculty",
        entityId: String(faculty._id || faculty.id || ""),
      });
    }

    return faculty;
  },

  delete: async (id: string) => {
    await removeFacultyRecord(id);
    return { success: true };
  },

  getUnlinkedApprovedRequests: async () => {
    const [users, facultyList] = await Promise.all([getUsers(), getFaculty()]);
    const linkedUserIds = new Set(facultyList.map((member) => String(member.userId || "")));

    return users.filter(
      (user) =>
        user.role === "faculty" &&
        user.status === "approved" &&
        !linkedUserIds.has(String(user._id || user.id || ""))
    );
  },
};
