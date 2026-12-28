
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Users,
  UserRound,
  CheckCircle2,
  Power,
  Eye,
  X,
  AlertCircle,
  Mail,
  Phone,
  Building2,
  IdCard,
  CalendarDays,
} from "lucide-react";
import api from "../../services/api";

function getRecords(data) {
  if (Array.isArray(data)) return data;

  return (
    data?.items ||
    data?.results ||
    data?.drivers ||
    []
  );
}

function getDriverId(driver) {
  return driver.driver_id ?? driver.id;
}

function formatDate(value) {
  if (!value) return "Not provided";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleDateString("en-ZA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatStatus(value) {
  return String(value || "unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function DriverDetails({ driver, onClose }) {
  const fullName = [
    driver.first_name,
    driver.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="admin-modal admin-driver-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="driver-details-title"
      >
        <div className="admin-modal-heading">
          <div>
            <span className="admin-section-eyebrow">
              DRIVER INFORMATION
            </span>

            <h3 id="driver-details-title">
              {fullName || `Driver #${getDriverId(driver)}`}
            </h3>

            <p>Driver account and professional information.</p>
          </div>

          <button
            type="button"
            className="admin-icon-button"
            onClick={onClose}
            aria-label="Close driver details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-driver-detail-status">
          <span
            className={`admin-status ${
              driver.is_active ? "status-active" : "status-inactive"
            }`}
          >
            {driver.is_active ? "Active account" : "Inactive account"}
          </span>

          <span>
            Driver ID: {getDriverId(driver)}
          </span>
        </div>

        <div className="admin-driver-detail-grid">
          <article>
            <Mail size={18} />
            <div>
              <span>Email address</span>
              <strong>{driver.email || "Not provided"}</strong>
            </div>
          </article>

          <article>
            <Phone size={18} />
            <div>
              <span>Phone number</span>
              <strong>{driver.phone_number || "Not provided"}</strong>
            </div>
          </article>

          <article>
            <IdCard size={18} />
            <div>
              <span>Licence number</span>
              <strong>{driver.licence_number || "Not provided"}</strong>
            </div>
          </article>

          <article>
            <IdCard size={18} />
            <div>
              <span>Licence code</span>
              <strong>{driver.licence_code || "Not provided"}</strong>
            </div>
          </article>

          <article>
            <CalendarDays size={18} />
            <div>
              <span>PDP status</span>
              <strong>
                {driver.professional_driving_permit
                  ? "Provided"
                  : "Not provided"}
              </strong>
            </div>
          </article>

          <article>
            <CalendarDays size={18} />
            <div>
              <span>PDP expiry date</span>
              <strong>{formatDate(driver.pdp_expiry_date)}</strong>
            </div>
          </article>

          <article className="admin-driver-company-detail">
            <Building2 size={18} />
            <div>
              <span>Associated company</span>
              <strong>
                {driver.company_name || "No company association"}
              </strong>
              <small>
                {driver.company_email || ""}
              </small>
            </div>
          </article>
        </div>

        <div className="admin-modal-actions">
          <button
            type="button"
            className="admin-primary-button"
            onClick={onClose}
          >
            Close details
          </button>
        </div>
      </section>
    </div>
  );
}

export default function AdminDrivers() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const loadDrivers = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const response = await api.get("/admin/drivers");

      setDrivers(getRecords(response.data));
    } catch (error) {
      console.error("Unable to load administrator drivers:", error);

      setPageError(
        error.response?.data?.detail ||
          "Driver records could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDrivers();
  }, [loadDrivers]);

  const filteredDrivers = useMemo(() => {
    return drivers.filter((driver) => {
      const fullName = [
        driver.first_name,
        driver.last_name,
      ]
        .filter(Boolean)
        .join(" ");

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        [
          fullName,
          driver.email,
          driver.phone_number,
          driver.licence_number,
          driver.company_name,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(searchText)
          );

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && driver.is_active) ||
        (statusFilter === "inactive" && !driver.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [drivers, search, statusFilter]);

  const activeCount = drivers.filter(
    (driver) => driver.is_active
  ).length;

  const inactiveCount = drivers.length - activeCount;

  const companyCount = new Set(
    drivers
      .filter((driver) => driver.company_id)
      .map((driver) => driver.company_id)
  ).size;

  const toggleDriverStatus = async (driver) => {
    const driverId = getDriverId(driver);

    if (!driverId) {
      setPageError("This driver has no valid identifier.");
      return;
    }

    const nextStatus = !Boolean(driver.is_active);

    const confirmed = window.confirm(
      nextStatus
        ? "Are you sure you want to activate this driver account?"
        : "Are you sure you want to deactivate this driver account?"
    );

    if (!confirmed) return;

    setProcessingId(driverId);
    setPageError("");
    setSuccessMessage("");

    try {
      await api.patch(`/admin/users/${driver.user_id}/status`, {
        is_active: nextStatus,
      });

      setSuccessMessage(
        nextStatus
          ? "Driver account activated successfully."
          : "Driver account deactivated successfully."
      );

      if (
        selectedDriver &&
        getDriverId(selectedDriver) === driverId
      ) {
        setSelectedDriver((current) => ({
          ...current,
          is_active: nextStatus,
        }));
      }

      await loadDrivers();
    } catch (error) {
      console.error("Unable to update driver account:", error);

      setPageError(
        error.response?.data?.detail ||
          "Driver account status could not be updated."
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="admin-page">
      <section className="admin-page-heading">
        <div>
          <span className="admin-section-eyebrow">
            PLATFORM MANAGEMENT
          </span>

          <h2>Drivers</h2>

          <p>
            Review registered drivers and manage their platform accounts.
          </p>
        </div>

        <div className="admin-heading-actions">
          <button
            type="button"
            className="admin-secondary-button"
            onClick={loadDrivers}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </section>

      {pageError && (
        <div className="admin-error-message" role="alert">
          <AlertCircle size={18} />
          <span>{pageError}</span>
        </div>
      )}

      {successMessage && (
        <div className="admin-success-message" role="status">
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      <section className="admin-management-stats">
        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <Users size={20} />
          </div>

          <div>
            <span>Registered drivers</span>
            <strong>{drivers.length}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <span>Active accounts</span>
            <strong>{activeCount}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <Power size={20} />
          </div>

          <div>
            <span>Inactive accounts</span>
            <strong>{inactiveCount}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <Building2 size={20} />
          </div>

          <div>
            <span>Associated companies</span>
            <strong>{companyCount}</strong>
          </div>
        </article>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar">
          <div>
            <h3>Registered driver accounts</h3>
            <p>
              Showing {filteredDrivers.length} of {drivers.length} drivers
            </p>
          </div>

          <div className="admin-table-filters">
            <label className="admin-search-field">
              <Search size={17} />

              <input
                type="search"
                placeholder="Search drivers..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <select
              className="admin-filter-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter drivers by account status"
            >
              <option value="all">All accounts</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="admin-table-state">
            <RefreshCw size={22} />
            <p>Loading driver accounts...</p>
          </div>
        ) : filteredDrivers.length === 0 ? (
          <div className="admin-table-state">
            <Users size={25} />
            <strong>No drivers found</strong>
            <p>
              {drivers.length === 0
                ? "No driver records were returned by the server."
                : "Try changing your search or account filter."}
            </p>
          </div>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Contact</th>
                  <th>Licence number</th>
                  <th>Company</th>
                  <th>PDP</th>
                  <th>Account status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredDrivers.map((driver) => {
                  const driverId = getDriverId(driver);
                  const busy = processingId === driverId;

                  const fullName = [
                    driver.first_name,
                    driver.last_name,
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <tr key={driverId}>
                      <td>
                        <div className="admin-stop-name">
                          <strong>
                            {fullName || `Driver #${driverId}`}
                          </strong>
                          <small>ID: {driverId}</small>
                        </div>
                      </td>

                      <td>
                        <div className="admin-stop-name">
                          <strong>{driver.email || "No email"}</strong>
                          <small>
                            {driver.phone_number || "No phone number"}
                          </small>
                        </div>
                      </td>

                      <td>
                        {driver.licence_number || "Not provided"}
                      </td>

                      <td>
                        {driver.company_name || "Not associated"}
                      </td>

                      <td>
                        <span
                          className={`admin-status ${
                            driver.professional_driving_permit
                              ? "status-active"
                              : "status-inactive"
                          }`}
                        >
                          {driver.professional_driving_permit
                            ? "Provided"
                            : "Not provided"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`admin-status ${
                            driver.is_active
                              ? "status-active"
                              : "status-inactive"
                          }`}
                        >
                          {driver.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-icon-button"
                            title="View driver"
                            aria-label={`View driver ${fullName || driverId}`}
                            onClick={() => setSelectedDriver(driver)}
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            type="button"
                            className={`admin-icon-button ${
                              driver.is_active
                                ? "admin-deactivate-action"
                                : "admin-activate-action"
                            }`}
                            title={
                              driver.is_active
                                ? "Deactivate account"
                                : "Activate account"
                            }
                            aria-label={
                              driver.is_active
                                ? `Deactivate driver ${driverId}`
                                : `Activate driver ${driverId}`
                            }
                            disabled={busy}
                            onClick={() => toggleDriverStatus(driver)}
                          >
                            <Power size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedDriver && (
        <DriverDetails
          driver={selectedDriver}
          onClose={() => setSelectedDriver(null)}
        />
      )}
    </div>
  );
}
