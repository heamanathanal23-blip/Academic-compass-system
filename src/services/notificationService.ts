import {
  createNotificationRecord,
  getNotificationsByUserId,
  markNotificationRead,
} from "@/lib/firebaseData";
import { firebaseAuth } from "@/lib/firebase";

export const notificationService = {
  getMyNotifications: async () => {
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) return [];

    const notifications = await getNotificationsByUserId(uid);
    return notifications.sort((a, b) => {
      const left = new Date(String(b.createdAt || 0)).getTime();
      const right = new Date(String(a.createdAt || 0)).getTime();
      return left - right;
    });
  },

  create: async (data: {
    userId: string;
    title: string;
    message: string;
    type?: "success" | "error" | "warning" | "info";
    entityType?: string;
    entityId?: string | null;
  }) => {
    return createNotificationRecord({
      ...data,
      type: data.type || "info",
      entityType: data.entityType || null,
      entityId: data.entityId || null,
    });
  },

  markAsRead: async (id: string) => {
    await markNotificationRead(id);
    return { success: true };
  },
};
