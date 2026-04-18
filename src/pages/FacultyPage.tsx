import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useAuth } from "@/context";
import { facultyService } from "@/services/facultyService";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Trash2, Edit } from "lucide-react";
import { AddFacultyModal } from "@/components/modals/AddFacultyModal";
import { invalidateAcademicData } from "@/lib/queryInvalidation";
import { useToast } from "@/hooks/use-toast";

interface Faculty {
  _id?: string;
  id?: string;
  userId?: string;
  name: string;
  email: string;
  department: string;
  workload?: string;
  subjects?: string[];
  assignedStudents?: Array<{ name: string }>;
  accessStatus?: string;
}

const FacultyPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [addFacultyOpen, setAddFacultyOpen] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null);

  const { data: facultyList = [], isLoading } = useQuery<Faculty[]>({
    queryKey: ["faculty"],
    queryFn: () => facultyService.getAll(),
    staleTime: 60000,
  });

  const deleteMutation = useMutation({
    mutationFn: (facultyId: string) => facultyService.delete(facultyId),
    onSuccess: async () => {
      toast({ title: "Faculty removed", description: "The faculty record was deleted." });
      await invalidateAcademicData(queryClient);
    },
    onError: (error: any) => {
      toast({
        title: "Unable to delete faculty",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const filtered = facultyList.filter((member) => {
    const facultyId = member._id || member.id || "";
    const haystack = `${member.name} ${member.department} ${facultyId}`.toLowerCase();
    return haystack.includes(search.toLowerCase());
  });

  const isAdminOrFaculty = user?.role === "admin" || user?.role === "faculty";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.4 }}
      className="space-y-6"
    >
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">Faculty Management</h1>
        <p className="text-sm text-muted-foreground">
          Manage faculty departments, workloads, subjects, and approved student allocations.
        </p>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Faculty Directory</CardTitle>
              <CardDescription>Real faculty records backed by approved access and allocations</CardDescription>
            </div>
            {isAdminOrFaculty && (
              <Button size="sm" className="gap-2" onClick={() => setAddFacultyOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Faculty
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name, department, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-secondary border-border/50"
            />
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-muted animate-pulse rounded" />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">ID</th>
                    <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">Name</th>
                    <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">Department</th>
                    <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground hidden lg:table-cell">Subjects</th>
                    <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground hidden md:table-cell">Work Allocation</th>
                    <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground hidden md:table-cell">Access</th>
                    {isAdminOrFaculty && <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((member, i) => (
                    <motion.tr
                      key={member._id || member.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.04 }}
                      className="border-b border-border/30 hover:bg-secondary/50 transition-colors"
                    >
                      <td className="py-3 font-mono text-xs text-muted-foreground">{member._id || member.id}</td>
                      <td className="py-3">
                        <div>
                          <p className="font-medium text-foreground">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </td>
                      <td className="py-3 text-muted-foreground">{member.department || "Not assigned"}</td>
                      <td className="py-3 text-muted-foreground hidden lg:table-cell">
                        {Array.isArray(member.subjects) && member.subjects.length > 0
                          ? member.subjects.join(", ")
                          : "No subjects"}
                      </td>
                      <td className="py-3 text-muted-foreground hidden md:table-cell">{member.workload || "Not set"}</td>
                      <td className="py-3 text-muted-foreground hidden md:table-cell capitalize">{member.accessStatus || "pending"}</td>
                      {isAdminOrFaculty && (
                        <td className="py-3 flex gap-2">
                          <button className="p-1 hover:bg-secondary rounded" onClick={() => setEditingFaculty(member)}>
                            <Edit className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                          </button>
                          <button
                            className="p-1 hover:bg-secondary rounded"
                            onClick={() => {
                              const facultyId = String(member._id || member.id || "");
                              if (facultyId && confirm("Are you sure you want to remove this faculty member?")) {
                                deleteMutation.mutate(facultyId);
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive/70 hover:text-destructive" />
                          </button>
                        </td>
                      )}
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>No faculty members found</p>
            </div>
          )}
        </CardContent>
      </Card>

      <AddFacultyModal open={addFacultyOpen} onOpenChange={setAddFacultyOpen} />
      <AddFacultyModal
        open={Boolean(editingFaculty)}
        onOpenChange={(open) => {
          if (!open) setEditingFaculty(null);
        }}
        faculty={editingFaculty}
      />
    </motion.div>
  );
};

export default FacultyPage;
