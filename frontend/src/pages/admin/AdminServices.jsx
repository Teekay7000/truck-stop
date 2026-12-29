
import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Search, Pencil, Power, Trash2, X, AlertCircle } from "lucide-react";
import api from "../../services/api";

const emptyForm = { truck_stop_id: "", service_name: "", description: "", price: "", is_available: true };
const getRows = data => Array.isArray(data) ? data : data?.items || data?.services || [];

export default function AdminServices() {
  const [services, setServices] = useState([]);
  const [stops, setStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [serviceResponse, stopResponse] = await Promise.all([
        api.get("/admin/services"),
        api.get("/admin/truck-stops"),
      ]);
      setServices(getRows(serviceResponse.data));
      setStops(getRows(stopResponse.data));
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load services.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const stopName = id => stops.find(stop => String(stop.truck_stop_id ?? stop.id) === String(id))?.name || `Truck stop #${id}`;
  const filtered = services.filter(item => `${item.service_name} ${item.description || ""} ${stopName(item.truck_stop_id)}`.toLowerCase().includes(search.toLowerCase()));

  const openForm = item => {
    setEditing(item || null);
    setForm(item ? {
      truck_stop_id: String(item.truck_stop_id),
      service_name: item.service_name || "",
      description: item.description || "",
      price: String(item.price ?? ""),
      is_available: Boolean(item.is_available),
    } : { ...emptyForm });
    setFormOpen(true);
    setError("");
  };

  const save = async event => {
    event.preventDefault();
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a valid non-negative service price.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = { ...form, truck_stop_id: Number(form.truck_stop_id), price };
      if (editing) {
        await api.patch(`/admin/services/${editing.service_id}`, { service_name: payload.service_name, description: payload.description, price: payload.price, is_available: payload.is_available });
        setMessage("Service updated.");
      } else {
        await api.post("/admin/services", payload);
        setMessage("Service created.");
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save service.");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async item => {
    try {
      await api.patch(`/admin/services/${item.service_id}`, { is_available: !item.is_available });
      setMessage("Service availability updated.");
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not update service.");
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete ${item.service_name}?`)) return;
    setError("");
    setMessage("");
    try {
      await api.delete(`/admin/services/${item.service_id}`);
      setMessage("Service deleted.");
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not delete service.");
    }
  };

  return (
    <div className="admin-page">
      <section className="admin-page-heading">
        <div><span className="admin-section-eyebrow">PLATFORM MANAGEMENT</span><h2>Services</h2><p>Manage services drivers can purchase at truck stops.</p></div>
        <div className="admin-heading-actions">
          <button className="admin-secondary-button" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
          <button className="admin-primary-button" onClick={() => openForm()} disabled={!stops.length}><Plus size={16} /> Add service</button>
        </div>
      </section>

      {error && <div className="admin-error-message"><AlertCircle size={18} />{error}</div>}
      {message && <div className="admin-success-message">{message}</div>}

      <section className="admin-management-stats">
        <article className="admin-management-stat"><div><span>Total services</span><strong>{services.length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Available</span><strong>{services.filter(x => x.is_available).length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Unavailable</span><strong>{services.filter(x => !x.is_available).length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Truck stops</span><strong>{stops.length}</strong></div></article>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar"><div><h3>Service catalogue</h3><p>{filtered.length} services</p></div><label className="admin-search-field"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search services..." /></label></div>
        {loading ? <div className="admin-table-state">Loading services...</div> : (
          <div className="admin-table-scroll"><table className="admin-data-table">
            <thead><tr><th>Service</th><th>Truck stop</th><th>Description</th><th>Price</th><th>Availability</th><th>Actions</th></tr></thead>
            <tbody>{filtered.map(item => <tr key={item.service_id}>
              <td><strong>{item.service_name}</strong></td><td>{stopName(item.truck_stop_id)}</td><td>{item.description || "—"}</td>
              <td>{new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(item.price || 0))}</td>
              <td><span className={`admin-status ${item.is_available ? "status-active" : "status-inactive"}`}>{item.is_available ? "Available" : "Unavailable"}</span></td>
              <td><div className="admin-row-actions"><button className="admin-icon-button" title="Edit service" onClick={() => openForm(item)}><Pencil size={16} /></button><button className="admin-icon-button" title="Toggle availability" onClick={() => toggle(item)}><Power size={16} /></button><button className="admin-icon-button" title="Delete service" onClick={() => remove(item)}><Trash2 size={16} /></button></div></td>
            </tr>)}</tbody>
          </table>{!filtered.length && <div className="admin-table-state">No services found.</div>}</div>
        )}
      </section>

      {formOpen && <div className="admin-modal-backdrop"><section className="admin-modal">
        <div className="admin-modal-heading"><div><span className="admin-section-eyebrow">SERVICE RECORD</span><h3>{editing ? "Edit service" : "Add service"}</h3></div><button className="admin-icon-button" onClick={() => setFormOpen(false)}><X size={18} /></button></div>
        <form onSubmit={save}><div className="admin-form-grid">
          <label className="admin-form-field admin-field-full"><span>Truck stop</span><select required disabled={Boolean(editing)} value={form.truck_stop_id} onChange={e => setForm({ ...form, truck_stop_id: e.target.value })}><option value="">Select truck stop</option>{stops.map(stop => <option key={stop.truck_stop_id ?? stop.id} value={stop.truck_stop_id ?? stop.id}>{stop.name}</option>)}</select></label>
          <label className="admin-form-field"><span>Service name</span><input required value={form.service_name} onChange={e => setForm({ ...form, service_name: e.target.value })} /></label>
          <label className="admin-form-field"><span>Price (ZAR)</span><input type="number" min="0" step="0.01" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} /></label>
          <label className="admin-form-field admin-field-full"><span>Description</span><textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
          <label className="admin-form-checkbox"><input type="checkbox" checked={form.is_available} onChange={e => setForm({ ...form, is_available: e.target.checked })} /> Available to drivers</label>
        </div><div className="admin-modal-actions"><button type="button" className="admin-cancel-button" onClick={() => setFormOpen(false)}>Cancel</button><button className="admin-primary-button" disabled={saving}>{saving ? "Saving..." : "Save service"}</button></div></form>
      </section></div>}
    </div>
  );
}
