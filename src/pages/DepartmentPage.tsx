import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useAuth } from "@/context";
import { departmentService } from "@/services/departmentService";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, TrendingDown, Briefcase, Plus, Edit } from "lucide-react";
import { AddDepartmentModal } from "@/components/modals/AddDepartmentModal";

const DepartmentPage = () => {
  const { user } = useAuth();
  const [addDeptOpen, setAddDeptOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<any | null>(null);

  const { data: departments = [], isLoading } = useQuery({
    queryKey: ["departments"],
    queryFn: () => departmentService.getDepartments(),
    staleTime: 60000,
  });

  const isAdmin = user?.role === "admin";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.4 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Departments</h1>
          <p className="text-sm text-muted-foreground">View and edit department performance and allocation statistics</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setAddDeptOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Department
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 bg-muted animate-pulse rounded" />
          ))}
        </div>
      ) : departments.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {departments.map((dept: any, i: number) => (
            <motion.div
              key={dept._id || dept.id || dept.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <Card className="glass-card">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">{dept.name}</CardTitle>
                      <CardDescription>{dept.code}</CardDescription>
                    </div>
                    {isAdmin && (
                      <Button variant="ghost" size="icon" onClick={() => setEditingDepartment(dept)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Students</p>
                      <p className="text-2xl font-bold flex items-center gap-2">
                        <Users className="h-5 w-5 text-cyan-500" />
                        {dept.totalStudents || 0}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Faculty</p>
                      <p className="text-2xl font-bold flex items-center gap-2">
                        <Briefcase className="h-5 w-5 text-violet-500" />
                        {dept.totalFaculty || 0}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Avg GPA</p>
                      <p className="text-2xl font-bold">{(dept.averageGPA || 0).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Attendance</p>
                      <p className="text-2xl font-bold">{dept.averageAttendance || 0}%</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">At Risk</p>
                      <p className="text-2xl font-bold flex items-center gap-2 text-destructive">
                        <TrendingDown className="h-5 w-5" />
                        {dept.riskStudentCount || 0}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No departments available</p>
        </div>
      )}

      <AddDepartmentModal open={addDeptOpen} onOpenChange={setAddDeptOpen} />
      <AddDepartmentModal
        open={Boolean(editingDepartment)}
        onOpenChange={(open) => {
          if (!open) setEditingDepartment(null);
        }}
        department={editingDepartment}
      />
    </motion.div>
  );
};

export default DepartmentPage;
