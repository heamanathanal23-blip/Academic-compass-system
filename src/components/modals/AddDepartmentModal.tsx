import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { departmentService } from "@/services/departmentService";
import { invalidateAcademicData } from "@/lib/queryInvalidation";

interface DepartmentRecord {
  _id?: string;
  id?: string;
  name?: string;
  code?: string;
  description?: string;
}

interface AddDepartmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  department?: DepartmentRecord | null;
}

const emptyForm = {
  name: "",
  code: "",
  description: "",
};

export function AddDepartmentModal({
  open,
  onOpenChange,
  department,
}: AddDepartmentModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState(emptyForm);
  const isEditMode = Boolean(department?._id || department?.id);

  useEffect(() => {
    if (!open) return;

    if (department) {
      setFormData({
        name: department.name || "",
        code: department.code || "",
        description: department.description || "",
      });
      return;
    }

    setFormData(emptyForm);
  }, [open, department]);

  const mutation = useMutation({
    mutationFn: (data: typeof emptyForm) => {
      if (isEditMode && (department?._id || department?.id)) {
        return departmentService.updateDepartment(String(department?._id || department?.id), data);
      }
      return departmentService.createDepartment(data);
    },
    onSuccess: () => {
      toast({
        title: isEditMode ? "Department updated" : "Department created",
        description: isEditMode
          ? "Department details were updated successfully."
          : "Department was created successfully.",
      });
      void invalidateAcademicData(queryClient);
      onOpenChange(false);
      setFormData(emptyForm);
    },
    onError: (error: any) => {
      toast({
        title: "Unable to save department",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.code) {
      toast({
        title: "Validation error",
        description: "Department name and code are required.",
        variant: "destructive",
      });
      return;
    }

    mutation.mutate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Edit Department" : "Add Department"}</DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Update department details and propagate changes through the system."
              : "Create a new academic department."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Department Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="code">Department Code</Label>
            <Input
              id="code"
              value={formData.code}
              maxLength={10}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : isEditMode ? "Update Department" : "Create Department"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
