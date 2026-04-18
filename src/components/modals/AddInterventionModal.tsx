import { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { interventionService } from "@/services/interventionService";
import { studentService } from "@/services/studentService";

interface AddInterventionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddInterventionModal({
  open,
  onOpenChange,
}: AddInterventionModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    studentId: "",
    issue: "Low GPA",
    description: "",
    actionTaken: "Tutoring Arranged",
    actionDetails: "",
    followUpDate: "",
    notes: "",
  });

  const { data: students = [] } = useQuery({
    queryKey: ["students"],
    queryFn: () => studentService.getAll(),
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: (data) => interventionService.create(data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Intervention created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["interventions"] });
      onOpenChange(false);
      setFormData({
        studentId: "",
        issue: "Low GPA",
        description: "",
        actionTaken: "Tutoring Arranged",
        actionDetails: "",
        followUpDate: "",
        notes: "",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create intervention",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentId || !formData.description) {
      toast({
        title: "Validation Error",
        description: "Please fill in required fields",
        variant: "destructive",
      });
      return;
    }
    createMutation.mutate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>New Intervention</DialogTitle>
          <DialogDescription>Create a new intervention for a student</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Student *</Label>
            <Select
              value={formData.studentId}
              onValueChange={(value) =>
                setFormData((p) => ({ ...p, studentId: value }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select student" />
              </SelectTrigger>
              <SelectContent>
                {students.map((s: any) => (
                  <SelectItem key={s._id} value={s._id}>
                    {s.name} ({s.studentId})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Issue</Label>
            <Select
              value={formData.issue}
              onValueChange={(value) =>
                setFormData((p) => ({ ...p, issue: value }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Low GPA">Low GPA</SelectItem>
                <SelectItem value="Poor Attendance">Poor Attendance</SelectItem>
                <SelectItem value="Academic Struggle">Academic Struggle</SelectItem>
                <SelectItem value="Behavioral Issues">Behavioral Issues</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Description *</Label>
            <Textarea
              placeholder="Describe the issue..."
              value={formData.description}
              onChange={(e) =>
                setFormData((p) => ({ ...p, description: e.target.value }))
              }
            />
          </div>

          <div className="space-y-2">
            <Label>Action Taken</Label>
            <Select
              value={formData.actionTaken}
              onValueChange={(value) =>
                setFormData((p) => ({ ...p, actionTaken: value }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Tutoring Arranged">Tutoring Arranged</SelectItem>
                <SelectItem value="Counseling Session">Counseling Session</SelectItem>
                <SelectItem value="Study Plan">Study Plan</SelectItem>
                <SelectItem value="Mentorship">Mentorship</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Follow-up Date</Label>
            <Input
              type="date"
              value={formData.followUpDate}
              onChange={(e) =>
                setFormData((p) => ({ ...p, followUpDate: e.target.value }))
              }
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
