import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  fetchSignInMethodsForEmail,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import { createSecondaryApp, disposeSecondaryApp, firebaseAuth } from "@/lib/firebase";
import {
  ensureDefaultDepartments,
  getFacultyByUserId,
  getUserProfile,
  getStudentByUserId,
  upsertUserProfile,
  createFacultyRecord,
  createStudentRecord,
} from "@/lib/firebaseData";

const APPROVAL_SEEN_KEY = "approval_seen_at";
const FIRESTORE_UNAVAILABLE_CODES = new Set([
  "unavailable",
  "failed-precondition",
  "deadline-exceeded",
]);

function normalizeUser(profile: Record<string, any> | null, fallbackUser = firebaseAuth.currentUser) {
  if (!fallbackUser && !profile) return null;

  return {
    id: profile?._id || fallbackUser?.uid || "",
    name: profile?.name || fallbackUser?.displayName || "User",
    email: profile?.email || fallbackUser?.email || "",
    role: profile?.role || "student",
    department: profile?.department || undefined,
    status: profile?.status || "approved",
    createdAt: profile?.createdAt || undefined,
    approvedAt: profile?.approvedAt || undefined,
  };
}

function isFirestoreUnavailableError(error: unknown) {
  if (!error || typeof error !== "object") return false;

  const code = "code" in error ? String((error as { code?: string }).code || "") : "";
  const message =
    "message" in error ? String((error as { message?: string }).message || "").toLowerCase() : "";

  return (
    FIRESTORE_UNAVAILABLE_CODES.has(code.replace("firestore/", "")) ||
    message.includes("client is offline") ||
    message.includes("offline")
  );
}

function buildFallbackProfile(firebaseUser: FirebaseUser, payload: Record<string, any> = {}) {
  const role = payload.role || "student";
  const status = payload.status || (role === "admin" ? "approved" : "pending");
  const approvedAt = status === "approved" ? new Date().toISOString() : null;

  return {
    _id: firebaseUser.uid,
    id: firebaseUser.uid,
    name: payload.name || firebaseUser.displayName || "User",
    email: firebaseUser.email || payload.email || "",
    role,
    department: payload.department || null,
    status,
    approvedAt,
    createdAt: new Date().toISOString(),
  };
}

