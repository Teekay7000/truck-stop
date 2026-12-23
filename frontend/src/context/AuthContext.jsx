import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

function normaliseUser(user) {
  if (!user) return null;
  return {
    ...user,
    role: user.role || user.role_name || null,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const response = await api.get("/auth/me");
    const currentUser = normaliseUser(response.data);
    setUser(currentUser);
    return currentUser;
  }, []);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("access_token");

    if (!token) {
      setLoading(false);
      return () => { active = false; };
    }

    api.get("/auth/me")
      .then((response) => {
        if (active) setUser(normaliseUser(response.data));
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem("access_token");
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const handleUnauthorized = () => {
      if (active) setUser(null);
    };
    window.addEventListener("tsn:unauthorized", handleUnauthorized);

    return () => {
      active = false;
      window.removeEventListener("tsn:unauthorized", handleUnauthorized);
    };
  }, []);

  const login = async (email, password) => {
    const response = await api.post("/auth/login", { email, password });
    const { access_token: token, user: authenticatedUser } = response.data;
    if (!token || !authenticatedUser) {
      throw new Error("The server did not return a valid login response.");
    }
    localStorage.setItem("access_token", token);
    const currentUser = normaliseUser(authenticatedUser);
    setUser(currentUser);
    return currentUser;
  };

  const register = async (registrationData) => {
    const response = await api.post("/auth/register", registrationData);
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("tsn_user");
    setUser(null);
  };

  const role = user?.role || null;
  const value = useMemo(() => ({
    user,
    loading,
    role,
    isAdmin: role === "system_admin",
    isDriver: role === "driver",
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    refreshUser,
  }), [user, loading, role, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside an AuthProvider.");
  return context;
}
