import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GraduationCap } from 'lucide-react';
import { authService } from '@/services/authService';

const GoogleIcon = () => (
  <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24">
    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6.1-2.8-6.1-6.2s2.8-6.2 6.1-6.2c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 2.9 14.6 2 12 2 6.9 2 2.8 6.2 2.8 11.8S6.9 21.5 12 21.5c6.1 0 9.1-4.3 9.1-6.6 0-.4 0-.7-.1-1H12Z" />
    <path fill="#34A853" d="M3.8 7.3l3.2 2.3c.9-2 2.8-3.4 5-3.4 1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 2.9 14.6 2 12 2 8.4 2 5.2 4.1 3.8 7.3Z" />
    <path fill="#FBBC05" d="M12 21.5c2.5 0 4.7-.8 6.3-2.3l-3-2.4c-.8.6-1.9 1.1-3.3 1.1-3.9 0-5.3-2.6-5.5-3.9l-3.2 2.5C4.6 19.2 8 21.5 12 21.5Z" />
    <path fill="#4285F4" d="M21.1 13.9c.1-.3.1-.7.1-1.1s0-.8-.1-1.1H12v3.9h5.5c-.3 1.4-1.1 2.5-2.2 3.2l3 2.4c1.8-1.7 2.8-4.2 2.8-7.3Z" />
  </svg>
);

