import {
  createInterventionRecord,
  findStudentByUserId,
  getInterventions,
  getStudents,
  removeInterventionRecord,
  updateInterventionRecord,
} from "@/lib/firebaseData";
import { firebaseAuth } from "@/lib/firebase";
import { getUserProfile } from "@/lib/firebaseData";
import { notificationService } from "./notificationService";

async function enrichInterventions() {
  const [interventions, students] = await Promise.all([getInterventions(), getStudents()]);
  return interventions.map((intervention) => {
    const student = students.find((item) => item._id === intervention.studentId || item.id === intervention.studentId);
    return {
      ...intervention,
      studentName: intervention.studentName || student?.name || "Student",
      studentId: intervention.studentId || student?.studentId || "",
      studentRecordId: intervention.studentRecordId || student?._id || "",
    };
  });
}

export const interventionService = {
  getAll: async (filters: { studentUserId?: string; facultyId?: string; studentRecordId?: string } = {}) => {
    const interventions = await enrichInterventions();
    const students = await getStudents();

    let scoped = interventions;

    if (filters.facultyId) {
      scoped = scoped.filter((intervention) => intervention.facultyId === filters.facultyId);
    }

    if (filters.studentRecordId) {
      scoped = scoped.filter((intervention) => intervention.studentRecordId === filters.studentRecordId);
    }

    if (filters.studentUserId) {
      const student = students.find((item) => item.userId === filters.studentUserId);
      scoped = scoped.filter(
        (intervention) =>
          intervention.studentRecordId === student?._id || intervention.studentId === student?.studentId
      );
    }

    return scoped;
  },

  create: async (data: any) => {
    const [students, currentProfile] = await Promise.all([
      getStudents(),
      firebaseAuth.currentUser ? getUserProfile(firebaseAuth.currentUser.uid) : Promise.resolve(null),
    ]);
    const student = students.find((item) => item._id === data.studentId || item.id === data.studentId);

    const intervention = await createInterventionRecord({
      studentId: student?.studentId || data.studentId,
      studentRecordId: data.studentId,
      studentName: student?.name || "Student",
      type: data.issue || "General Support",
      description: data.description,
      actionTaken: data.actionTaken || "",
      actionDetails: data.actionDetails || "",
      followUpDate: data.followUpDate || null,
      notes: data.notes || "",
      status: "planned",
      startDate: new Date().toISOString(),
      facultyId: firebaseAuth.currentUser?.uid || null,
      faculty: currentProfile?.name || firebaseAuth.currentUser?.displayName || "Faculty",
    });

    if (student?.userId) {
      await notificationService.create({
        userId: String(student.userId),
        title: "New intervention scheduled",
        message: `${data.issue || "Academic support"} intervention has been scheduled for you.`,
        type: "warning",
        entityType: "intervention",
        entityId: String(intervention._id || intervention.id || ""),
      });
    }

    return intervention;
  },

  getByStudent: async (studentId: string) => {
    const interventions = await enrichInterventions();
    return interventions.filter(
      (intervention) =>
        intervention.studentRecordId === studentId || intervention.studentId === studentId
    );
  },

  getByFaculty: async () => {
    const interventions = await enrichInterventions();
    return interventions.filter(
      (intervention) => intervention.facultyId === firebaseAuth.currentUser?.uid
    );
  },

  update: async (id: string, data: any) => {
    await updateInterventionRecord(id, data);
    const interventions = await enrichInterventions();
    const intervention = interventions.find((item) => item._id === id || item.id === id);

    const students = await getStudents();
    const student = students.find(
      (item) =>
        item._id === intervention?.studentRecordId ||
        item.studentId === intervention?.studentId
    );

    if (student?.userId) {
      await notificationService.create({
        userId: String(student.userId),
        title: "Intervention updated",
        message: `Your intervention status is now ${String(data.status || intervention?.status || "updated")}.`,
        type: "info",
        entityType: "intervention",
        entityId: String(intervention?._id || intervention?.id || ""),
      });
    }

    return intervention;
  },

  delete: async (id: string) => {
    await removeInterventionRecord(id);
    return { success: true };
  },
};