function getCachedUserProfile(uid: string) {
  const rawUser = localStorage.getItem("user");
  if (!rawUser) return null;

  try {
    const parsed = JSON.parse(rawUser) as Record<string, any>;
    if (parsed?.id === uid || parsed?._id === uid) {
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

async function createRoleRecord(uid: string, payload: Record<string, any>) {
  if (payload.role === "student") {
    const existingStudent = await getStudentByUserId(uid);
    if (existingStudent) return existingStudent;

    const gpa = Number(payload.gpa ?? 0);
    const attendance = Number(payload.attendance ?? 0);
    return createStudentRecord({
      userId: uid,
      studentId: payload.studentId || `STU${Date.now()}`,
      name: payload.name,
      email: payload.email,
      department: payload.department || "Computer Science",
      semester: Number(payload.semester ?? 1),
      gpa,
      attendance,
      riskLevel: gpa < 2 || attendance < 65 ? "high" : gpa < 3 || attendance < 80 ? "medium" : "low",
      enrollmentYear: Number(payload.enrollmentYear ?? new Date().getFullYear()),
      advisorId: payload.advisorId || null,
      gpaHistory: [],
      attendanceHistory: [],
    });
  }

  if (payload.role === "faculty") {
    const existingFaculty = await getFacultyByUserId(uid);
    if (existingFaculty) return existingFaculty;

    return createFacultyRecord({
      userId: uid,
      facultyId: payload.facultyId || `FAC${Date.now()}`,
      name: payload.name,
      email: payload.email,
      department: payload.department || "Computer Science",
      courses: payload.courses || [],
    });
  }

  return null;
}

async function ensureUserProfileForAuth(
  firebaseUser: FirebaseUser,
  payload: Record<string, any> = {},
  options: { allowCreate?: boolean } = {}
) {
  let existingProfile: Record<string, any> | null = null;

  try {
    existingProfile = await getUserProfile(firebaseUser.uid);
  } catch (error) {
    if (!isFirestoreUnavailableError(error)) {
      throw error;
    }

    const cachedProfile = getCachedUserProfile(firebaseUser.uid);
    if (cachedProfile) {
      return cachedProfile;
    }

    if (!options.allowCreate) {
      throw error;
    }
  }

  if (existingProfile) {
    return existingProfile;
  }

  if (!options.allowCreate) {
    return null;
  }

  const role = existingProfile?.role || payload.role || "student";
  const status =
    existingProfile?.status ||
    payload.status ||
    (role === "admin" ? "approved" : "pending");
  const approvedAt =
    existingProfile?.approvedAt ??
    (status === "approved" ? new Date().toISOString() : null);
  const createdAt = existingProfile?.createdAt || new Date().toISOString();
  const name = payload.name || firebaseUser.displayName || existingProfile?.name || "User";
  const email = firebaseUser.email || payload.email || existingProfile?.email || "";
  const department =
    payload.department !== undefined
      ? payload.department
      : existingProfile?.department || null;

  if (name && firebaseUser.displayName !== name) {
    await updateProfile(firebaseUser, { displayName: name }).catch(() => undefined);
  }

  try {
    const profile = await upsertUserProfile(
      firebaseUser.uid,
      {
        name,
        email,
        role,
        department,
        status,
        approvedAt,
        createdAt,
        photoURL: firebaseUser.photoURL || existingProfile?.photoURL || null,
        providerId: firebaseUser.providerData[0]?.providerId || payload.providerId || "password",
      },
      true
    );

    if (role === "student" || role === "faculty") {
      await createRoleRecord(firebaseUser.uid, {
        ...payload,
        role,
        name,
        email,
        department,
      });
    }

    return profile;
  } catch (error) {
    if (!isFirestoreUnavailableError(error)) {
      throw error;
    }

    const cachedProfile = getCachedUserProfile(firebaseUser.uid);
    if (cachedProfile) {
      return cachedProfile;
    }

    if (options.allowCreate) {
      return buildFallbackProfile(firebaseUser, {
        ...payload,
        name,
        email,
        role,
        department,
        status,
        approvedAt,
        createdAt,
      });
    }

    throw error;
  }
}

async function completeAuthSession(
  firebaseUser: FirebaseUser,
  payload: Record<string, any> = {},
  options: { allowCreate?: boolean } = {}
) {
  await setPersistence(firebaseAuth, browserLocalPersistence);
  await ensureDefaultDepartments().catch((error) => {
    console.warn("Department bootstrap skipped during auth:", error);
  });

  const profile = await ensureUserProfileForAuth(firebaseUser, payload, options).catch((error) => {
    if (!isFirestoreUnavailableError(error)) {
      throw error;
    }

    console.warn("Using fallback auth profile because Firestore is unavailable:", error);
    return (
      getCachedUserProfile(firebaseUser.uid) ||
      buildFallbackProfile(firebaseUser, payload)
    );
  });

  if (!profile) {
    throw new Error("User profile could not be loaded.");
  }

  if (profile.status === "rejected") {
    await signOut(firebaseAuth);
    throw new Error("Your access request was rejected.");
  }

  const token = await firebaseUser.getIdToken();
  const normalizedUser = normalizeUser(profile, firebaseUser);
  const approvedAt = profile.approvedAt ? String(profile.approvedAt) : "";
  const isFirstApprovalLogin =
    normalizedUser?.status === "approved" &&
    Boolean(approvedAt) &&
    approvedAt !== localStorage.getItem(APPROVAL_SEEN_KEY);

  return {
    token,
    isFirstApprovalLogin,
    user: normalizedUser,
  };
}

async function createManagedAccount(data: Record<string, any>) {
  const secondaryApp = createSecondaryApp();
  const secondaryAuth = getAuth(secondaryApp);

  try {
    await setPersistence(secondaryAuth, browserLocalPersistence);
    const credentials = await createUserWithEmailAndPassword(
      secondaryAuth,
      data.email,
      data.password
    );

    if (data.name) {
      await updateProfile(credentials.user, { displayName: data.name });
    }

    const isApproved = data.status === "approved" || data.role === "admin";
    await upsertUserProfile(
      credentials.user.uid,
      {
        name: data.name,
        email: data.email,
        role: data.role,
        department: data.department || null,
        status: isApproved ? "approved" : data.status || "pending",
        approvedAt: isApproved ? new Date().toISOString() : null,
        createdAt: new Date().toISOString(),
      },
      false
    );

    return credentials.user.uid;
  } finally {
    await signOut(secondaryAuth).catch(() => undefined);
    await disposeSecondaryApp(secondaryApp).catch(() => undefined);
  }
}

export const authService = {
  subscribe: (callback: Parameters<typeof onAuthStateChanged>[1]) =>
    onAuthStateChanged(firebaseAuth, callback),

  register: async (data: Record<string, any>) => {
    await setPersistence(firebaseAuth, browserLocalPersistence);

    const credentials = await createUserWithEmailAndPassword(
      firebaseAuth,
      data.email,
      data.password
    );

    if (data.name) {
      await updateProfile(credentials.user, { displayName: data.name });
    }
    return completeAuthSession(
      credentials.user,
      {
        ...data,
        status: data.role === "admin" ? "approved" : data.status || "pending",
      },
      { allowCreate: true }
    );
  },

  login: async (email: string, password: string, expectedRole?: string) => {
    await setPersistence(firebaseAuth, browserLocalPersistence);

    const credentials = await signInWithEmailAndPassword(firebaseAuth, email, password);
    const response = await completeAuthSession(
      credentials.user,
      {
        email,
        role: expectedRole,
        providerId: "password",
      },
      { allowCreate: true }
    );

    if (expectedRole && response.user?.role !== expectedRole) {
      await signOut(firebaseAuth);
      throw new Error(`This account is registered as ${response.user?.role || "another role"}.`);
    }

    return response;
  },

  loginWithGoogle: async (data: Record<string, any> = {}) => {
    await setPersistence(firebaseAuth, browserLocalPersistence);

    const credentials = await signInWithPopup(firebaseAuth, googleProvider);
    const response = await completeAuthSession(
      credentials.user,
      {
        role: data.role || "student",
        department: data.department || "Computer Science",
        status: data.role === "admin" ? "approved" : data.status || "pending",
        providerId: "google.com",
      },
      { allowCreate: true }
    );

    if (data.role && response.user?.role !== data.role) {
      await signOut(firebaseAuth);
      throw new Error(`This Google account is registered as ${response.user?.role || "another role"}.`);
    }

    return response;
  },

  registerWithGoogle: async (data: Record<string, any>) => {
    await setPersistence(firebaseAuth, browserLocalPersistence);

    const credentials = await signInWithPopup(firebaseAuth, googleProvider);
    return completeAuthSession(
      credentials.user,
      {
        ...data,
        name: data.name || credentials.user.displayName || "User",
        email: credentials.user.email || data.email,
        status: data.role === "admin" ? "approved" : data.status || "pending",
        providerId: "google.com",
      },
      { allowCreate: true }
    );
  },

  checkEmail: async (email: string) => {
    const signInMethods = await fetchSignInMethodsForEmail(firebaseAuth, email);
    return {
      exists: signInMethods.length > 0,
      user: null,
    };
  },

  getCurrentUser: async () => {
    const currentUser = firebaseAuth.currentUser;
    if (!currentUser) {
      return { user: null };
    }

    const profile = await ensureUserProfileForAuth(currentUser, {}, { allowCreate: false });
    return {
      user: normalizeUser(profile, currentUser),
    };
  },

  createManagedAccount,

  markApprovalSeen: (approvedAt?: string | null) => {
    if (approvedAt) {
      localStorage.setItem(APPROVAL_SEEN_KEY, approvedAt);
    }
  },

  logout: async () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    await signOut(firebaseAuth);
  },
};