function AuthDivider() {
  return (
    <div className="relative py-2">
      <div className="absolute inset-0 flex items-center">
        <span className="w-full border-t border-border" />
      </div>
      <div className="relative flex justify-center text-xs uppercase">
        <span className="bg-background px-2 text-muted-foreground">or continue with</span>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, loginWithGoogle, register, registerWithGoogle } = useAuth();
  const [activeTab, setActiveTab] = useState('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginRole, setLoginRole] = useState<'admin' | 'faculty' | 'student'>('student');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [signupRole, setSignupRole] = useState('student');
  const [signupDepartment, setSignupDepartment] = useState('Computer Science');
  const [signupError, setSignupError] = useState('');
  const [signupSuccess, setSignupSuccess] = useState('');
  const [signupLoading, setSignupLoading] = useState(false);
  const [emailCheckMessage, setEmailCheckMessage] = useState('');
  const [googleLoading, setGoogleLoading] = useState<'login' | 'signup' | null>(null);

  const roleHelpText = {
    admin: "Use admin login only for system-wide management and approvals.",
    faculty: "Faculty login gives access to allocated students, interventions, and workload.",
    student: "Student login gives access only after admin approval and role setup.",
  } as const;

  const handleEmailCheck = async (email: string) => {
    if (!email.trim()) {
      setEmailCheckMessage('');
      return;
    }

    try {
      const result = await authService.checkEmail(email);
      if (result.exists) {
        setEmailCheckMessage('Email already registered. Please sign in below.');
        setLoginEmail(email);
        setTimeout(() => {
          setActiveTab('login');
        }, 1500);
      } else {
        setEmailCheckMessage('');
      }
    } catch (error) {
      console.error('Error checking email:', error);
      setEmailCheckMessage('');
    }
  };

  const handleSignupEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const email = e.target.value;
    setSignupEmail(email);
    void handleEmailCheck(email);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      await login(loginEmail, loginPassword, loginRole);
      navigate('/');
    } catch (err: any) {
      setLoginError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoginError('');
    setGoogleLoading('login');

    try {
      await loginWithGoogle({
        role: loginRole,
        department: signupDepartment,
      });
      navigate('/');
    } catch (err: any) {
      setLoginError(err.message || 'Google sign-in failed. Please try again.');
    } finally {
      setGoogleLoading(null);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');
    setSignupSuccess('');
    setSignupLoading(true);

    if (!signupName.trim()) {
      setSignupError('Name is required');
      setSignupLoading(false);
      return;
    }
    if (!signupEmail.trim()) {
      setSignupError('Email is required');
      setSignupLoading(false);
      return;
    }
    if (signupPassword.length < 6) {
      setSignupError('Password must be at least 6 characters');
      setSignupLoading(false);
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      setSignupError('Passwords do not match');
      setSignupLoading(false);
      return;
    }

    try {
      await register({
        name: signupName,
        email: signupEmail,
        password: signupPassword,
        role: signupRole,
        department: signupDepartment,
      });
      setSignupSuccess('Registration successful! Logging you in...');
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (err: any) {
      setSignupError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSignupLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setSignupError('');
    setSignupSuccess('');
    setGoogleLoading('signup');

    try {
      await registerWithGoogle({
        name: signupName,
        role: signupRole,
        department: signupDepartment,
      });
      setSignupSuccess('Google account connected successfully! Redirecting...');
      setTimeout(() => {
        navigate('/');
      }, 1200);
    } catch (err: any) {
      setSignupError(err.message || 'Google sign-up failed. Please try again.');
    } finally {
      setGoogleLoading(null);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="rounded-lg bg-primary/15 p-3">
              <GraduationCap className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl">Academic Compass</CardTitle>
          <CardDescription>Student Analytics & Support Platform</CardDescription>
        </CardHeader>

        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                {loginError && (
                  <div className="p-3 bg-destructive/20 border border-destructive text-destructive rounded-md text-sm">
                    {loginError}
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium mb-2 block">Email</label>
                  <Input
                    type="email"
                    placeholder="your@email.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Role</label>
                  <select
                    value={loginRole}
                    onChange={(e) => setLoginRole(e.target.value as 'admin' | 'faculty' | 'student')}
                    className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="admin">Admin</option>
                  </select>
                  <p className="mt-2 text-xs text-muted-foreground">{roleHelpText[loginRole]}</p>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Password</label>
                  <Input
                    type="password"
                    placeholder="........"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-md text-xs text-muted-foreground space-y-1">
                  <div className="font-semibold text-foreground">Firebase Setup:</div>
                  <div>Create the first admin account from the Sign Up tab.</div>
                  <div>After that, approve student and faculty users from the Approvals page.</div>
                </div>

                <Button type="submit" className="w-full" disabled={loginLoading || googleLoading !== null}>
                  {loginLoading ? 'Signing in...' : 'Sign In'}
                </Button>

                <AuthDivider />

                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => void handleGoogleLogin()}
                  disabled={googleLoading !== null || loginLoading}
                >
                  <GoogleIcon />
                  {googleLoading === 'login' ? 'Connecting Google...' : 'Sign In with Google'}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignup} className="space-y-4">
                {signupError && (
                  <div className="p-3 bg-destructive/20 border border-destructive text-destructive rounded-md text-sm">
                    {signupError}
                  </div>
                )}

                {signupSuccess && (
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 text-green-700 dark:text-green-400 rounded-md text-sm">
                    {signupSuccess}
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium mb-2 block">Full Name</label>
                  <Input
                    type="text"
                    placeholder="John Doe"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Email</label>
                  <Input
                    type="email"
                    placeholder="john@university.edu"
                    value={signupEmail}
                    onChange={handleSignupEmailChange}
                    required
                  />
                  {emailCheckMessage && (
                    <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 text-blue-700 dark:text-blue-400 rounded-md text-sm">
                      {emailCheckMessage}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Role</label>
                  <select
                    value={signupRole}
                    onChange={(e) => setSignupRole(e.target.value)}
                    className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="admin">Admin</option>
                  </select>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {signupRole === "admin"
                      ? "Admins can create and approve role records directly."
                      : signupRole === "faculty"
                        ? "Faculty signups need admin approval before system access."
                        : "Student signups need admin approval and student profile setup before access."}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Department</label>
                  <select
                    value={signupDepartment}
                    onChange={(e) => setSignupDepartment(e.target.value)}
                    className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="Computer Science">Computer Science</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Business">Business</option>
                    <option value="Arts">Arts</option>
                    <option value="Science">Science</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Password</label>
                  <Input
                    type="password"
                    placeholder="........"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Confirm Password</label>
                  <Input
                    type="password"
                    placeholder="........"
                    value={signupConfirmPassword}
                    onChange={(e) => setSignupConfirmPassword(e.target.value)}
                    required
                  />
                </div>

                <Button type="submit" className="w-full" disabled={signupLoading || googleLoading !== null}>
                  {signupLoading ? 'Creating account...' : 'Create Account'}
                </Button>

                <AuthDivider />

                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => void handleGoogleSignup()}
                  disabled={googleLoading !== null || signupLoading}
                >
                  <GoogleIcon />
                  {googleLoading === 'signup' ? 'Connecting Google...' : 'Sign Up with Google'}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  By signing up, you agree to our terms of service
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
