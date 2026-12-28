
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Plus,
  RefreshCw,
  MapPin,
  Pencil,
  Power,
  X,
  AlertCircle,
  CheckCircle2,
  Building2,
  ParkingSquare,
} from "lucide-react";
import api from "../../services/api";

const emptyForm = {
  name: "",
  description: "",
  address: "",
  city: "",
  province: "",
  postal_code: "",
  latitude: "",
  longitude: "",
  contact_number: "",
  total_parking_capacity: "",
  approval_status: "pending",
  is_active: true,
};

const provinces = [
  "Eastern Cape",
  "Free State",
  "Gauteng",
  "KwaZulu-Natal",
  "Limpopo",
  "Mpumalanga",
  "Northern Cape",
  "North West",
  "Western Cape",
];

function getRecords(responseData) {
  if (Array.isArray(responseData)) return responseData;

  return (
    responseData?.items ||
    responseData?.results ||
    responseData?.truck_stops ||
    []
  );
}

function getStopId(stop) {
  return stop.truck_stop_id ?? stop.id;
}

function formatStatus(status) {
  if (!status) return "Not specified";

  return String(status)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function StatusLabel({ active }) {
  return (
    <span className={`admin-status ${active ? "status-active" : "status-inactive"}`}>
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function TruckStopForm({ initialData, onSubmit, onClose, saving }) {
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    ...initialData,
    latitude: initialData?.latitude ?? "",
    longitude: initialData?.longitude ?? "",
    total_parking_capacity:
      initialData?.total_parking_capacity ?? "",
  }));

  const [formError, setFormError] = useState("");

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (
      !form.name.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.province.trim()
    ) {
      setFormError(
        "Name, address, city and province are required."
      );
      return;
    }

    const capacity = Number(form.total_parking_capacity);

    if (
      !Number.isInteger(capacity) ||
      capacity < 1
    ) {
      setFormError(
        "Parking capacity must be a whole number greater than zero."
      );
      return;
    }

    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);

    if (
      !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180
    ) {
      setFormError("Enter valid latitude and longitude coordinates.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      address: form.address.trim(),
      city: form.city.trim(),
      province: form.province.trim(),
      postal_code: form.postal_code.trim() || null,
      latitude,
      longitude,
      contact_number: form.contact_number.trim() || null,
      total_parking_capacity: capacity,
      approval_status: form.approval_status,
      is_active: Boolean(form.is_active),
    };

    try {
      await onSubmit(payload);
    } catch (error) {
      setFormError(
        error.response?.data?.detail ||
          "The truck stop could not be saved."
      );
    }
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="truck-stop-form-title"
      >
        <div className="admin-modal-heading">
          <div>
            <span className="admin-section-eyebrow">
              TRUCK STOP RECORD
            </span>
            <h3 id="truck-stop-form-title">
              {initialData ? "Edit truck stop" : "Register truck stop"}
            </h3>
            <p>
              Enter the location and parking information.
            </p>
          </div>

          <button
            type="button"
            className="admin-icon-button"
            onClick={onClose}
            aria-label="Close form"
          >
            <X size={20} />
          </button>
        </div>

        {formError && (
          <div className="admin-error-message">
            <AlertCircle size={17} />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="admin-form-grid">
            <label className="admin-form-field admin-field-full">
              <span>Truck stop name *</span>
              <input
                name="name"
                value={form.name}
                onChange={updateField}
                required
                maxLength={150}
                placeholder="Enter truck stop name"
              />
            </label>

            <label className="admin-form-field admin-field-full">
              <span>Description</span>
              <textarea
                name="description"
                value={form.description || ""}
                onChange={updateField}
                rows={3}
                placeholder="Describe this truck stop"
              />
            </label>

            <label className="admin-form-field admin-field-full">
              <span>Street address *</span>
              <input
                name="address"
                value={form.address}
                onChange={updateField}
                required
                placeholder="Street address"
              />
            </label>

            <label className="admin-form-field">
              <span>City *</span>
              <input
                name="city"
                value={form.city}
                onChange={updateField}
                required
                placeholder="City"
              />
            </label>

            <label className="admin-form-field">
              <span>Province *</span>
              <select
                name="province"
                value={form.province}
                onChange={updateField}
                required
              >
                <option value="">Select province</option>
                {provinces.map((province) => (
                  <option key={province} value={province}>
                    {province}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-form-field">
              <span>Postal code</span>
              <input
                name="postal_code"
                value={form.postal_code || ""}
                onChange={updateField}
                placeholder="Postal code"
              />
            </label>

            <label className="admin-form-field">
              <span>Contact number</span>
              <input
                name="contact_number"
                value={form.contact_number || ""}
                onChange={updateField}
                placeholder="Contact number"
              />
            </label>

            <label className="admin-form-field">
              <span>Latitude</span>
              <input
                name="latitude"
                type="number"
                step="any"
                value={form.latitude}
                onChange={updateField}
                placeholder="-26.6731"
                required
              />
            </label>

            <label className="admin-form-field">
              <span>Longitude</span>
              <input
                name="longitude"
                type="number"
                step="any"
                value={form.longitude}
                onChange={updateField}
                placeholder="27.9261"
                required
              />
            </label>

            <label className="admin-form-field">
              <span>Total parking capacity *</span>
              <input
                name="total_parking_capacity"
                type="number"
                min="1"
                step="1"
                value={form.total_parking_capacity}
                onChange={updateField}
                required
              />
            </label>

            <label className="admin-form-field">
              <span>Approval status</span>
              <select
                name="approval_status"
                value={form.approval_status || "pending"}
                onChange={updateField}
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>

            <label className="admin-form-checkbox admin-field-full">
              <input
                type="checkbox"
                name="is_active"
                checked={Boolean(form.is_active)}
                onChange={updateField}
              />
              <span>Truck stop is active</span>
            </label>
          </div>

          <div className="admin-modal-actions">
            <button
              type="button"
              className="admin-cancel-button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="admin-primary-button"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : initialData
                  ? "Save changes"
                  : "Create truck stop"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function AdminTruckStops() {
  const [truckStops, setTruckStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedStop, setSelectedStop] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadTruckStops = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const response = await api.get("/admin/truck-stops");
      setTruckStops(getRecords(response.data));
    } catch (error) {
      console.error("Unable to load truck stops:", error);

      setPageError(
        error.response?.data?.detail ||
          "Truck-stop records could not be loaded from the database."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTruckStops();
  }, [loadTruckStops]);

  const filteredStops = truckStops.filter((stop) => {
    const searchValue = search.toLowerCase().trim();

    const matchesSearch =
      !searchValue ||
      [
        stop.name,
        stop.address,
        stop.city,
        stop.province,
        stop.postal_code,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(searchValue)
        );

    const isActive = Boolean(stop.is_active);

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && isActive) ||
      (statusFilter === "inactive" && !isActive);

    return matchesSearch && matchesStatus;
  });

  const activeCount = truckStops.filter(
    (stop) => stop.is_active
  ).length;

  const inactiveCount = truckStops.length - activeCount;

  const openCreateForm = () => {
    setSelectedStop(null);
    setFormOpen(true);
    setSuccessMessage("");
  };

  const openEditForm = (stop) => {
    setSelectedStop(stop);
    setFormOpen(true);
    setSuccessMessage("");
  };

  const closeForm = () => {
    if (saving) return;

    setFormOpen(false);
    setSelectedStop(null);
  };

  const saveTruckStop = async (payload) => {
    setSaving(true);
    setPageError("");

    try {
      if (selectedStop) {
        const stopId = getStopId(selectedStop);

        await api.patch(`/admin/truck-stops/${stopId}`, payload);

        setSuccessMessage("Truck stop updated successfully.");
      } else {
        await api.post("/truck-stops/", payload);

        setSuccessMessage("Truck stop created successfully.");
      }

      setFormOpen(false);
      setSelectedStop(null);

      await loadTruckStops();
    } catch (error) {
      throw error;
    } finally {
      setSaving(false);
    }
  };

  const toggleTruckStopStatus = async (stop) => {
    const stopId = getStopId(stop);

    if (!stopId) {
      setPageError("This truck-stop record has no valid identifier.");
      return;
    }

    const nextStatus = !Boolean(stop.is_active);

    const confirmed = window.confirm(
      nextStatus
        ? `Activate ${stop.name}?`
        : `Deactivate ${stop.name}?`
    );

    if (!confirmed) return;

    setPageError("");
    setSuccessMessage("");

    try {
      if (nextStatus) {
        await api.patch(`/admin/truck-stops/${stopId}`, { is_active: true });
      } else {
        await api.delete(`/admin/truck-stops/${stopId}`);
      }

      setSuccessMessage(
        nextStatus
          ? "Truck stop activated successfully."
          : "Truck stop deactivated successfully."
      );

      await loadTruckStops();
    } catch (error) {
      console.error("Unable to update truck-stop status:", error);

      setPageError(
        error.response?.data?.detail ||
          "The truck-stop status could not be changed."
      );
    }
  };

  return (
    <div className="admin-page">
      <section className="admin-page-heading">
        <div>
          <span className="admin-section-eyebrow">
            PLATFORM MANAGEMENT
          </span>

          <h2>Truck stops</h2>

          <p>
            Manage registered truck-stop locations and their parking
            capacity.
          </p>
        </div>

        <div className="admin-heading-actions">
          <button
            type="button"
            className="admin-secondary-button"
            onClick={loadTruckStops}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            className="admin-primary-button"
            onClick={openCreateForm}
          >
            <Plus size={17} />
            Add truck stop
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
            <Building2 size={20} />
          </div>
          <div>
            <span>Total truck stops</span>
            <strong>{truckStops.length}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>Active locations</span>
            <strong>{activeCount}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <Power size={20} />
          </div>
          <div>
            <span>Inactive locations</span>
            <strong>{inactiveCount}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <ParkingSquare size={20} />
          </div>
          <div>
            <span>Total parking capacity</span>
            <strong>
              {truckStops.reduce(
                (total, stop) =>
                  total +
                  Number(stop.total_parking_capacity || 0),
                0
              )}
            </strong>
          </div>
        </article>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar">
          <div>
            <h3>Registered locations</h3>
            <p>
              {filteredStops.length} of {truckStops.length} locations
            </p>
          </div>

          <div className="admin-table-filters">
            <label className="admin-search-field">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search truck stops..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <select
              className="admin-filter-select"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              aria-label="Filter truck stops by status"
            >
              <option value="all">All locations</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="admin-table-state">
            <RefreshCw size={22} className="admin-refresh-icon" />
            <p>Loading truck stops from your database...</p>
          </div>
        ) : filteredStops.length === 0 ? (
          <div className="admin-table-state">
            <MapPin size={25} />
            <strong>No truck stops found</strong>
            <p>
              {truckStops.length === 0
                ? "There are no truck-stop records returned by the database."
                : "Try changing your search or status filter."}
            </p>
          </div>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Truck stop</th>
                  <th>Location</th>
                  <th>Capacity</th>
                  <th>Approval</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredStops.map((stop) => (
                  <tr key={getStopId(stop)}>
                    <td>
                      <div className="admin-stop-name">
                        <strong>{stop.name}</strong>
                        <small>
                          ID: {getStopId(stop) ?? "Unavailable"}
                        </small>
                      </div>
                    </td>

                    <td>
                      <div className="admin-stop-location">
                        <MapPin size={15} />
                        <span>
                          {[stop.city, stop.province]
                            .filter(Boolean)
                            .join(", ") || "Location unavailable"}
                        </span>
                      </div>
                    </td>

                    <td>
                      <strong>
                        {Number(
                          stop.total_parking_capacity || 0
                        ).toLocaleString("en-ZA")}
                      </strong>
                      <small className="admin-table-subtext">
                        parking spaces
                      </small>
                    </td>

                    <td>
                      <span
                        className={`admin-status approval-${String(
                          stop.approval_status || "unknown"
                        )
                          .toLowerCase()
                          .replaceAll("_", "-")}`}
                      >
                        {formatStatus(stop.approval_status)}
                      </span>
                    </td>

                    <td>
                      <StatusLabel active={stop.is_active} />
                    </td>

                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-icon-button"
                          title="Edit truck stop"
                          aria-label={`Edit ${stop.name}`}
                          onClick={() => openEditForm(stop)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          className={`admin-icon-button ${
                            stop.is_active
                              ? "admin-deactivate-action"
                              : "admin-activate-action"
                          }`}
                          title={
                            stop.is_active
                              ? "Deactivate truck stop"
                              : "Activate truck stop"
                          }
                          aria-label={
                            stop.is_active
                              ? `Deactivate ${stop.name}`
                              : `Activate ${stop.name}`
                          }
                          onClick={() =>
                            toggleTruckStopStatus(stop)
                          }
                        >
                          <Power size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen && (
        <TruckStopForm
          initialData={selectedStop}
          onSubmit={saveTruckStop}
          onClose={closeForm}
          saving={saving}
        />
      )}
    </div>
  );
}
