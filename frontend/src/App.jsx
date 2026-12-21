
import { Navigate, Route, Routes } from "react-router-dom";

import PublicLayout from "./components/PublicLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import DriverLayout from "./components/DriverLayout";
import AdminLayout from "./components/AdminLayout";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";

import DriverDashboard from "./pages/driver/DriverDashboard";
import DriverProfile from "./pages/driver/DriverProfile";
import DriverTrucks from "./pages/driver/DriverTrucks";
import FindTruckStops from "./pages/driver/FindTruckStops";
import TruckStopDetails from "./pages/driver/TruckStopDetails";
import DriverBookings from "./pages/driver/DriverBookings";
import DriverServices from "./pages/driver/DriverServices";

import AdminOverview from "./pages/admin/AdminOverview";
import AdminTruckStops from "./pages/admin/AdminTruckStops";
import AdminParkingSpaces from "./pages/admin/AdminParkingSpaces";
import AdminDrivers from "./pages/admin/AdminDrivers";
import AdminTrucks from "./pages/admin/AdminTrucks";
import AdminCompanies from "./pages/admin/AdminCompanies";
import AdminFacilities from "./pages/admin/AdminFacilities";
import AdminServices from "./pages/admin/AdminServices";
import AdminServiceOrders from "./pages/admin/AdminServiceOrders";
import AdminPayments from "./pages/admin/AdminPayments";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Driver workspace */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DriverLayout />}>
          <Route
            path="/dashboard"
            element={<DriverDashboard />}
          />

          <Route
            path="/dashboard/profile"
            element={<DriverProfile />}
          />

          <Route
            path="/dashboard/trucks"
            element={<DriverTrucks />}
          />

          <Route
            path="/dashboard/stops"
            element={<FindTruckStops />}
          />

          <Route
            path="/dashboard/stops/:stopId"
            element={<TruckStopDetails />}
          />

          <Route
            path="/dashboard/bookings"
            element={<DriverBookings />}
          />

          <Route
            path="/dashboard/services"
            element={<DriverServices />}
          />
        </Route>
      </Route>

      {/* System administrator workspace */}
      <Route element={<ProtectedRoute adminOnly />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverview />} />

          <Route
            path="truck-stops"
            element={<AdminTruckStops />}
          />

          <Route
            path="parking-spaces"
            element={<AdminParkingSpaces />}
          />

          <Route
            path="drivers"
            element={<AdminDrivers />}
          />

          <Route
            path="trucks"
            element={<AdminTrucks />}
          />

          <Route
            path="companies"
            element={<AdminCompanies />}
          />

          <Route
            path="facilities"
            element={<AdminFacilities />}
          />

          <Route
            path="services"
            element={<AdminServices />}
          />

          <Route
            path="service-orders"
            element={<AdminServiceOrders />}
          />

          <Route
            path="payments"
            element={<AdminPayments />}
          />

          <Route
            path="notifications"
            element={<AdminNotifications />}
          />

          <Route
            path="audit-logs"
            element={<AdminAuditLogs />}
          />
        </Route>
      </Route>

      {/* Unknown routes */}
      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}
