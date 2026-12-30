
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, ClipboardList, AlertCircle } from "lucide-react";
import api from "../../services/api";

const getRows = data => Array.isArray(data) ? data : data?.items || data?.audit_logs || [];
const date = value => value ? new Date(value).toLocaleString("en-ZA") : "—";

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/admin/audit-logs");
      setLogs(getRows(response.data));
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load audit logs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const entityTypes = [...new Set(logs.map(log => log.entity_type).filter(Boolean))];

  const filtered = logs.filter(log => {
    const term = search.toLowerCase();
    const matchesSearch = !term || [
      log.action,
      log.entity_type,
      log.description,
      log.user_email,
      log.ip_address,
      log.entity_id,
    ].some(value => String(value || "").toLowerCase().includes(term));
    return matchesSearch && (entityFilter === "all" || log.entity_type === entityFilter);
  });

  return (
    <div className="admin-page">
      <section className="admin-page-heading">
        <div><span className="admin-section-eyebrow">PLATFORM SECURITY</span><h2>Audit logs</h2><p>Review administrator and platform activity recorded by the system.</p></div>
        <button className="admin-secondary-button" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
      </section>

      {error && <div className="admin-error-message"><AlertCircle size={18} />{error}</div>}

      <section className="admin-management-stats">
        <article className="admin-management-stat"><ClipboardList size={20} /><div><span>Total audit records</span><strong>{logs.length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Entity types</span><strong>{entityTypes.length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Users represented</span><strong>{new Set(logs.map(log => log.user_id).filter(Boolean)).size}</strong></div></article>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar">
          <div><h3>Platform activity history</h3><p>{filtered.length} of {logs.length} records</p></div>
          <div className="admin-table-filters">
            <label className="admin-search-field"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search audit records..." /></label>
            <select className="admin-filter-select" value={entityFilter} onChange={e => setEntityFilter(e.target.value)}><option value="all">All entities</option>{entityTypes.map(type => <option key={type} value={type}>{type}</option>)}</select>
          </div>
        </div>

        {loading ? <div className="admin-table-state">Loading audit records...</div> : (
          <div className="admin-table-scroll"><table className="admin-data-table">
            <thead><tr><th>Date and time</th><th>User</th><th>Action</th><th>Entity</th><th>Record ID</th><th>Description</th><th>IP address</th></tr></thead>
            <tbody>{filtered.map(log => <tr key={log.audit_log_id}>
              <td>{date(log.created_at || log.timestamp)}</td>
              <td>{log.user_email || (log.user_id ? `User #${log.user_id}` : "System")}</td>
              <td><strong>{log.action}</strong></td>
              <td>{log.entity_type || "—"}</td>
              <td>{log.entity_id || "—"}</td>
              <td>{log.description || "—"}</td>
              <td>{log.ip_address || "—"}</td>
            </tr>)}</tbody>
          </table>{!filtered.length && <div className="admin-table-state">No audit records found.</div>}</div>
        )}
      </section>
    </div>
  );
}
