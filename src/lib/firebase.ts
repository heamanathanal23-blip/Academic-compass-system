import { initializeApp, getApp, getApps, deleteApp, type FirebaseApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBuUInLM6B0YIpFCMdeREe3xOlGQLszZLM",
  authDomain: "academiccompasssystem.firebaseapp.com",
  projectId: "academiccompasssystem",
  storageBucket: "academiccompasssystem.firebasestorage.app",
  messagingSenderId: "998021371936",
  appId: "1:998021371936:web:91a42bcd980adae3074445",
  measurementId: "G-TL6DE8MPXP",
};

export const firebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(firebaseApp);
export const firebaseDb = getFirestore(firebaseApp);

if (typeof window !== "undefined") {
  void isSupported()
    .then((supported) => {
      if (supported) {
        getAnalytics(firebaseApp);
      }
    })
    .catch(() => undefined);
}

export function createSecondaryApp(name = `secondary-${Date.now()}`): FirebaseApp {
  return initializeApp(firebaseConfig, name);
}

export async function disposeSecondaryApp(app: FirebaseApp) {
  await deleteApp(app);
}
