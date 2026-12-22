import { NavLink } from "react-router-dom";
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
} from "lucide-react";

const navigation = [
  { label: "Overview", path: "/dashboard", icon: LayoutDashboard, end: true },
  { label: "My profile", path: "/dashboard/profile", icon: UserRound },
  { label: "My trucks", path: "/dashboard/trucks", icon: Truck },
  { label: "Find truck stops", path: "/dashboard/stops", icon: MapPin },
  { label: "My bookings", path: "/dashboard/bookings", icon: CalendarDays },
  { label: "Services", path: "/dashboard/services", icon: ShoppingBag },
];

export default function DriverSidebar({
  open,
  onClose,
  onLogout,
}) {
  return (
    <>
      {open && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={onClose}
        />
      )}

      <aside className={`driver-sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-symbol"><Truck size={21} /></div>
          <div>
            <strong>TRUCK STOP</strong>
            <small>NETWORK SOUTH AFRICA</small>
          </div>
          <button className="sidebar-close" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-section-label">DRIVER WORKSPACE</div>

        <nav className="sidebar-navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={onClose}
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

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="sidebar-help-icon"><MapPin size={18} /></div>
            <strong>Plan your next stop</strong>
            <p>Find parking and services along your journey.</p>
          </div>

          <button className="sidebar-logout" onClick={onLogout}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}