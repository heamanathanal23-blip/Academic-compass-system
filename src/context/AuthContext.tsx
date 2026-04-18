import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { authService } from "../services/authService";

export interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "faculty" | "student";
  department?: string;
  status?: "pending" | "approved" | "rejected";
  createdAt?: string;
  approvedAt?: string | null;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isFirstApprovalLogin: boolean;
  login: (email: string, password: string, expectedRole?: User["role"]) => Promise<void>;
  loginWithGoogle: (data?: { role?: User["role"]; department?: string }) => Promise<void>;
  register: (data: any) => Promise<void>;
  registerWithGoogle: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  markApprovalSeen: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFirstApprovalLogin, setIsFirstApprovalLogin] = useState(false);
  const authActionInFlight = useRef(false);

  useEffect(() => {
    const unsubscribe = authService.subscribe(async (firebaseUser) => {
      if (authActionInFlight.current && firebaseUser) {
        return;
      }

      if (!firebaseUser) {
        setUser(null);
        setToken(null);
        setIsFirstApprovalLogin(false);
        setIsLoading(false);
        return;
      }

      try {
        const [currentUserResponse, idToken] = await Promise.all([
          authService.getCurrentUser(),
          firebaseUser.getIdToken(),
        ]);

        setUser(currentUserResponse.user as User | null);
        setToken(idToken);
        localStorage.setItem("token", idToken);
        if (currentUserResponse.user) {
          localStorage.setItem("user", JSON.stringify(currentUserResponse.user));
        }
      } catch (error) {
        console.error("Auth bootstrap error:", error);
        const cachedToken = localStorage.getItem("token");
        const cachedUser = localStorage.getItem("user");

        if (cachedToken) {
          setToken(cachedToken);
        } else {
          setToken(await firebaseUser.getIdToken().catch(() => null));
        }

        if (cachedUser) {
          try {
            setUser(JSON.parse(cachedUser) as User);
          } catch {
            setUser({
              id: firebaseUser.uid,
              name: firebaseUser.displayName || "User",
              email: firebaseUser.email || "",
              role: "student",
              status: "pending",
            });
          }
        } else {
          setUser({
            id: firebaseUser.uid,
            name: firebaseUser.displayName || "User",
            email: firebaseUser.email || "",
            role: "student",
            status: "pending",
          });
        }
      } finally {
        setIsLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const login = async (email: string, password: string, expectedRole?: User["role"]) => {
    setIsLoading(true);
    authActionInFlight.current = true;
    try {
      const response = await authService.login(email, password, expectedRole);
      setToken(response.token);
      setUser(response.user as User);
      setIsFirstApprovalLogin(response.isFirstApprovalLogin || false);
      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));
    } finally {
      authActionInFlight.current = false;
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (data?: { role?: User["role"]; department?: string }) => {
    setIsLoading(true);
    authActionInFlight.current = true;
    try {
      const response = await authService.loginWithGoogle(data);
      setToken(response.token);
      setUser(response.user as User);
      setIsFirstApprovalLogin(response.isFirstApprovalLogin || false);
      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));
    } finally {
      authActionInFlight.current = false;
      setIsLoading(false);
    }
  };

  const register = async (data: any) => {
    setIsLoading(true);
    authActionInFlight.current = true;
    try {
      const response = await authService.register(data);
      setToken(response.token);
      setUser(response.user as User);
      setIsFirstApprovalLogin(false);
      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));
    } finally {
      authActionInFlight.current = false;
      setIsLoading(false);
    }
  };

  const registerWithGoogle = async (data: any) => {
    setIsLoading(true);
    authActionInFlight.current = true;
    try {
      const response = await authService.registerWithGoogle(data);
      setToken(response.token);
      setUser(response.user as User);
      setIsFirstApprovalLogin(response.isFirstApprovalLogin || false);
      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));
    } finally {
      authActionInFlight.current = false;
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    setIsFirstApprovalLogin(false);
    await authService.logout();
  };

  const markApprovalSeen = () => {
    authService.markApprovalSeen(user?.approvedAt);
    setIsFirstApprovalLogin(false);
  };

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: !!token,
    isFirstApprovalLogin,
    login,
    loginWithGoogle,
    register,
    registerWithGoogle,
    logout,
    markApprovalSeen,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
