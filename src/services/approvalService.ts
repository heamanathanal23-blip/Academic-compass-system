import {
  getFaculty,
  getStudents,
  getUsers,
  updateFacultyRecord,
  updateStudentRecord,
  upsertUserProfile,
} from "@/lib/firebaseData";
import { notificationService } from "./notificationService";

export const approvalService = {
  getPendingRequests: async () => {
    const users = await getUsers();
    return users.filter((user) => user.status === "pending");
  },

  approveRequest: async (userId: string) => {
    const approvedAt = new Date().toISOString();
    await upsertUserProfile(userId, {
      status: "approved",
      approvedAt,
    });

    const [users, students, facultyList] = await Promise.all([
      getUsers(),
      getStudents(),
      getFaculty(),
    ]);
    const user = users.find((item) => item._id === userId || item.id === userId);

    const linkedStudent = students.find((student) => student.userId === userId);
    const linkedFaculty = facultyList.find((faculty) => faculty.userId === userId);

    if (linkedStudent?._id) {
      await updateStudentRecord(String(linkedStudent._id), {
        accessStatus: "approved",
      });
    }

    if (linkedFaculty?._id) {
      await updateFacultyRecord(String(linkedFaculty._id), {
        accessStatus: "approved",
      });
    }

    await notificationService.create({
      userId,
      title: "Access approved",
      message: "Your account has been approved. You can now access the system.",
      type: "success",
      entityType: "approval",
      entityId: userId,
    });

    return { success: true, user };
  },

  rejectRequest: async (userId: string, reason?: string) => {
    await upsertUserProfile(userId, {
      status: "rejected",
      rejectedReason: reason || "",
    });

    const [users, students, facultyList] = await Promise.all([
      getUsers(),
      getStudents(),
      getFaculty(),
    ]);
    const user = users.find((item) => item._id === userId || item.id === userId);

    const linkedStudent = students.find((student) => student.userId === userId);
    const linkedFaculty = facultyList.find((faculty) => faculty.userId === userId);

    if (linkedStudent?._id) {
      await updateStudentRecord(String(linkedStudent._id), {
        accessStatus: "rejected",
      });
    }

    if (linkedFaculty?._id) {
      await updateFacultyRecord(String(linkedFaculty._id), {
        accessStatus: "rejected",
      });
    }

    await notificationService.create({
      userId,
      title: "Access request rejected",
      message: reason || "Your access request was rejected. Please contact the admin team.",
      type: "error",
      entityType: "approval",
      entityId: userId,
    });

    return { success: true, user };
  },

  getApprovedUsers: async (role?: string) => {
    const users = await getUsers();
    return users.filter(
      (user) => user.status === "approved" && (!role || user.role === role)
    );
  },
};
