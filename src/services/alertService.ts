import { getAlerts, updateAlertRecord } from "@/lib/firebaseData";

export const alertService = {
  getAlerts: async (filters?: any) => {
    const alerts = await getAlerts();
    return alerts.filter((alert) => {
      if (filters?.faculty && alert.facultyId !== filters.faculty) return false;
      if (filters?.severity && alert.severity !== filters.severity) return false;
      return true;
    });
  },

  getAll: async (filters = {}) => {
    return alertService.getAlerts(filters);
  },

  getUnresolved: async () => {
    const alerts = await getAlerts();
    return alerts.filter((alert) => !alert.resolved);
  },

  getByStudent: async (studentId: string) => {
    const alerts = await getAlerts();
    return alerts.filter((alert) => alert.studentId === studentId);
  },

  resolve: async (alertId: string) => {
    await updateAlertRecord(alertId, {
      resolved: true,
      resolvedAt: new Date().toISOString(),
    });
    return { success: true };
  },
};
