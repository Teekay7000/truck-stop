
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  UserRound,
  Truck,
  MapPin,
  CalendarDays,
  ShoppingBag,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Headset,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navigationItems = [
  {
    label: "Overview",
    path: "/dashboard",
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: "My profile",
    path: "/dashboard/profile",
    icon: UserRound,
  },
  {
    label: "My trucks",
    path: "/dashboard/trucks",
    icon: Truck,
  },
  {
    label: "Find truck stops",
    path: "/dashboard/stops",
    icon: MapPin,
  },
  {
    label: "My bookings",
    path: "/dashboard/bookings",
    icon: CalendarDays,
  },
  {
    label: "Services",
    path: "/dashboard/services",
    icon: ShoppingBag,
  },
];

export default function DriverLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigate = useNavigate();

  // Get the authenticated driver and logout function.
  const auth = useAuth();

  const user = auth?.user || {};

  // Support common user-name formats returned by the authentication API.
  const firstName = user.first_name || user.firstName || "";
  const lastName = user.last_name || user.lastName || "";
  const fullName =
    `${firstName} ${lastName}`.trim() ||
    user.full_name ||
    user.name ||
    "Driver";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  const handleLogout = async () => {
    try {
      // Clear the authentication session using the context function.
      if (typeof auth?.logout === "function") {
        await auth.logout();
      }

      // Return the user to the login page.
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="driver-app">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={closeSidebar}
        />
      )}

      {/* Main driver navigation */}
      <aside
        className={`driver-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}
      >
        <div className="sidebar-brand">
          <div className="brand-symbol">
            <Truck size={22} />
          </div>

          <div>
            <strong>TRUCK STOP NETWORK</strong>
            <small>DRIVER PLATFORM</small>
          </div>

          <button
            className="sidebar-close"
            onClick={closeSidebar}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-section-label">
          DRIVER WORKSPACE
        </div>

        <nav className="sidebar-navigation">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={closeSidebar}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={18} strokeWidth={1.8} />

                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar support and logout */}
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="sidebar-help-icon">
              <Headset size={20} />
            </div>

            <strong>Need assistance?</strong>

            <p>
              Contact the Truck Stop Network support team if you need help
              with your account or reservations.
            </p>
          </div>

          <button
            className="sidebar-logout"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main application area */}
      <div className="driver-main">
        {/* Application header */}
        <header className="driver-topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div>
              <div className="topbar-overline">
                TRUCK STOP NETWORK
              </div>

              <h1>Driver workspace</h1>
            </div>
          </div>

          <div className="topbar-account">
            <div className="account-avatar">
              {initials || "DR"}
            </div>

            <div className="account-name">
              <strong>{fullName}</strong>
              <small>Driver account</small>
            </div>

            <ChevronRight
              size={17}
              className="account-chevron"
            />
          </div>
        </header>

        {/* Active page content */}
        <main className="driver-content">
          <Outlet />
        </main>

        {/* Application footer */}
        <footer className="driver-footer">
          <span>
            © {new Date().getFullYear()} Truck Stop Network
          </span>

          <span>
            South African Transport Network
          </span>
        </footer>
      </div>
    </div>
  );
}
