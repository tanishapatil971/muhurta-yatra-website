import React, { createContext, useContext, useState, useEffect } from "react";
import { Session, User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "@/config/supabase";
import { toast } from "sonner";

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin";
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function extractAdminUser(sbUser: SupabaseUser | null | undefined): User | null {
  if (!sbUser) return null;
  // Check admin role ONLY in app_metadata, never user_metadata
  if (sbUser.app_metadata?.role !== "admin") {
    return null;
  }
  return {
    id: sbUser.id,
    name: "Administrator",
    email: sbUser.email || "",
    role: "admin",
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const syncSession = async (session: Session | null) => {
    if (!session) {
      setToken(null);
      setUser(null);
      localStorage.removeItem("auth_token");
      return;
    }

    const adminUser = extractAdminUser(session.user);
    if (!adminUser) {
      setToken(null);
      setUser(null);
      localStorage.removeItem("auth_token");
      if (supabase) {
        await supabase.auth.signOut();
      }
      return;
    }

    setToken(session.access_token);
    setUser(adminUser);
    localStorage.setItem("auth_token", session.access_token);
  };

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      await syncSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      await syncSession(session);
      if (event === "SIGNED_OUT") {
        setToken(null);
        setUser(null);
        localStorage.removeItem("auth_token");
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    if (!supabase) {
      const msg = "Authentication service is not configured.";
      toast.error(msg);
      throw new Error(msg);
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session || !data.user) {
      const msg = "Invalid email or password.";
      toast.error(msg);
      throw new Error(msg);
    }

    const adminUser = extractAdminUser(data.user);
    if (!adminUser) {
      await supabase.auth.signOut();
      const msg = "Access denied. Admin privileges required.";
      toast.error(msg);
      throw new Error(msg);
    }

    setToken(data.session.access_token);
    setUser(adminUser);
    localStorage.setItem("auth_token", data.session.access_token);
    toast.success("Welcome back, Administrator!");
    return adminUser;
  };

  const logout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setToken(null);
    setUser(null);
    localStorage.removeItem("auth_token");
    toast.info("Logged out successfully");
  };

  const changePassword = async (newPassword: string) => {
    if (!supabase) {
      throw new Error("Authentication service is not configured.");
    }
    if (!newPassword || newPassword.length < 8) {
      throw new Error("Password must be at least 8 characters long.");
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(error.message || "Unable to update password.");
    }
    toast.success("Password updated successfully.");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        changePassword,
        isAuthenticated: !!token && user?.role === "admin",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
