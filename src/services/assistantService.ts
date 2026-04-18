import { firebaseAuth } from "@/lib/firebase";
import { analyticsService } from "./analyticsService";
import { facultyService } from "./facultyService";
import { studentService } from "./studentService";
import { interventionService } from "./interventionService";
import { getUserById } from "@/lib/firebaseData";

type AssistantScope = "admin" | "faculty" | "student";

function normalizeQuery(query: string) {
  return query.trim().toLowerCase();
}

export const assistantService = {
  query: async (query: string, role?: AssistantScope) => {
    const normalized = normalizeQuery(query);
    const currentUid = firebaseAuth.currentUser?.uid || "";
    const userProfile = currentUid ? await getUserById(currentUid).catch(() => null) : null;
    const scope = role || (userProfile?.role as AssistantScope) || "student";

    if (scope === "student") {
      const dashboard = await analyticsService.getStudentDashboard(currentUid);

      if (normalized.includes("today") && normalized.includes("plan")) {
        return {
          answer: `Today's plan: attend your ${dashboard.courses[0]?.name || "scheduled classes"}, keep attendance above ${dashboard.attendance}%, and review the recommendation: ${dashboard.recommendations?.[0] || "stay consistent with your study routine"}.`,
        };
      }

      if (normalized.includes("time table") || normalized.includes("timetable") || normalized.includes("today class")) {
        const courseList = dashboard.courses.map((course) => course.name).join(", ");
        return {
          answer: courseList
            ? `Today's academic timetable is based on your allocated subjects: ${courseList}.`
            : "No faculty subject allocation has been set yet, so your timetable is not available.",
        };
      }

      if (normalized.includes("gpa")) {
        return {
          answer: `Your current GPA is ${dashboard.gpa} out of ${dashboard.maxGpa}. Your risk level is ${dashboard.risk}.`,
        };
      }

      if (normalized.includes("attendance")) {
        return {
          answer: `Your current attendance is ${dashboard.attendance}%. ${
            dashboard.attendance < 75
              ? "You should improve attendance this week to avoid higher risk."
              : "You are maintaining acceptable attendance."
          }`,
        };
      }

      if (normalized.includes("faculty") || normalized.includes("advisor")) {
        return {
          answer: dashboard.assignedFaculty
            ? `Your allocated faculty is ${dashboard.assignedFaculty.name} from ${dashboard.assignedFaculty.department}.`
            : "No faculty has been allocated to you yet.",
        };
      }

      return {
        answer:
          "You can ask about today's plan, your timetable, GPA, attendance, faculty allocation, risk level, or what to improve next.",
      };
    }

    if (scope === "faculty") {
      const dashboard = await analyticsService.getFacultyDashboard(currentUid);

      if (normalized.includes("today") && normalized.includes("plan")) {
        return {
          answer: `Today's plan: review ${dashboard.atRiskCount} at-risk students, follow up on ${dashboard.interventions.length} interventions, and monitor ${dashboard.totalAssignedStudents} assigned students.`,
        };
      }

      if (normalized.includes("what need improve") || normalized.includes("improve")) {
        return {
          answer:
            dashboard.atRiskCount > 0
              ? `${dashboard.atRiskCount} assigned students are at risk. Focus on attendance recovery, faculty remarks, and intervention follow-up.`
              : "Your assigned students are stable. Focus on maintaining attendance and GPA consistency.",
        };
      }

      if (normalized.includes("allocated student") || normalized.includes("my student")) {
        const names = dashboard.assignedStudents.slice(0, 8).map((student) => student.name).join(", ");
        return {
          answer: names
            ? `Your approved allocated students are: ${names}.`
            : "No approved students are allocated to you yet.",
        };
      }

      if (normalized.includes("department")) {
        return {
          answer: `You are currently allocated to ${dashboard.faculty.department || "no department"} with workload "${dashboard.workload || "not set"}".`,
        };
      }

      return {
        answer:
          "You can ask about today's plan, assigned students, department allocation, workload, at-risk students, GPA trends, or intervention workload.",
      };
    }

    const [adminSummary, departments] = await Promise.all([
      analyticsService.getAdminSummary(),
      analyticsService.getDepartmentPerformance(),
    ]);

    if (normalized.includes("today") && normalized.includes("plan")) {
      return {
        answer: `Today's admin plan: review ${adminSummary.pendingAccessRequests} access requests, monitor ${adminSummary.atRiskCount} at-risk students, and follow up on ${adminSummary.interventionsPlanned} planned interventions.`,
      };
    }

    if (normalized.includes("what need improve") || normalized.includes("improve")) {
      const weakest = [...departments].sort((a, b) => a.avgGpa - b.avgGpa)[0];
      return {
        answer: weakest
          ? `${weakest.department} needs the most improvement right now with average GPA ${weakest.avgGpa}.`
          : "Department comparison data is not available yet.",
      };
    }

    if (normalized.includes("department faculty allocated")) {
      const facultyList = await facultyService.getAll();
      const summary = facultyList
        .slice(0, 8)
        .map((faculty) => `${faculty.name} - ${faculty.department || "No department"}`)
        .join("; ");
      return {
        answer: summary || "No faculty allocation data is available yet.",
      };
    }

    if (normalized.includes("attendance")) {
      return {
        answer: `Average attendance across approved students is ${adminSummary.avgAttendance}%.`,
      };
    }

    return {
      answer:
        "You can ask about today's plan, access requests, department performance, attendance, at-risk students, faculty allocations, or improvement priorities.",
    };
  },
};
