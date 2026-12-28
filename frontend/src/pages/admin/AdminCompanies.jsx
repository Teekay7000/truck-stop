
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, Building2, Plus, Pencil, X, AlertCircle } from "lucide-react";
import api from "../../services/api";

const emptyForm = {
  company_name: "",
  registration_number: "",
  email: "",
  phone_number: "",
  address: "",
  verification_status: "pending",
};

function getRecords(data) {
  return Array.isArray(data) ? data : data?.items || data?.companies || [];
}

export default function AdminCompanies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/admin/companies");
      setCompanies(getRecords(response.data));
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load companies.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => companies.filter((company) => {
    const term = search.toLowerCase().trim();
    const matchesSearch = !term || [
      company.company_name,
      company.registration_number,
      company.email,
      company.phone_number,
    ].some(value => String(value || "").toLowerCase().includes(term));
    return matchesSearch && (status === "all" || company.verification_status === status);
  }), [companies, search, status]);

  const openForm = (company = null) => {
    setEditing(company);
    setForm(company ? {
      company_name: company.company_name || "",
      registration_number: company.registration_number || "",
      email: company.email || "",
      phone_number: company.phone_number || "",
      address: company.address || "",
      verification_status: company.verification_status || "pending",
    } : { ...emptyForm });
    setFormOpen(true);
    setError("");
    setMessage("");
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
    setForm({ ...emptyForm });
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (editing) {
        await api.patch(`/admin/companies/${editing.company_id}`, form);
        setMessage("Company updated.");
      } else {
        await api.post("/admin/companies", form);
        setMessage("Company created.");
      }
      setFormOpen(false);
      setEditing(null);
      setForm({ ...emptyForm });
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save company.");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (company, nextStatus) => {
    if (!window.confirm(`Change ${company.company_name} to ${nextStatus}?`)) return;
    setError("");
    setMessage("");
    try {
      await api.patch(`/admin/companies/${company.company_id}`, {
        verification_status: nextStatus,
      });
      setMessage("Company verification status updated.");
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not update verification status.");
    }
  };

  return (
    <div className="admin-page">
      <section className="admin-page-heading">
        <div><span className="admin-section-eyebrow">PLATFORM MANAGEMENT</span><h2>Companies</h2><p>Manage companies associated with registered drivers.</p></div>
        <div className="admin-heading-actions">
          <button className="admin-secondary-button" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
          <button className="admin-primary-button" onClick={() => openForm()}><Plus size={16} /> Add company</button>
        </div>
      </section>

      {error && <div className="admin-error-message"><AlertCircle size={18} />{error}</div>}
      {message && <div className="admin-success-message">{message}</div>}

      <section className="admin-management-stats">
        <article className="admin-management-stat"><Building2 size={20} /><div><span>Total companies</span><strong>{companies.length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Verified</span><strong>{companies.filter(c => c.verification_status === "verified").length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Pending</span><strong>{companies.filter(c => c.verification_status === "pending").length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Rejected</span><strong>{companies.filter(c => c.verification_status === "rejected").length}</strong></div></article>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar">
          <div><h3>Company records</h3><p>{filtered.length} of {companies.length} companies</p></div>
          <div className="admin-table-filters">
            <label className="admin-search-field"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search companies..." /></label>
            <select className="admin-filter-select" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="all">All statuses</option><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
        {loading ? <div className="admin-table-state">Loading companies...</div> : (
          <div className="admin-table-scroll">
            <table className="admin-data-table">
              <thead><tr><th>Company</th><th>Registration</th><th>Email</th><th>Phone</th><th>Verification</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map(company => <tr key={company.company_id}>
                  <td><strong>{company.company_name}</strong></td><td>{company.registration_number || "—"}</td><td>{company.email || "—"}</td><td>{company.phone_number || "—"}</td>
                  <td><span className={`admin-status status-${company.verification_status}`}>{company.verification_status}</span></td>
                  <td><div className="admin-row-actions">
                    <button className="admin-icon-button" title="Edit" onClick={() => openForm(company)}><Pencil size={16} /></button>
                    <select className="admin-filter-select" aria-label="Change verification status" value={company.verification_status} onChange={e => updateStatus(company, e.target.value)}>
                      <option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option>
                    </select>
                  </div></td>
                </tr>)}
              </tbody>
            </table>
            {!filtered.length && <div className="admin-table-state">No company records found.</div>}
          </div>
        )}
      </section>

      {formOpen && <div className="admin-modal-backdrop">
        <section className="admin-modal">
          <div className="admin-modal-heading"><div><span className="admin-section-eyebrow">COMPANY RECORD</span><h3>{editing ? "Edit company" : "Add company"}</h3></div><button className="admin-icon-button" onClick={closeForm}><X size={18} /></button></div>
          <form onSubmit={save}>
            <div className="admin-form-grid">
              {[
                ["company_name", "Company name", true],
                ["registration_number", "Registration number", false],
                ["email", "Email", false],
                ["phone_number", "Phone number", false],
                ["address", "Address", false],
              ].map(([name, label, required]) => <label className="admin-form-field" key={name}><span>{label}</span><input name={name} value={form[name]} required={required} onChange={e => setForm(current => ({ ...current, [name]: e.target.value }))} /></label>)}
              <label className="admin-form-field"><span>Verification status</span><select value={form.verification_status} onChange={e => setForm(current => ({ ...current, verification_status: e.target.value }))}><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option></select></label>
            </div>
            <div className="admin-modal-actions"><button type="button" className="admin-cancel-button" onClick={closeForm}>Cancel</button><button className="admin-primary-button" disabled={saving}>{saving ? "Saving..." : "Save company"}</button></div>
          </form>
        </section>
      </div>}
    </div>
  );
}
