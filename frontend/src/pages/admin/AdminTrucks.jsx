
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Truck,
  Users,
  CheckCircle2,
  Power,
  Eye,
  X,
  AlertCircle,
  CalendarDays,
  Weight,
  Building2,
  IdCard,
} from "lucide-react";
import api from "../../services/api";

function getRecords(data) {
  if (Array.isArray(data)) return data;

  return (
    data?.items ||
    data?.results ||
    data?.trucks ||
    []
  );
}

function getTruckId(truck) {
  return truck.truck_id ?? truck.id;
}

function formatStatus(value) {
  return String(value || "unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatWeight(value) {
  if (value === null || value === undefined || value === "") {
    return "Not provided";
  }

  return `${Number(value).toLocaleString("en-ZA")} kg`;
}

function TruckDetails({ truck, onClose }) {
  const driverName = [
    truck.driver_first_name,
    truck.driver_last_name,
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
        className="admin-modal admin-truck-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="truck-details-title"
      >
        <div className="admin-modal-heading">
          <div>
            <span className="admin-section-eyebrow">
              VEHICLE INFORMATION
            </span>

            <h3 id="truck-details-title">
              {truck.registration_number || `Truck #${getTruckId(truck)}`}
            </h3>

            <p>Registered vehicle and assigned driver information.</p>
          </div>

          <button
            type="button"
            className="admin-icon-button"
            onClick={onClose}
            aria-label="Close truck details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-driver-detail-status">
          <span
            className={`admin-status ${
              truck.is_active ? "status-active" : "status-inactive"
            }`}
          >
            {truck.is_active ? "Active truck" : "Inactive truck"}
          </span>

          <span>Truck ID: {getTruckId(truck)}</span>
        </div>

        <div className="admin-driver-detail-grid">
          <article>
            <Truck size={18} />
            <div>
              <span>Make and model</span>
              <strong>
                {[truck.make, truck.model].filter(Boolean).join(" ") ||
                  "Not provided"}
              </strong>
            </div>
          </article>

          <article>
            <IdCard size={18} />
            <div>
              <span>Registration number</span>
              <strong>{truck.registration_number || "Not provided"}</strong>
            </div>
          </article>

          <article>
            <CalendarDays size={18} />
            <div>
              <span>Manufacturing year</span>
              <strong>{truck.year || "Not provided"}</strong>
            </div>
          </article>

          <article>
            <Truck size={18} />
            <div>
              <span>Truck type</span>
              <strong>{formatStatus(truck.truck_type)}</strong>
            </div>
          </article>

          <article>
            <Weight size={18} />
            <div>
              <span>Maximum weight</span>
              <strong>{formatWeight(truck.maximum_weight)}</strong>
            </div>
          </article>

          <article>
            <Users size={18} />
            <div>
              <span>Assigned driver</span>
              <strong>
                {driverName || `Driver #${truck.driver_id}`}
              </strong>
              <small>{truck.driver_email || ""}</small>
            </div>
          </article>

          <article>
            <Building2 size={18} />
            <div>
              <span>Company</span>
              <strong>
                {truck.company_name || "No company association"}
              </strong>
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

export default function AdminTrucks() {
  const [trucks, setTrucks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedTruck, setSelectedTruck] = useState(null);

  const loadTrucks = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const response = await api.get("/admin/trucks");

      setTrucks(getRecords(response.data));
    } catch (error) {
      console.error("Unable to load administrator trucks:", error);

      setPageError(
        error.response?.data?.detail ||
          "Truck records could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrucks();
  }, [loadTrucks]);

  const truckTypes = useMemo(() => {
    return [
      ...new Set(
        trucks
          .map((truck) => truck.truck_type)
          .filter(Boolean)
      ),
    ];
  }, [trucks]);

  const filteredTrucks = useMemo(() => {
    return trucks.filter((truck) => {
      const driverName = [
        truck.driver_first_name,
        truck.driver_last_name,
      ]
        .filter(Boolean)
        .join(" ");

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        [
          truck.registration_number,
          truck.make,
          truck.model,
          truck.truck_type,
          driverName,
          truck.driver_email,
          truck.company_name,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(searchText)
          );

      const matchesType =
        typeFilter === "all" ||
        truck.truck_type === typeFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && truck.is_active) ||
        (statusFilter === "inactive" && !truck.is_active);

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [trucks, search, typeFilter, statusFilter]);

  const activeCount = trucks.filter(
    (truck) => truck.is_active
  ).length;

  const inactiveCount = trucks.length - activeCount;

  const driverCount = new Set(
    trucks.map((truck) => truck.driver_id).filter(Boolean)
  ).size;



  return (
    <div className="admin-page">
      <section className="admin-page-heading">
        <div>
          <span className="admin-section-eyebrow">
            PLATFORM MANAGEMENT
          </span>

          <h2>Trucks</h2>

          <p>
            Manage registered vehicles and their driver assignments.
          </p>
        </div>

        <div className="admin-heading-actions">
          <button
            type="button"
            className="admin-secondary-button"
            onClick={loadTrucks}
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
            <Truck size={20} />
          </div>

          <div>
            <span>Registered trucks</span>
            <strong>{trucks.length}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <span>Active trucks</span>
            <strong>{activeCount}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <Power size={20} />
          </div>

          <div>
            <span>Inactive trucks</span>
            <strong>{inactiveCount}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <Users size={20} />
          </div>

          <div>
            <span>Drivers with trucks</span>
            <strong>{driverCount}</strong>
          </div>
        </article>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar">
          <div>
            <h3>Registered vehicles</h3>
            <p>
              Showing {filteredTrucks.length} of {trucks.length} trucks
            </p>
          </div>

          <div className="admin-table-filters">
            <label className="admin-search-field">
              <Search size={17} />

              <input
                type="search"
                placeholder="Search registration or driver..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <select
              className="admin-filter-select"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              aria-label="Filter trucks by type"
            >
              <option value="all">All truck types</option>

              {truckTypes.map((type) => (
                <option key={type} value={type}>
                  {formatStatus(type)}
                </option>
              ))}
            </select>

            <select
              className="admin-filter-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter trucks by status"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="admin-table-state">
            <RefreshCw size={22} />
            <p>Loading registered trucks...</p>
          </div>
        ) : filteredTrucks.length === 0 ? (
          <div className="admin-table-state">
            <Truck size={25} />
            <strong>No trucks found</strong>
            <p>
              {trucks.length === 0
                ? "No truck records were returned by the server."
                : "Try changing your search or filters."}
            </p>
          </div>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Registration</th>
                  <th>Vehicle</th>
                  <th>Type</th>
                  <th>Year</th>
                  <th>Maximum weight</th>
                  <th>Assigned driver</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredTrucks.map((truck) => {
                  const truckId = getTruckId(truck);

                  const driverName = [
                    truck.driver_first_name,
                    truck.driver_last_name,
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <tr key={truckId}>
                      <td>
                        <div className="admin-stop-name">
                          <strong>
                            {truck.registration_number || "No registration"}
                          </strong>
                          <small>ID: {truckId}</small>
                        </div>
                      </td>

                      <td>
                        {[
                          truck.make,
                          truck.model,
                        ]
                          .filter(Boolean)
                          .join(" ") || "Not provided"}
                      </td>

                      <td>{formatStatus(truck.truck_type)}</td>

                      <td>{truck.year || "—"}</td>

                      <td>{formatWeight(truck.maximum_weight)}</td>

                      <td>
                        {driverName || `Driver #${truck.driver_id}`}
                      </td>

                      <td>
                        <span
                          className={`admin-status ${
                            truck.is_active
                              ? "status-active"
                              : "status-inactive"
                          }`}
                        >
                          {truck.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-icon-button"
                            title="View truck"
                            aria-label={`View truck ${truck.registration_number}`}
                            onClick={() => setSelectedTruck(truck)}
                          >
                            <Eye size={16} />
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

      {selectedTruck && (
        <TruckDetails
          truck={selectedTruck}
          onClose={() => setSelectedTruck(null)}
        />
      )}
    </div>
  );
}
