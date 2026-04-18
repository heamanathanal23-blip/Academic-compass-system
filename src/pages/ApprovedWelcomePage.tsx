import { useState, useEffect } from "react";
import { useAuth } from "@/context";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Copy, Check, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { AddStudentModal } from "@/components/modals/AddStudentModal";
import { AddFacultyModal } from "@/components/modals/AddFacultyModal";

const ApprovedWelcomePage = () => {
  const { user, logout, markApprovalSeen } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [addFacultyOpen, setAddFacultyOpen] = useState(false);

  // Auto-open Add Student modal on first approval
  useEffect(() => {
    if (user?.role === 'admin') {
      // Admins can manage students/faculty
    }
  }, [user]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({
      title: "Copied",
      description: `${label} copied to clipboard`,
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleContinue = () => {
    markApprovalSeen();
    navigate("/");
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-green-500 rounded-full opacity-20 blur-lg"></div>
              <div className="h-16 w-16 bg-green-500 rounded-full flex items-center justify-center relative">
                <span className="text-2xl">✅</span>
              </div>
            </div>
          </div>
          <CardTitle className="text-2xl">Account Approved!</CardTitle>
          <CardDescription>
            Your account has been approved by an admin. You now have full system access.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Account Details */}
          <div className="bg-muted rounded-lg p-4">
            <h3 className="font-semibold mb-3">Your Account Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Name:</span>
                <span className="font-medium">{user?.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Email:</span>
                <div className="flex gap-2 items-center">
                  <span className="font-medium font-mono">{user?.email}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(user?.email || "", "Email")}
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Role:</span>
                <Badge className="capitalize">{user?.role}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Status:</span>
                <Badge className="bg-green-500/20 text-green-700 dark:text-green-300">Approved</Badge>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div>
            <h3 className="font-semibold mb-3">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2">
              {user?.role === 'admin' && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setAddStudentOpen(true)}
                    className="gap-2"
                  >
                    ➕ Add Student
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setAddFacultyOpen(true)}
                    className="gap-2"
                  >
                    ➕ Add Faculty
                  </Button>
                </>
              )}
              {user?.role === 'faculty' && (
                <Button
                  variant="outline"
                  onClick={() => setAddStudentOpen(true)}
                  className="gap-2"
                >
                  ➕ Add Student
                </Button>
              )}
            </div>
          </div>

          {/* Info Message */}
          <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/30 rounded-lg p-4">
            <p className="text-sm text-blue-900 dark:text-blue-300">
              <strong>Welcome to Academic Compass!</strong> You can now access all features available to your role. 
              When you add new students or faculty, they'll receive login credentials via notification and will need admin approval before accessing the system.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button onClick={handleContinue} className="flex-1">
              Continue to Dashboard
            </Button>
            <Button onClick={() => void handleLogout()} variant="outline" className="gap-2">
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Modals */}
      <AddStudentModal open={addStudentOpen} onOpenChange={setAddStudentOpen} />
      <AddFacultyModal open={addFacultyOpen} onOpenChange={setAddFacultyOpen} />
    </div>
  );
};

export default ApprovedWelcomePage;
