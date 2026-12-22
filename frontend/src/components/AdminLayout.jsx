
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Activity,
  Bell,
  Building2,
  ChevronRight,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ParkingSquare,
  ShoppingBag,
  ShieldCheck,
  Truck,
  Users,
  X,
  ConciergeBell,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/admin.css";

const navigationItems = [
  { label: "Overview", path: "/admin", icon: LayoutDashboard, end: true },
  { label: "Truck stops", path: "/admin/truck-stops", icon: MapPin },
  { label: "Parking spaces", path: "/admin/parking-spaces", icon: ParkingSquare },
  { label: "Drivers", path: "/admin/drivers", icon: Users },
  { label: "Trucks", path: "/admin/trucks", icon: Truck },
  { label: "Companies", path: "/admin/companies", icon: Building2 },
  { label: "Facilities", path: "/admin/facilities", icon: ConciergeBell },
  { label: "Services", path: "/admin/services", icon: ShoppingBag },
  { label: "Service orders", path: "/admin/service-orders", icon: ClipboardList },
  { label: "Payments", path: "/admin/payments", icon: CreditCard },
  { label: "Notifications", path: "/admin/notifications", icon: Bell },
  { label: "Audit logs", path: "/admin/audit-logs", icon: Activity },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const firstName = user?.first_name || "";
  const lastName = user?.last_name || "";

  const fullName =
    user?.full_name ||
    `${firstName} ${lastName}`.trim() ||
    user?.name ||
    "System Administrator";

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Administrator logout failed:", error);
    }
  };

  return (
    <div className="admin-app">
      {sidebarOpen && (
        <button
          type="button"
          className="admin-sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`admin-sidebar ${
          sidebarOpen ? "admin-sidebar-open" : ""
        }`}
      >
        <div className="admin-brand">
          <div className="admin-brand-symbol">
            <ShieldCheck size={23} />
          </div>

          <div className="admin-brand-text">
            <strong>TRUCK STOP NETWORK</strong>
            <small>ADMINISTRATION</small>
          </div>

          <button
            type="button"
            className="admin-mobile-close"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-navigation-label">
          PLATFORM MANAGEMENT
        </div>

        <nav className="admin-navigation">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-security-note">
            <ShieldCheck size={19} />

            <div>
              <strong>System access</strong>
              <p>Administrative platform controls</p>
            </div>
          </div>

          <button
            type="button"
            className="admin-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-mobile-menu"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={21} />
            </button>

            <div>
              <div className="admin-topbar-overline">
                SYSTEM ADMINISTRATION
              </div>
              <h1>Platform workspace</h1>
            </div>
          </div>

          <div className="admin-account">
            <div className="admin-avatar">
              {initials || "SA"}
            </div>

            <div className="admin-account-details">
              <strong>{fullName}</strong>
              <small>System administrator</small>
            </div>

            <ChevronRight size={17} />
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>

        <footer className="admin-footer">
          <span>
            © {new Date().getFullYear()} Truck Stop Network
          </span>
          <span>System Administration</span>
        </footer>
      </div>
    </div>
  );
}
