import { TrendingUp, CalendarCheck, AlertTriangle, Zap, BookOpen } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useAuth } from "@/context";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { AiChatbot } from "@/components/dashboard/AiChatbot";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { analyticsService } from "@/services/analyticsService";

interface StudentDashboardData {
  gpa: number;
  maxGpa?: number;
  attendance: number;
  risk: "low" | "medium" | "high";
  coursesEnrolled: number;
  department?: string;
  semester?: number;
  assignedFaculty?: {
    name: string;
    email: string;
    department: string;
    workload?: string;
  } | null;
  remarks?: Array<{ text: string; createdAt: string; createdBy: string }>;
  courses?: Array<{
    name: string;
    grade?: string;
    progress: number;
  }>;
  recommendations?: string[];
}

export function StudentDashboard() {
  const { user } = useAuth();

  const { data: studentData, isLoading: studentLoading } = useQuery<StudentDashboardData>({
    queryKey: ["student", "dashboard", user?.id],
    queryFn: () => analyticsService.getStudentDashboard(user?.id || ""),
    staleTime: 60000,
    enabled: !!user?.id,
  });

  const calculateEngagementScore = () => {
    if (!studentData) return 0;
    const attendanceScore = Math.min((studentData.attendance || 0) / 100 * 40, 40);
    const gpaScore = Math.min((studentData.gpa || 0) / (studentData.maxGpa || 10) * 40, 40);
    const activityScore = Math.min((studentData.coursesEnrolled || 0) / 6 * 20, 20);
    return Math.round(attendanceScore + gpaScore + activityScore);
  };

  const engagementScore = calculateEngagementScore();

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <h1 className="font-heading text-2xl font-bold text-foreground">My Dashboard</h1>
        <p className="text-sm text-muted-foreground">Your academic progress, faculty allocation, and support updates</p>
      </motion.div>

      <motion.div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <KpiCard
          title="Current GPA"
          value={`${studentData?.gpa || 0}/${studentData?.maxGpa || 10}`}
          subtitle="Your cumulative GPA"
          icon={TrendingUp}
          variant="primary"
          index={0}
          isLoading={studentLoading}
        />
        <KpiCard
          title="Attendance"
          value={`${studentData?.attendance || 0}%`}
          subtitle="Current semester"
          icon={CalendarCheck}
          variant="default"
          index={1}
          isLoading={studentLoading}
        />
        <KpiCard
          title="Risk Status"
          value={studentData?.risk ? studentData.risk.toUpperCase() : "N/A"}
          subtitle="Academic risk level"
          icon={AlertTriangle}
          variant={studentData?.risk === "high" ? "danger" : studentData?.risk === "medium" ? "warning" : "default"}
          index={2}
          isLoading={studentLoading}
        />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.4 }}>
        <Card className="glass-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-yellow-500" />
                  Engagement Score
                </CardTitle>
                <CardDescription>Based on attendance, GPA, and allocated subjects</CardDescription>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold">{engagementScore}</p>
                <p className="text-xs text-muted-foreground">out of 100</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="mb-2 flex justify-between">
                <span className="text-sm font-medium">Overall Engagement</span>
                <span className="text-xs text-muted-foreground">{engagementScore}%</span>
              </div>
              <Progress value={engagementScore} className="h-2" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Department</p>
                <p className="text-sm font-semibold">{studentData?.department || "N/A"}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Semester</p>
                <p className="text-lg font-semibold">{studentData?.semester || "N/A"}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Subjects</p>
                <p className="text-lg font-semibold">{studentData?.coursesEnrolled || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div className="grid grid-cols-1 gap-4 lg:grid-cols-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45, duration: 0.4 }}>
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Allocated Faculty</CardTitle>
            <CardDescription>Your current mentor or advisor details</CardDescription>
          </CardHeader>
          <CardContent>
            {studentData?.assignedFaculty ? (
              <div className="space-y-2 text-sm">
                <p><span className="text-muted-foreground">Name:</span> {studentData.assignedFaculty.name}</p>
                <p><span className="text-muted-foreground">Email:</span> {studentData.assignedFaculty.email}</p>
                <p><span className="text-muted-foreground">Department:</span> {studentData.assignedFaculty.department}</p>
                <p><span className="text-muted-foreground">Workload:</span> {studentData.assignedFaculty.workload || "Not shared yet"}</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No faculty has been allocated to you yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Recommendations</CardTitle>
            <CardDescription>Role-based suggestions from your latest academic data</CardDescription>
          </CardHeader>
          <CardContent>
            {studentData?.recommendations && studentData.recommendations.length > 0 ? (
              <ul className="space-y-2">
                {studentData.recommendations.map((recommendation, index) => (
                  <li key={index} className="text-sm">{recommendation}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No recommendations available right now.</p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, duration: 0.4 }}>
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Academic Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {studentLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 bg-muted animate-pulse rounded" />
                ))}
              </div>
            ) : studentData?.courses && studentData.courses.length > 0 ? (
              <div className="space-y-4">
                {studentData.courses.map((course, idx) => (
                  <div key={idx} className="rounded-lg border border-border/50 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="font-medium text-sm">{course.name}</p>
                      <span className="rounded bg-primary/20 px-2 py-1 text-xs text-primary">{course.grade || "In Progress"}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className="h-full bg-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${course.progress || 0}%` }}
                        transition={{ delay: 0.5 + idx * 0.1, duration: 0.8 }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{course.progress || 0}% complete</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No subject allocation is available yet.</p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {studentData?.remarks && studentData.remarks.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65, duration: 0.4 }}>
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Faculty Remarks</CardTitle>
              <CardDescription>Recent remarks sent to you by faculty or admin</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {studentData.remarks.slice(-5).reverse().map((remark, index) => (
                <div key={`${remark.createdAt}-${index}`} className="rounded-lg border border-border/50 p-3">
                  <p className="text-sm">{remark.text}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {remark.createdBy} on {new Date(remark.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75, duration: 0.4 }}>
        <AiChatbot />
      </motion.div>
    </div>
  );
}
