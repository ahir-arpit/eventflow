import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { apiRequest } from "@/lib/api";
import type { Organization } from "@/types/auth";

interface AuthContextValue {
  organization: Organization | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<Organization>;
  signup: (formData: FormData) => Promise<Organization>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await apiRequest<{ organization: Organization }>("/api/auth/me");
      setOrganization(data.organization);
    } catch {
      setOrganization(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ organization: Organization }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setOrganization(data.organization);
    return data.organization;
  }, []);

  const signup = useCallback(async (formData: FormData) => {
    const data = await apiRequest<{ organization: Organization }>("/api/auth/signup", {
      method: "POST",
      body: formData,
    });
    setOrganization(data.organization);
    return data.organization;
  }, []);

  const logout = useCallback(async () => {
    await apiRequest<{ message: string }>("/api/auth/logout", {
      method: "POST",
    });
    setOrganization(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ organization, loading, login, signup, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }
  return ctx;
}
