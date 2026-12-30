
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  RefreshCw,
  ParkingSquare,
  MapPin,
  Pencil,
  Power,
  X,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import api from "../../services/api";

const emptyForm = {
  truck_stop_id: "",
  space_number: "",
  space_type: "heavy_truck",
  is_active: true,
};

const spaceTypes = [
  { value: "heavy_truck", label: "Heavy truck" },
  { value: "articulated_truck", label: "Articulated truck" },
  { value: "rigid_truck", label: "Rigid truck" },
  { value: "superlink", label: "Superlink" },
  { value: "tanker", label: "Tanker" },
  { value: "refrigerated_truck", label: "Refrigerated truck" },
  { value: "flatbed", label: "Flatbed" },
];

function getRecords(data) {
  if (Array.isArray(data)) return data;

  return (
    data?.items ||
    data?.results ||
    data?.parking_spaces ||
    []
  );
}

function getSpaceId(space) {
  return space.parking_space_id ?? space.id;
}

function getStopId(stop) {
  return stop.truck_stop_id ?? stop.id;
}

function formatStatus(value) {
  return String(value || "Unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function ParkingSpaceForm({
  initialData,
  truckStops,
  onSubmit,
  onClose,
  saving,
}) {
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    ...initialData,
    truck_stop_id: String(
      initialData?.truck_stop_id ?? ""
    ),
    is_active: initialData?.is_active ?? true,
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

    if (!form.truck_stop_id) {
      setFormError("Select a truck stop.");
      return;
    }

    if (!form.space_number.trim()) {
      setFormError("Enter a parking-space number.");
      return;
    }

    try {
      await onSubmit({
        truck_stop_id: Number(form.truck_stop_id),
        space_number: form.space_number.trim(),
        space_type: form.space_type,
        is_active: Boolean(form.is_active),
      });
    } catch (error) {
      setFormError(
        error.response?.data?.detail ||
          "The parking space could not be saved."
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
        aria-labelledby="parking-space-form-title"
      >
        <div className="admin-modal-heading">
          <div>
            <span className="admin-section-eyebrow">
              PARKING MANAGEMENT
            </span>

            <h3 id="parking-space-form-title">
              {initialData ? "Edit parking space" : "Register parking space"}
            </h3>

            <p>
              Assign this space to an existing truck-stop location.
            </p>
          </div>

          <button
            type="button"
            className="admin-icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close form"
          >
            <X size={20} />
          </button>
        </div>

        {formError && (
          <div className="admin-error-message" role="alert">
            <AlertCircle size={17} />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="admin-form-grid">
            <label className="admin-form-field admin-field-full">
              <span>Truck stop *</span>

              <select
                name="truck_stop_id"
                value={form.truck_stop_id}
                onChange={updateField}
                required
                disabled={Boolean(initialData)}
              >
                <option value="">Select a truck stop</option>

                {truckStops.map((stop) => (
                  <option
                    key={getStopId(stop)}
                    value={getStopId(stop)}
                  >
                    {stop.name} — {stop.city}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-form-field">
              <span>Space number *</span>

              <input
                name="space_number"
                value={form.space_number}
                onChange={updateField}
                maxLength={50}
                placeholder="For example: A01"
                required
              />
            </label>

            <label className="admin-form-field">
              <span>Space type *</span>

              <select
                name="space_type"
                value={form.space_type}
                onChange={updateField}
                required
              >
                {spaceTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="admin-form-checkbox admin-field-full">
              <input
                type="checkbox"
                name="is_active"
                checked={Boolean(form.is_active)}
                onChange={updateField}
              />

              <span>Parking space is active</span>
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
              disabled={saving || truckStops.length === 0}
            >
              {saving
                ? "Saving..."
                : initialData
                  ? "Save changes"
                  : "Create parking space"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function AdminParkingSpaces() {
  const [spaces, setSpaces] = useState([]);
  const [truckStops, setTruckStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [stopFilter, setStopFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedSpace, setSelectedSpace] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const [spacesResponse, stopsResponse] = await Promise.all([
        api.get("/admin/parking-spaces"),
        api.get("/admin/truck-stops"),
      ]);

      setSpaces(getRecords(spacesResponse.data));
      setTruckStops(getRecords(stopsResponse.data));
    } catch (error) {
      console.error("Unable to load parking management data:", error);

      setPageError(
        error.response?.data?.detail ||
          "Parking-space records could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stopLookup = useMemo(() => {
    return new Map(
      truckStops.map((stop) => [
        String(getStopId(stop)),
        stop,
      ])
    );
  }, [truckStops]);

  const filteredSpaces = spaces.filter((space) => {
    const stop = stopLookup.get(String(space.truck_stop_id));

    const searchValue = search.toLowerCase().trim();

    const matchesSearch =
      !searchValue ||
      [
        space.space_number,
        space.space_type,
        stop?.name,
        stop?.city,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(searchValue)
        );

    const matchesStop =
      stopFilter === "all" ||
      String(space.truck_stop_id) === stopFilter;

    const matchesType =
      typeFilter === "all" ||
      space.space_type === typeFilter;

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && space.is_active) ||
      (statusFilter === "inactive" && !space.is_active);

    return (
      matchesSearch &&
      matchesStop &&
      matchesType &&
      matchesStatus
    );
  });

  const activeCount = spaces.filter(
    (space) => space.is_active
  ).length;

  const inactiveCount = spaces.length - activeCount;

  const openCreateForm = () => {
    setSelectedSpace(null);
    setSuccessMessage("");
    setFormOpen(true);
  };

  const openEditForm = (space) => {
    setSelectedSpace(space);
    setSuccessMessage("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;

    setFormOpen(false);
    setSelectedSpace(null);
  };

  const saveSpace = async (payload) => {
    setSaving(true);
    setPageError("");

    try {
      if (selectedSpace) {
        const spaceId = getSpaceId(selectedSpace);

        await api.patch(`/admin/parking-spaces/${spaceId}`, payload);

        setSuccessMessage("Parking space updated successfully.");
      } else {
        await api.post("/admin/parking-spaces", payload);

        setSuccessMessage("Parking space created successfully.");
      }

      setFormOpen(false);
      setSelectedSpace(null);

      await loadData();
    } catch (error) {
      throw error;
    } finally {
      setSaving(false);
    }
  };

  const toggleSpaceStatus = async (space) => {
    const spaceId = getSpaceId(space);

    if (!spaceId) {
      setPageError("This parking-space record has no valid identifier.");
      return;
    }

    const nextStatus = !Boolean(space.is_active);

    const confirmed = window.confirm(
      nextStatus
        ? `Activate parking space ${space.space_number}?`
        : `Deactivate parking space ${space.space_number}?`
    );

    if (!confirmed) return;

    setPageError("");
    setSuccessMessage("");

    try {
      await api.patch(`/admin/parking-spaces/${spaceId}`, {
        is_active: nextStatus,
      });

      setSuccessMessage(
        nextStatus
          ? "Parking space activated successfully."
          : "Parking space deactivated successfully."
      );

      await loadData();
    } catch (error) {
      console.error("Unable to update parking space:", error);

      setPageError(
        error.response?.data?.detail ||
          "The parking-space status could not be updated."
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

          <h2>Parking spaces</h2>

          <p>
            Manage individual parking spaces across registered truck stops.
          </p>
        </div>

        <div className="admin-heading-actions">
          <button
            type="button"
            className="admin-secondary-button"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            className="admin-primary-button"
            onClick={openCreateForm}
            disabled={truckStops.length === 0}
          >
            <Plus size={17} />
            Add parking space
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
            <ParkingSquare size={20} />
          </div>

          <div>
            <span>Total parking spaces</span>
            <strong>{spaces.length}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <span>Active spaces</span>
            <strong>{activeCount}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <Power size={20} />
          </div>

          <div>
            <span>Inactive spaces</span>
            <strong>{inactiveCount}</strong>
          </div>
        </article>

        <article className="admin-management-stat">
          <div className="admin-stat-icon">
            <MapPin size={20} />
          </div>

          <div>
            <span>Registered truck stops</span>
            <strong>{truckStops.length}</strong>
          </div>
        </article>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar">
          <div>
            <h3>Parking-space records</h3>
            <p>
              {filteredSpaces.length} of {spaces.length} spaces
            </p>
          </div>

          <div className="admin-table-filters">
            <label className="admin-search-field">
              <Search size={17} />

              <input
                type="search"
                placeholder="Search spaces or locations..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <select
              className="admin-filter-select"
              value={stopFilter}
              onChange={(event) => setStopFilter(event.target.value)}
              aria-label="Filter by truck stop"
            >
              <option value="all">All truck stops</option>

              {truckStops.map((stop) => (
                <option
                  key={getStopId(stop)}
                  value={String(getStopId(stop))}
                >
                  {stop.name}
                </option>
              ))}
            </select>

            <select
              className="admin-filter-select"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              aria-label="Filter by space type"
            >
              <option value="all">All types</option>

              {spaceTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>

            <select
              className="admin-filter-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by active status"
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
            <p>Loading parking-space records...</p>
          </div>
        ) : filteredSpaces.length === 0 ? (
          <div className="admin-table-state">
            <ParkingSquare size={25} />
            <strong>No parking spaces found</strong>
            <p>
              {spaces.length === 0
                ? "No parking-space records were returned by the database."
                : "Try changing your search or filters."}
            </p>
          </div>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Space number</th>
                  <th>Truck stop</th>
                  <th>City</th>
                  <th>Space type</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredSpaces.map((space) => {
                  const stop = stopLookup.get(
                    String(space.truck_stop_id)
                  );

                  return (
                    <tr key={getSpaceId(space)}>
                      <td>
                        <div className="admin-stop-name">
                          <strong>{space.space_number}</strong>
                          <small>
                            ID: {getSpaceId(space) ?? "Unavailable"}
                          </small>
                        </div>
                      </td>

                      <td>
                        {stop?.name || `Truck stop #${space.truck_stop_id}`}
                      </td>

                      <td>
                        {stop?.city || "Unavailable"}
                      </td>

                      <td>
                        {formatStatus(space.space_type)}
                      </td>

                      <td>
                        <span
                          className={`admin-status ${
                            space.is_active
                              ? "status-active"
                              : "status-inactive"
                          }`}
                        >
                          {space.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-icon-button"
                            title="Edit parking space"
                            aria-label={`Edit parking space ${space.space_number}`}
                            onClick={() => openEditForm(space)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            className={`admin-icon-button ${
                              space.is_active
                                ? "admin-deactivate-action"
                                : "admin-activate-action"
                            }`}
                            title={
                              space.is_active
                                ? "Deactivate space"
                                : "Activate space"
                            }
                            aria-label={
                              space.is_active
                                ? `Deactivate ${space.space_number}`
                                : `Activate ${space.space_number}`
                            }
                            onClick={() => toggleSpaceStatus(space)}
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

      {formOpen && (
        <ParkingSpaceForm
          initialData={selectedSpace}
          truckStops={truckStops}
          onSubmit={saveSpace}
          onClose={closeForm}
          saving={saving}
        />
      )}
    </div>
  );
}
