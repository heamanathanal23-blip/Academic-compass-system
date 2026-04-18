import { useAuth } from "@/context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

const PendingApprovalPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-yellow-500 rounded-full opacity-20 blur-lg"></div>
              <Clock className="h-16 w-16 text-yellow-600 relative" />
            </div>
          </div>
          <CardTitle className="text-2xl">Account Pending Approval</CardTitle>
          <CardDescription>
            Welcome! Your account is awaiting admin approval
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 rounded-lg p-4">
            <h3 className="font-semibold text-amber-950 dark:text-amber-200 mb-2">
              What's Next?
            </h3>
            <ul className="space-y-2 text-sm text-amber-900 dark:text-amber-300">
              <li className="flex gap-2">
                <span className="text-amber-600">✓</span>
                <span>Your account has been created successfully</span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-600">⏳</span>
                <span>An admin will review and approve your account</span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-600">📧</span>
                <span>You'll receive an email notification once approved</span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-600">🔓</span>
                <span>After approval, you can access all system features</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2">Account Details</h4>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Name:</span>
                <span className="font-medium">{user?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Email:</span>
                <span className="font-medium">{user?.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Role:</span>
                <span className="font-medium capitalize">{user?.role}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status:</span>
                <span className="font-medium text-yellow-600 dark:text-yellow-400">
                  {user?.status === 'pending' ? 'Pending Approval' : user?.status}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/30 rounded-lg p-4">
            <p className="text-sm text-blue-900 dark:text-blue-300">
              <strong>Tip:</strong> You can log back in at any time to check your approval status. 
              Your account will be automatically approved once the admin reviews your request.
            </p>
          </div>

          <Button
            onClick={() => void handleLogout()}
            className="w-full gap-2"
            variant="outline"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>

          <div className="text-center text-xs text-muted-foreground">
            <p>Account created on {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'today'}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PendingApprovalPage;
