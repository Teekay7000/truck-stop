
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, Bell, Send, AlertCircle } from "lucide-react";
import api from "../../services/api";

const getRows = data => Array.isArray(data) ? data : data?.items || data?.notifications || [];
const date = value => value ? new Date(value).toLocaleString("en-ZA") : "—";

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ user_id: "", title: "", message: "", type: "announcement" });
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/admin/notifications");
      setNotifications(getRows(response.data));
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = notifications.filter(item =>
    `${item.title || ""} ${item.message || ""} ${item.type || ""}`.toLowerCase().includes(search.toLowerCase())
  );

  const sendAnnouncement = async event => {
    event.preventDefault();
    if (!form.title.trim() || !form.message.trim()) {
      setError("Enter both a notification title and message.");
      return;
    }

    setSending(true);
    setError("");
    setMessage("");
    try {
      await api.post("/admin/notifications", {
        user_id: Number(form.user_id),
        title: form.title.trim(),
        message: form.message.trim(),
        type: form.type,
      });
      setMessage("Announcement submitted successfully.");
      setForm({ user_id: "", title: "", message: "", type: "announcement" });
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not send announcement.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="admin-page">
      <section className="admin-page-heading">
        <div><span className="admin-section-eyebrow">PLATFORM MANAGEMENT</span><h2>Notifications</h2><p>Review notifications and communicate platform announcements.</p></div>
        <button className="admin-secondary-button" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
      </section>

      {error && <div className="admin-error-message"><AlertCircle size={18} />{error}</div>}
      {message && <div className="admin-success-message">{message}</div>}

      <section className="admin-management-stats">
        <article className="admin-management-stat"><Bell size={20} /><div><span>Total notifications</span><strong>{notifications.length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Unread</span><strong>{notifications.filter(n => !n.is_read).length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Read</span><strong>{notifications.filter(n => n.is_read).length}</strong></div></article>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar"><div><h3>Send announcement</h3><p>Send an in-app notification to one registered user by user ID.</p></div></div>
        <form onSubmit={sendAnnouncement} className="admin-form-grid admin-notification-form">
          <label className="admin-form-field"><span>Recipient user ID</span><input type="number" min="1" required value={form.user_id} onChange={e => setForm({ ...form, user_id: e.target.value })} /></label>
          <label className="admin-form-field"><span>Title</span><input required maxLength={150} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
          <label className="admin-form-field"><span>Notification type</span><select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}><option value="announcement">Announcement</option><option value="information">Information</option><option value="warning">Warning</option><option value="system">System</option></select></label>
          <label className="admin-form-field admin-field-full"><span>Message</span><textarea required rows={4} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} /></label>
          <div className="admin-field-full"><button className="admin-primary-button" disabled={sending}><Send size={16} /> {sending ? "Sending..." : "Send announcement"}</button></div>
        </form>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar"><div><h3>Notification records</h3><p>{filtered.length} notifications</p></div><label className="admin-search-field"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search notifications..." /></label></div>
        {loading ? <div className="admin-table-state">Loading notifications...</div> : (
          <div className="admin-table-scroll"><table className="admin-data-table">
            <thead><tr><th>Title</th><th>Message</th><th>Recipient</th><th>Type</th><th>Date</th><th>Status</th></tr></thead>
            <tbody>{filtered.map(item => <tr key={item.notification_id}>
              <td><strong>{item.title}</strong></td><td>{item.message}</td><td>{item.user_id ? `User #${item.user_id}` : "Platform announcement"}</td><td>{item.type}</td><td>{date(item.created_at)}</td>
              <td><span className={`admin-status ${item.is_read ? "status-active" : "status-pending"}`}>{item.is_read ? "Read" : "Unread"}</span></td>
            </tr>)}</tbody>
          </table>{!filtered.length && <div className="admin-table-state">No notifications found.</div>}</div>
        )}
      </section>
    </div>
  );
}
