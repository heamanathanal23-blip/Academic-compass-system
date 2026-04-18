import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useAuth } from "@/context";
import { approvalService } from "@/services/approvalService";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PendingRequest {
  _id: string;
  name: string;
  email: string;
  role: string;
  department?: string;
  createdAt: string;
  status: string;
}

const ApprovalManagementPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch pending requests
  const { data: pendingRequests = [], isLoading, refetch } = useQuery<PendingRequest[]>({
    queryKey: ["approvals", "pending"],
    queryFn: () => approvalService.getPendingRequests(),
    staleTime: 30000,
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: (userId: string) => approvalService.approveRequest(userId),
    onSuccess: (data) => {
      toast({
        title: "Success",
        description: `${data.user.role.charAt(0).toUpperCase() + data.user.role.slice(1)} approved successfully`,
      });
      queryClient.invalidateQueries({ queryKey: ["approvals"] });
      refetch();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to approve request",
        variant: "destructive",
      });
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: (userId: string) => approvalService.rejectRequest(userId, ""),
    onSuccess: (data) => {
      toast({
        title: "Rejected",
        description: `${data.user.role.charAt(0).toUpperCase() + data.user.role.slice(1)} request rejected`,
      });
      queryClient.invalidateQueries({ queryKey: ["approvals"] });
      refetch();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reject request",
        variant: "destructive",
      });
    },
  });

  if (user?.role !== "admin") {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Access restricted to admins only</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.4 }}
      className="space-y-6"
    >
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">Access Requests</h1>
        <p className="text-sm text-muted-foreground">
          Approve or reject pending access requests from students and faculty
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Pending Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{pendingRequests.length}</div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {pendingRequests.filter(r => r.role === "student").length}
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Faculty</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {pendingRequests.filter(r => r.role === "faculty").length}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Pending Access Requests</CardTitle>
          <CardDescription>Review and approve/reject requests</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-24 bg-muted animate-pulse rounded" />
              ))}
            </div>
          ) : pendingRequests.length > 0 ? (
            <div className="space-y-4">
              {pendingRequests.map((request) => (
                <motion.div
                  key={request._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="border border-border/50 rounded-lg p-4 flex items-center justify-between"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-foreground">{request.name}</h3>
                      <Badge
                        variant="outline"
                        className="capitalize"
                      >
                        {request.role}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="gap-1"
                      >
                        <Clock className="h-3 w-3" />
                        Pending
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-1">{request.email}</p>
                    {request.department && (
                      <p className="text-xs text-muted-foreground">
                        Department: {request.department}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Requested: {new Date(request.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="default"
                      className="gap-2"
                      onClick={() => approveMutation.mutate(request._id)}
                      disabled={approveMutation.isPending}
                    >
                      <CheckCircle className="h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="gap-2"
                      onClick={() => rejectMutation.mutate(request._id)}
                      disabled={rejectMutation.isPending}
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No pending requests</p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default ApprovalManagementPage;
