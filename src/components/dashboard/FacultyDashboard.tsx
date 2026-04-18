import { Users, TrendingUp, CalendarCheck, AlertTriangle, ClipboardCheck } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useState } from "react";
import { useAuth } from "@/context";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { AiChatbot } from "@/components/dashboard/AiChatbot";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { analyticsService } from "@/services/analyticsService";
import { studentService } from "@/services/studentService";
import { invalidateAcademicData } from "@/lib/queryInvalidation";
import { useToast } from "@/hooks/use-toast";

interface FacultyDashboardData {
  faculty: {
    department?: string;
    workload?: string;
    subjects?: string[];
  };
  assignedStudents: Array<{
    _id: string;
    name: string;
    studentId?: string;
    gpa: number;
    attendance: number;
    riskLevel?: "low" | "medium" | "high";
  }>;
  totalAssignedStudents: number;
  avgGpa: number;
  avgAttendance: number;
  atRiskCount: number;
  workload?: string;
  subjects?: string[];
  interventions: Array<{ _id?: string; type?: string; status?: string }>;
}

export function FacultyDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [remarkTarget, setRemarkTarget] = useState<string>("");

  const { data: dashboard, isLoading } = useQuery<FacultyDashboardData>({
    queryKey: ["faculty", "dashboard", user?.id],
    queryFn: () => analyticsService.getFacultyDashboard(user?.id || ""),
    staleTime: 60000,
    enabled: !!user?.id,
  });

  const remarkMutation = useMutation({
    mutationFn: (studentId: string) =>
      studentService.addRemark(
        studentId,
        "Please review attendance, coursework progress, and meet faculty this week.",
        user?.name || "Faculty"
      ),
    onSuccess: async () => {
      toast({ title: "Remark sent", description: "The student and admin can now see the remark." });
      setRemarkTarget("");
      await invalidateAcademicData(queryClient);
    },
    onError: (error: any) => {
      toast({
        title: "Unable to send remark",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const students = dashboard?.assignedStudents || [];

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <h1 className="font-heading text-2xl font-bold text-foreground">Faculty Dashboard</h1>
        <p className="text-sm text-muted-foreground">Track approved allocated students, workload, and interventions</p>
      </motion.div>

      <motion.div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <KpiCard title="Assigned Students" value={dashboard?.totalAssignedStudents || 0} subtitle="Approved students" icon={Users} variant="primary" index={0} isLoading={isLoading} />
        <KpiCard title="Average GPA" value={dashboard?.avgGpa || 0} subtitle="Allocated students" icon={TrendingUp} variant="default" index={1} isLoading={isLoading} />
        <KpiCard title="Avg Attendance" value={`${dashboard?.avgAttendance || 0}%`} subtitle="Allocated students" icon={CalendarCheck} variant="default" index={2} isLoading={isLoading} />
        <KpiCard title="At-Risk Students" value={dashboard?.atRiskCount || 0} subtitle="Needs intervention" icon={AlertTriangle} variant="danger" index={3} isLoading={isLoading} />
      </motion.div>

      <motion.div className="grid grid-cols-1 gap-4 lg:grid-cols-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Faculty Allocation</CardTitle>
            <CardDescription>Department, workload, and subject allocation set by admin</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="text-muted-foreground">Department:</span> {dashboard?.faculty.department || "Not allocated"}</p>
            <p><span className="text-muted-foreground">Work Allocation:</span> {dashboard?.workload || "Not set"}</p>
            <p><span className="text-muted-foreground">Subjects:</span> {dashboard?.subjects?.join(", ") || "No subjects yet"}</p>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Intervention Work</CardTitle>
            <CardDescription>Planned and active interventions under your account</CardDescription>
          </CardHeader>
          <CardContent>
            {dashboard?.interventions && dashboard.interventions.length > 0 ? (
              <div className="space-y-2">
                {dashboard.interventions.slice(0, 5).map((intervention, index) => (
                  <div key={intervention._id || index} className="rounded-lg border border-border/50 p-3 text-sm">
                    <p className="font-medium">{intervention.type || "Intervention"}</p>
                    <p className="text-muted-foreground capitalize">{intervention.status || "planned"}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No interventions assigned yet.</p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.4 }}>
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>My Students</CardTitle>
            <CardDescription>Only approved students allocated to you are shown here</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-muted animate-pulse rounded" />
                ))}
              </div>
            ) : students.length > 0 ? (
              <div className="space-y-3">
                {students.slice(0, 10).map((student) => (
                  <div key={student._id} className="flex items-center justify-between rounded-lg border border-border/50 p-3">
                    <div>
                      <p className="font-medium text-sm">{student.name}</p>
                      <p className="text-xs text-muted-foreground">{student.studentId || student._id}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right text-xs">
                        <p>GPA: {student.gpa}</p>
                        <p>Attendance: {student.attendance}%</p>
                      </div>
                      <Button
                        size="sm"
                        variant={remarkTarget === student._id ? "default" : "outline"}
                        onClick={() => {
                          setRemarkTarget(student._id);
                          remarkMutation.mutate(student._id);
                        }}
                        disabled={remarkMutation.isPending}
                      >
                        <ClipboardCheck className="mr-2 h-4 w-4" />
                        Send Remark
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No approved students assigned yet.</p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55, duration: 0.4 }}>
        <AiChatbot />
      </motion.div>
    </div>
  );
}
