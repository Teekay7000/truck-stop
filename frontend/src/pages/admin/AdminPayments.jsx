
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, AlertCircle } from "lucide-react";
import api from "../../services/api";

const getRows = data => Array.isArray(data) ? data : data?.items || data?.payments || [];
const money = value => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(value || 0));

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/admin/payments");
      setPayments(getRows(response.data));
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load payment records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = payments.filter(payment => {
    const term = search.toLowerCase();
    const matches = !term || [
      payment.payment_reference,
      payment.payment_method,
      payment.booking_id,
      payment.service_order_id,
      payment.driver_name,
    ].some(value => String(value || "").toLowerCase().includes(term));
    return matches && (status === "all" || payment.payment_status === status);
  });

  const updateStatus = async (payment, nextStatus) => {
    if (!window.confirm(`Update payment #${payment.payment_id} to ${nextStatus}?`)) return;
    setError("");
    setMessage("");
    try {
      await api.patch(`/admin/payments/${payment.payment_id}/status`, { payment_status: nextStatus });
      setMessage("Payment record status updated.");
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not update payment record.");
    }
  };

  const totalAmount = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const successfulAmount = payments.filter(p => p.payment_status === "paid").reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <div className="admin-page">
      <section className="admin-page-heading">
        <div><span className="admin-section-eyebrow">PLATFORM MANAGEMENT</span><h2>Payments</h2><p>Review payment records linked to bookings and service orders.</p></div>
        <button className="admin-secondary-button" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
      </section>

      {error && <div className="admin-error-message"><AlertCircle size={18} />{error}</div>}
      {message && <div className="admin-success-message">{message}</div>}

      <section className="admin-management-stats">
        <article className="admin-management-stat"><div><span>Payment records</span><strong>{payments.length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Recorded amount</span><strong>{money(totalAmount)}</strong></div></article>
        <article className="admin-management-stat"><div><span>Paid amount</span><strong>{money(successfulAmount)}</strong></div></article>
        <article className="admin-management-stat"><div><span>Pending payments</span><strong>{payments.filter(p => p.payment_status === "pending").length}</strong></div></article>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar"><div><h3>Payment records</h3><p>{filtered.length} payments</p></div>
          <div className="admin-table-filters">
            <label className="admin-search-field"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search reference or ID..." /></label>
            <select className="admin-filter-select" value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select>
          </div>
        </div>
        {loading ? <div className="admin-table-state">Loading payment records...</div> : (
          <div className="admin-table-scroll"><table className="admin-data-table">
            <thead><tr><th>Payment</th><th>Reference</th><th>Booking</th><th>Service order</th><th>Method</th><th>Amount</th><th>Status</th><th>Update</th></tr></thead>
            <tbody>{filtered.map(payment => <tr key={payment.payment_id}>
              <td>#{payment.payment_id}</td><td>{payment.payment_reference || "—"}</td><td>{payment.booking_id || "—"}</td><td>{payment.service_order_id || "—"}</td><td>{payment.payment_method || "—"}</td><td>{money(payment.amount)}</td>
              <td><span className={`admin-status status-${payment.payment_status}`}>{payment.payment_status}</span></td>
              <td><select className="admin-filter-select" aria-label="Update payment status" value={payment.payment_status} onChange={e => updateStatus(payment, e.target.value)}><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select></td>
            </tr>)}</tbody>
          </table>{!filtered.length && <div className="admin-table-state">No payment records found.</div>}</div>
        )}
      </section>
    </div>
  );
}
