import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { firebaseDb } from "./firebase";

const COLLECTIONS = {
  users: "users",
  students: "students",
  faculty: "faculty",
  departments: "departments",
  alerts: "alerts",
  interventions: "interventions",
  reports: "reports",
  notifications: "notifications",
} as const;

const DEFAULT_DEPARTMENTS = [
  { code: "CS", name: "Computer Science", description: "Computer Science Department" },
  { code: "EE", name: "Electrical Engineering", description: "Electrical Engineering Department" },
  { code: "ME", name: "Mechanical Engineering", description: "Mechanical Engineering Department" },
  { code: "BA", name: "Business Administration", description: "Business Administration Department" },
  { code: "CE", name: "Civil Engineering", description: "Civil Engineering Department" },
];

function serializeValue(value: unknown): unknown {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(serializeValue);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [key, serializeValue(nestedValue)])
    );
  }
  return value;
}

function serializeDoc<T extends Record<string, unknown>>(id: string, data: T) {
  return {
    _id: id,
    id,
    ...serializeValue(data),
  } as T & { _id: string; id: string };
}

export function calculateRiskLevel(gpa: number, attendance: number) {
  if (gpa < 2 || attendance < 65) return "high";
  if (gpa < 3 || attendance < 80) return "medium";
  return "low";
}

async function getCollectionItems<T extends Record<string, unknown>>(collectionName: string) {
  const snapshot = await getDocs(collection(firebaseDb, collectionName));
  return snapshot.docs.map((item) => serializeDoc(item.id, item.data() as T));
}

async function getCollectionItemsByField<T extends Record<string, unknown>>(
  collectionName: string,
  field: string,
  value: unknown
) {
  const snapshot = await getDocs(
    query(collection(firebaseDb, collectionName), where(field, "==", value))
  );
  return snapshot.docs.map((item) => serializeDoc(item.id, item.data() as T));
}

async function getCollectionItemById<T extends Record<string, unknown>>(
  collectionName: string,
  id: string
) {
  const snapshot = await getDoc(doc(firebaseDb, collectionName, id));
  if (!snapshot.exists()) return null;
  return serializeDoc(snapshot.id, snapshot.data() as T);
}

async function getCollectionItemByUserId<T extends Record<string, unknown>>(
  collectionName: string,
  userId: string
) {
  const items = await getCollectionItemsByField<T>(collectionName, "userId", userId);
  return items[0] || null;
}

export async function ensureDefaultDepartments() {
  const existing = await getDocs(query(collection(firebaseDb, COLLECTIONS.departments), limit(1)));
  if (!existing.empty) return;

  await Promise.all(
    DEFAULT_DEPARTMENTS.map((department) =>
      addDoc(collection(firebaseDb, COLLECTIONS.departments), {
        ...department,
        createdAt: serverTimestamp(),
      })
    )
  );
}

export async function getUserProfile(uid: string) {
  const snapshot = await getDoc(doc(firebaseDb, COLLECTIONS.users, uid));
  if (!snapshot.exists()) return null;
  return serializeDoc(snapshot.id, snapshot.data() as Record<string, unknown>);
}

export async function upsertUserProfile(
  uid: string,
  data: Record<string, unknown>,
  merge = true
) {
  await setDoc(
    doc(firebaseDb, COLLECTIONS.users, uid),
    {
      ...data,
      updatedAt: serverTimestamp(),
    },
    { merge }
  );

  return getUserProfile(uid);
}

export async function getUsers() {
  return getCollectionItems<Record<string, unknown>>(COLLECTIONS.users);
}

export async function getUserById(userId: string) {
  return getCollectionItemById<Record<string, unknown>>(COLLECTIONS.users, userId);
}

export async function getStudents() {
  return getCollectionItems<Record<string, unknown>>(COLLECTIONS.students);
}

export async function getFaculty() {
  return getCollectionItems<Record<string, unknown>>(COLLECTIONS.faculty);
}

export async function getDepartmentsRaw() {
  await ensureDefaultDepartments();
  return getCollectionItems<Record<string, unknown>>(COLLECTIONS.departments);
}

export async function getAlerts() {
  return getCollectionItems<Record<string, unknown>>(COLLECTIONS.alerts);
}

export async function getInterventions() {
  return getCollectionItems<Record<string, unknown>>(COLLECTIONS.interventions);
}

export async function getReports() {
  return getCollectionItems<Record<string, unknown>>(COLLECTIONS.reports);
}

