import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ adminOnly = false }) {
  const { user, loading, isAdmin, isDriver } = useAuth();

  if (loading) {
    return <div className="page-loading"><div className="loading-spinner" /><p>Loading your account...</p></div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;
  if (!adminOnly && isAdmin) return <Navigate to="/admin" replace />;
  if (!adminOnly && !isDriver) return <Navigate to="/login" replace />;
  return <Outlet />;
}
