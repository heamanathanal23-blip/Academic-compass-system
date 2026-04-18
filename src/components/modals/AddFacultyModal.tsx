import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { facultyService } from "@/services/facultyService";
import { departmentService } from "@/services/departmentService";
import { studentService } from "@/services/studentService";
import { invalidateAcademicData } from "@/lib/queryInvalidation";

interface FacultyRecord {
  _id?: string;
  id?: string;
  userId?: string;
  name?: string;
  email?: string;
  department?: string;
  workload?: string;
  facultyId?: string;
  subjects?: string[];
  assignedStudentIds?: string[];
  accessStatus?: string;
}

interface AddFacultyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  faculty?: FacultyRecord | null;
}

const emptyForm = {
  source: "new",
  requestUserId: "",
  name: "",
  email: "",
  facultyId: "",
  department: "",
  workload: "",
  subjects: "",
  assignedStudentIds: [] as string[],
  password: "faculty",
  accessStatus: "pending",
};

const generateEmail = (name: string): string => {
  const sanitized = name
    .toLowerCase()
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9.]/g, "");
  return `${sanitized}@academic-system.edu`;
};

export function AddFacultyModal({ open, onOpenChange, faculty }: AddFacultyModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEditMode = Boolean(faculty?._id || faculty?.id);
  const [formData, setFormData] = useState(emptyForm);

  const { data: departments = [] } = useQuery({
    queryKey: ["departments"],
    queryFn: () => departmentService.getDepartments(),
    enabled: open,
  });

  const { data: approvedStudents = [] } = useQuery({
    queryKey: ["students", "approved"],
    queryFn: () => studentService.getStudents({ approvedOnly: true }),
    enabled: open,
  });

  const { data: accessRequests = [] } = useQuery({
    queryKey: ["approvals", "approved-unlinked-faculty"],
    queryFn: () => facultyService.getUnlinkedApprovedRequests(),
    enabled: open && !isEditMode,
  });

  useEffect(() => {
    if (!open) return;

    if (faculty) {
      setFormData({
        source: "existing",
        requestUserId: String(faculty.userId || ""),
        name: faculty.name || "",
        email: faculty.email || "",
        facultyId: faculty.facultyId || "",
        department: faculty.department || "",
        workload: faculty.workload || "",
        subjects: Array.isArray(faculty.subjects) ? faculty.subjects.join(", ") : "",
        assignedStudentIds: Array.isArray(faculty.assignedStudentIds) ? faculty.assignedStudentIds.map(String) : [],
        password: "faculty",
        accessStatus: faculty.accessStatus || "pending",
      });
      return;
    }

    setFormData(emptyForm);
  }, [open, faculty]);

  const selectedRequest = useMemo(
    () => accessRequests.find((item: any) => String(item._id || item.id) === formData.requestUserId),
    [accessRequests, formData.requestUserId]
  );

  useEffect(() => {
    if (!selectedRequest || formData.source !== "existing") return;

    setFormData((prev) => ({
      ...prev,
      name: prev.name || String(selectedRequest.name || ""),
      email: prev.email || String(selectedRequest.email || ""),
      department: prev.department || String(selectedRequest.department || ""),
      accessStatus: "approved",
    }));
  }, [selectedRequest, formData.source]);

  const mutation = useMutation({
    mutationFn: async (payload: any) => {
      if (isEditMode && (faculty?._id || faculty?.id)) {
        return facultyService.update(String(faculty?._id || faculty?.id), payload);
      }
      return facultyService.create(payload);
    },
    onSuccess: () => {
      toast({
        title: isEditMode ? "Faculty updated" : "Faculty saved",
        description: isEditMode
          ? "Faculty record was updated successfully."
          : "Faculty record was created successfully.",
      });
      void invalidateAcademicData(queryClient);
      onOpenChange(false);
      setFormData(emptyForm);
    },
    onError: (error: any) => {
      toast({
        title: "Unable to save faculty",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.department) {
      toast({
        title: "Validation error",
        description: "Name and department are required.",
        variant: "destructive",
      });
      return;
    }

    const email = formData.email || generateEmail(formData.name);
    const assignedStudentNames = approvedStudents
      .filter((student: any) => formData.assignedStudentIds.includes(String(student._id || student.id)))
      .map((student: any) => student.name);

    mutation.mutate({
      userId: formData.source === "existing" ? formData.requestUserId || undefined : undefined,
      name: formData.name,
      email,
      facultyId: formData.facultyId || undefined,
      department: formData.department,
      workload: formData.workload,
      subjects: formData.subjects
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      assignedStudentIds: formData.assignedStudentIds,
      assignedStudentNames,
      password: formData.password,
      role: "faculty",
      status: formData.accessStatus,
    });
  };

  const toggleStudent = (studentId: string) => {
    setFormData((prev) => ({
      ...prev,
      assignedStudentIds: prev.assignedStudentIds.includes(studentId)
        ? prev.assignedStudentIds.filter((id) => id !== studentId)
        : [...prev.assignedStudentIds, studentId],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[620px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Edit Faculty" : "Add Faculty"}</DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Update department, workload, subjects, approved students, and access status."
              : "Create a faculty account directly or complete an approved faculty access request."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pr-2">
          {!isEditMode && accessRequests.length > 0 && (
            <>
              <div className="space-y-2">
                <Label>Record Source</Label>
                <Select
                  value={formData.source}
                  onValueChange={(value) =>
                    setFormData((prev) => ({
                      ...prev,
                      source: value,
                      requestUserId: "",
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">Create new login</SelectItem>
                    <SelectItem value="existing">Use approved access request</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.source === "existing" && (
                <div className="space-y-2">
                  <Label>Approved faculty request</Label>
                  <Select
                    value={formData.requestUserId}
                    onValueChange={(value) =>
                      setFormData((prev) => ({
                        ...prev,
                        requestUserId: value,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select approved faculty request" />
                    </SelectTrigger>
                    <SelectContent>
                      {accessRequests.map((request: any) => (
                        <SelectItem key={request._id} value={String(request._id || request.id)}>
                          {request.name} ({request.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    name: e.target.value,
                    email: prev.email || generateEmail(e.target.value),
                  }))
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Faculty ID</Label>
              <Input
                value={formData.facultyId}
                onChange={(e) => setFormData((prev) => ({ ...prev, facultyId: e.target.value }))}
                placeholder="Auto-generated if empty"
              />
            </div>
            <div className="space-y-2">
              <Label>Access Status</Label>
              <Select
                value={formData.accessStatus}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, accessStatus: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending approval</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Department</Label>
              <Select
                value={formData.department}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, department: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept: any) => (
                    <SelectItem key={dept._id} value={dept.name}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Work Allocation</Label>
              <Input
                value={formData.workload}
                onChange={(e) => setFormData((prev) => ({ ...prev, workload: e.target.value }))}
                placeholder="Advisor, mentoring, project supervision..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Subjects</Label>
            <Input
              value={formData.subjects}
              onChange={(e) => setFormData((prev) => ({ ...prev, subjects: e.target.value }))}
              placeholder="DSA, DBMS, Operating Systems"
            />
          </div>

          {!isEditMode && formData.source === "new" && (
            <div className="space-y-2">
              <Label>Initial Password</Label>
              <Input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Approved Students</Label>
            <div className="max-h-44 overflow-y-auto rounded-md border border-border p-3 space-y-2">
              {approvedStudents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No approved students available yet.</p>
              ) : (
                approvedStudents.map((student: any) => {
                  const studentId = String(student._id || student.id);
                  const checked = formData.assignedStudentIds.includes(studentId);

                  return (
                    <label key={studentId} className="flex items-center justify-between gap-3 text-sm">
                      <span>
                        {student.name} ({student.department || "No department"})
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStudent(studentId)}
                      />
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : isEditMode ? "Update Faculty" : "Save Faculty"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