export async function getNotifications() {
  return getCollectionItems<Record<string, unknown>>(COLLECTIONS.notifications);
}

export async function getNotificationsByUserId(userId: string) {
  return getCollectionItemsByField<Record<string, unknown>>(
    COLLECTIONS.notifications,
    "userId",
    userId
  );
}

export async function createStudentRecord(payload: Record<string, unknown>) {
  const reference = await addDoc(collection(firebaseDb, COLLECTIONS.students), {
    ...payload,
    assignedFacultyName: payload.assignedFacultyName || null,
    accessStatus: payload.accessStatus || "pending",
    accessRequestRole: payload.accessRequestRole || "student",
    remarks: payload.remarks || [],
    requests: payload.requests || [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const student = await getDoc(reference).then((snapshot) =>
    serializeDoc(snapshot.id, snapshot.data() as Record<string, unknown>)
  );

  if (payload.userId) {
    await upsertUserProfile(String(payload.userId), {
      name: payload.name,
      email: payload.email,
      department: payload.department || null,
      role: "student",
    });
  }

  return student;
}

export async function createFacultyRecord(payload: Record<string, unknown>) {
  const reference = await addDoc(collection(firebaseDb, COLLECTIONS.faculty), {
    ...payload,
    assignedStudentIds: payload.assignedStudentIds || [],
    assignedStudentNames: payload.assignedStudentNames || [],
    subjects: payload.subjects || [],
    workload: payload.workload || "",
    accessStatus: payload.accessStatus || "pending",
    accessRequestRole: payload.accessRequestRole || "faculty",
    requests: payload.requests || [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const faculty = await getDoc(reference).then((snapshot) =>
    serializeDoc(snapshot.id, snapshot.data() as Record<string, unknown>)
  );

  if (payload.userId) {
    await upsertUserProfile(String(payload.userId), {
      name: payload.name,
      email: payload.email,
      department: payload.department || null,
      role: "faculty",
    });
  }

  return faculty;
}

export async function createDepartmentRecord(payload: Record<string, unknown>) {
  const reference = await addDoc(collection(firebaseDb, COLLECTIONS.departments), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return getDoc(reference).then((snapshot) => serializeDoc(snapshot.id, snapshot.data() as Record<string, unknown>));
}

export async function updateStudentRecord(id: string, payload: Record<string, unknown>) {
  await updateDoc(doc(firebaseDb, COLLECTIONS.students, id), {
    ...payload,
    updatedAt: serverTimestamp(),
  });

  const student = await getStudentRecord(id);
  if (student?.userId) {
    await upsertUserProfile(String(student.userId), {
      name: student.name,
      email: student.email,
      department: student.department || null,
      role: "student",
    });
  }
}

export async function updateFacultyRecord(id: string, payload: Record<string, unknown>) {
  await updateDoc(doc(firebaseDb, COLLECTIONS.faculty, id), {
    ...payload,
    updatedAt: serverTimestamp(),
  });

  const faculty = await getFacultyRecord(id);
  if (faculty?.userId) {
    await upsertUserProfile(String(faculty.userId), {
      name: faculty.name,
      email: faculty.email,
      department: faculty.department || null,
      role: "faculty",
    });
  }
}

export async function updateDepartmentRecord(id: string, payload: Record<string, unknown>) {
  await updateDoc(doc(firebaseDb, COLLECTIONS.departments, id), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export async function removeStudentRecord(id: string) {
  await deleteDoc(doc(firebaseDb, COLLECTIONS.students, id));
}

export async function removeFacultyRecord(id: string) {
  await deleteDoc(doc(firebaseDb, COLLECTIONS.faculty, id));
}

export async function removeDepartmentRecord(id: string) {
  await deleteDoc(doc(firebaseDb, COLLECTIONS.departments, id));
}

export async function createAlertRecord(payload: Record<string, unknown>) {
  const reference = await addDoc(collection(firebaseDb, COLLECTIONS.alerts), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return getDoc(reference).then((snapshot) => serializeDoc(snapshot.id, snapshot.data() as Record<string, unknown>));
}

export async function updateAlertRecord(id: string, payload: Record<string, unknown>) {
  await updateDoc(doc(firebaseDb, COLLECTIONS.alerts, id), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export async function createInterventionRecord(payload: Record<string, unknown>) {
  const reference = await addDoc(collection(firebaseDb, COLLECTIONS.interventions), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return getDoc(reference).then((snapshot) => serializeDoc(snapshot.id, snapshot.data() as Record<string, unknown>));
}

export async function updateInterventionRecord(id: string, payload: Record<string, unknown>) {
  await updateDoc(doc(firebaseDb, COLLECTIONS.interventions, id), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export async function removeInterventionRecord(id: string) {
  await deleteDoc(doc(firebaseDb, COLLECTIONS.interventions, id));
}

export async function createReportRecord(payload: Record<string, unknown>) {
  const reference = await addDoc(collection(firebaseDb, COLLECTIONS.reports), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return getDoc(reference).then((snapshot) => serializeDoc(snapshot.id, snapshot.data() as Record<string, unknown>));
}

export async function createNotificationRecord(payload: Record<string, unknown>) {
  const reference = await addDoc(collection(firebaseDb, COLLECTIONS.notifications), {
    ...payload,
    read: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return getDoc(reference).then((snapshot) =>
    serializeDoc(snapshot.id, snapshot.data() as Record<string, unknown>)
  );
}

export async function markNotificationRead(id: string) {
  await updateDoc(doc(firebaseDb, COLLECTIONS.notifications, id), {
    read: true,
    updatedAt: serverTimestamp(),
  });
}

export async function findStudentByUserId(userId: string) {
  const students = await getStudents();
  return students.find((student) => student.userId === userId) || null;
}

export async function findFacultyByUserId(userId: string) {
  const faculty = await getFaculty();
  return faculty.find((member) => member.userId === userId) || null;
}

export async function getStudentRecord(id: string) {
  return getCollectionItemById<Record<string, unknown>>(COLLECTIONS.students, id);
}

export async function getFacultyRecord(id: string) {
  return getCollectionItemById<Record<string, unknown>>(COLLECTIONS.faculty, id);
}

export async function getStudentByUserId(userId: string) {
  return getCollectionItemByUserId<Record<string, unknown>>(COLLECTIONS.students, userId);
}

export async function getFacultyByUserId(userId: string) {
  return getCollectionItemByUserId<Record<string, unknown>>(COLLECTIONS.faculty, userId);
}

export async function syncDepartmentNameAcrossSystem(previousName: string, nextName: string) {
  if (!previousName || !nextName || previousName === nextName) {
    return;
  }

  const [students, faculty, users] = await Promise.all([
    getCollectionItemsByField<Record<string, unknown>>(COLLECTIONS.students, "department", previousName),
    getCollectionItemsByField<Record<string, unknown>>(COLLECTIONS.faculty, "department", previousName),
    getCollectionItemsByField<Record<string, unknown>>(COLLECTIONS.users, "department", previousName),
  ]);

  await Promise.all([
    ...students.map((student) =>
      updateDoc(doc(firebaseDb, COLLECTIONS.students, String(student._id)), {
        department: nextName,
        updatedAt: serverTimestamp(),
      })
    ),
    ...faculty.map((member) =>
      updateDoc(doc(firebaseDb, COLLECTIONS.faculty, String(member._id)), {
        department: nextName,
        updatedAt: serverTimestamp(),
      })
    ),
    ...users.map((user) =>
      updateDoc(doc(firebaseDb, COLLECTIONS.users, String(user._id)), {
        department: nextName,
        updatedAt: serverTimestamp(),
      })
    ),
  ]);
}

export async function upsertRiskAlertForStudent(student: Record<string, unknown>) {
  const alerts = await getAlerts();
  const studentRefId = String(student._id || "");
  const studentId = String(student.studentId || studentRefId);
  const studentRisk = String(student.riskLevel || student.risk || "low");
  const existing = alerts.find(
    (alert) => alert.studentRefId === studentRefId && alert.category === "risk-monitor"
  );

  if (studentRisk === "low") {
    if (existing) {
      await updateAlertRecord(String(existing._id), {
        resolved: true,
        message: `${student.name} is no longer flagged as at risk.`,
        severity: "low",
      });
    }
    return;
  }

  const severity = studentRisk === "high" ? "high" : "medium";
  const message =
    severity === "high"
      ? `${student.name} needs immediate academic intervention.`
      : `${student.name} should be reviewed for emerging academic risk.`;

  if (existing) {
    await updateAlertRecord(String(existing._id), {
      severity,
      message,
      studentName: student.name,
      resolved: false,
    });
    return;
  }

  await createAlertRecord({
    studentId,
    studentRefId,
    studentName: student.name,
    message,
    severity,
    category: "risk-monitor",
    resolved: false,
    facultyId: student.advisorId || null,
  });
}
