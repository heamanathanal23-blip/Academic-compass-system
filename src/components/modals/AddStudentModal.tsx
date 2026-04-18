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
import { studentService } from "@/services/studentService";
import { departmentService } from "@/services/departmentService";
import { facultyService } from "@/services/facultyService";
import { invalidateAcademicData } from "@/lib/queryInvalidation";

interface StudentRecord {
  _id?: string;
  id?: string;
  userId?: string;
  name?: string;
  email?: string;
  studentId?: string;
  department?: string;
  semester?: number;
  gpa?: number;
  maxGpa?: number;
  attendance?: number;
  enrollmentYear?: number;
  advisorId?: string | null;
  assignedFacultyName?: string | null;
  accessStatus?: string;
}

interface AddStudentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student?: StudentRecord | null;
}

const emptyForm = {
  source: "new",
  requestUserId: "",
  name: "",
  email: "",
  studentId: "",
  department: "",
  semester: "1",
  gpa: "0",
  maxGpa: "10",
  attendance: "0",
  enrollmentYear: new Date().getFullYear().toString(),
  password: "student",
  advisorId: "none",
  accessStatus: "pending",
};

const generateEmail = (name: string): string => {
  const sanitized = name
    .toLowerCase()
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9.]/g, "");
  return `${sanitized}@student-system.edu`;
};

export function AddStudentModal({ open, onOpenChange, student }: AddStudentModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEditMode = Boolean(student?._id || student?.id);
  const [formData, setFormData] = useState(emptyForm);

  const { data: departments = [] } = useQuery({
    queryKey: ["departments"],
    queryFn: () => departmentService.getDepartments(),
    enabled: open,
  });

  const { data: facultyList = [] } = useQuery({
    queryKey: ["faculty", "approved"],
    queryFn: () => facultyService.getAll({ approvedOnly: true }),
    enabled: open,
  });

  const { data: accessRequests = [] } = useQuery({
    queryKey: ["approvals", "approved-unlinked-students"],
    queryFn: () => studentService.getUnlinkedApprovedRequests(),
    enabled: open && !isEditMode,
  });

  useEffect(() => {
    if (!open) return;

    if (student) {
      setFormData({
        source: "existing",
        requestUserId: String(student.userId || ""),
        name: student.name || "",
        email: student.email || "",
        studentId: student.studentId || "",
        department: student.department || "",
        semester: String(student.semester || 1),
        gpa: String(student.gpa ?? 0),
        maxGpa: String(student.maxGpa ?? 10),
        attendance: String(student.attendance ?? 0),
        enrollmentYear: String(student.enrollmentYear || new Date().getFullYear()),
        password: "student",
        advisorId: student.advisorId ? String(student.advisorId) : "none",
        accessStatus: student.accessStatus || "pending",
      });
      return;
    }

    setFormData(emptyForm);
  }, [open, student]);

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
      if (isEditMode && (student?._id || student?.id)) {
        return studentService.update(String(student?._id || student?.id), payload);
      }
      return studentService.create(payload);
    },
    onSuccess: () => {
      toast({
        title: isEditMode ? "Student updated" : "Student saved",
        description: isEditMode
          ? "Student details were updated successfully."
          : "Student record was created successfully.",
      });
      void invalidateAcademicData(queryClient);
      onOpenChange(false);
      setFormData(emptyForm);
    },
    onError: (error: any) => {
      toast({
        title: "Unable to save student",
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
    const assignedFaculty = facultyList.find(
      (member: any) => String(member.userId) === formData.advisorId
    );

    mutation.mutate({
      userId: formData.source === "existing" ? formData.requestUserId || undefined : undefined,
      name: formData.name,
      email,
      studentId: formData.studentId || undefined,
      department: formData.department,
      semester: Number(formData.semester || 1),
      gpa: Number(formData.gpa || 0),
      maxGpa: Number(formData.maxGpa || 10),
      attendance: Number(formData.attendance || 0),
      enrollmentYear: Number(formData.enrollmentYear || new Date().getFullYear()),
      password: formData.password,
      role: "student",
      status: formData.accessStatus,
      advisorId: formData.advisorId === "none" ? null : formData.advisorId,
      assignedFacultyName: assignedFaculty?.name || null,
    });
  };

  const handleNameChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      name: value,
      email: prev.email || generateEmail(value),
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Edit Student" : "Add Student"}</DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Update student profile, faculty allocation, and access status."
              : "Create a student directly or complete an approved access request."}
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
                  <Label>Approved student request</Label>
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
                      <SelectValue placeholder="Select approved student request" />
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

          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleNameChange(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="studentId">Student ID</Label>
              <Input
                id="studentId"
                value={formData.studentId}
                onChange={(e) => setFormData((prev) => ({ ...prev, studentId: e.target.value }))}
                placeholder="Auto-generated if empty"
              />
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
              <Label>Allocated Faculty</Label>
              <Select
                value={formData.advisorId}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, advisorId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Assign faculty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No faculty yet</SelectItem>
                  {facultyList.map((faculty: any) => (
                    <SelectItem key={faculty._id} value={String(faculty.userId)}>
                      {faculty.name} ({faculty.department || "No department"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="space-y-2">
              <Label>Semester</Label>
              <Input
                type="number"
                min="1"
                max="8"
                value={formData.semester}
                onChange={(e) => setFormData((prev) => ({ ...prev, semester: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>GPA</Label>
              <Input
                type="number"
                min="0"
                max={formData.maxGpa}
                step="0.01"
                value={formData.gpa}
                onChange={(e) => setFormData((prev) => ({ ...prev, gpa: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Max GPA</Label>
              <Input
                type="number"
                min="1"
                max="10"
                step="0.01"
                value={formData.maxGpa}
                onChange={(e) => setFormData((prev) => ({ ...prev, maxGpa: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Attendance</Label>
              <Input
                type="number"
                min="0"
                max="100"
                value={formData.attendance}
                onChange={(e) => setFormData((prev) => ({ ...prev, attendance: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Enrollment Year</Label>
              <Input
                type="number"
                value={formData.enrollmentYear}
                onChange={(e) => setFormData((prev) => ({ ...prev, enrollmentYear: e.target.value }))}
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

          {!isEditMode && formData.source === "new" && (
            <div className="space-y-2">
              <Label htmlFor="password">Initial Password</Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
              />
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : isEditMode ? "Update Student" : "Save Student"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
