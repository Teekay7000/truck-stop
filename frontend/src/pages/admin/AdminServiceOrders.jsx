
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, Eye, X, AlertCircle } from "lucide-react";
import api from "../../services/api";

const getRows = data => Array.isArray(data) ? data : data?.items || data?.service_orders || [];
const money = value => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(Number(value || 0));
const date = value => value ? new Date(value).toLocaleString("en-ZA") : "—";

export default function AdminServiceOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState(null);
  const [items, setItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/admin/service-orders");
      setOrders(getRows(response.data));
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load service orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = orders.filter(order => {
    const term = search.toLowerCase();
    const matches = !term || [
      order.service_order_id,
      order.first_name,
      order.last_name,
      order.user_id,
      order.truck_stop_name,
    ].some(value => String(value || "").toLowerCase().includes(term));
    return matches && (status === "all" || order.order_status === status);
  });

  const viewOrder = (order) => {
    setSelected(order);
    setItems(Array.isArray(order.items) ? order.items : []);
    setItemsLoading(false);
  };

  const updateStatus = async (order, nextStatus) => {
    if (!window.confirm(`Change order #${order.service_order_id} to ${nextStatus}?`)) return;
    setError("");
    setMessage("");
    try {
      await api.patch(`/admin/service-orders/${order.service_order_id}/status`, { order_status: nextStatus });
      setMessage("Service order status updated.");
      await load();
      if (selected?.service_order_id === order.service_order_id) {
        setSelected({ ...selected, order_status: nextStatus });
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Could not update service order.");
    }
  };

  return (
    <div className="admin-page">
      <section className="admin-page-heading">
        <div><span className="admin-section-eyebrow">PLATFORM MANAGEMENT</span><h2>Service orders</h2><p>Monitor driver purchases and service-order activity.</p></div>
        <button className="admin-secondary-button" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
      </section>

      {error && <div className="admin-error-message"><AlertCircle size={18} />{error}</div>}
      {message && <div className="admin-success-message">{message}</div>}

      <section className="admin-management-stats">
        <article className="admin-management-stat"><div><span>Total orders</span><strong>{orders.length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Pending</span><strong>{orders.filter(x => x.order_status === "pending").length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Completed</span><strong>{orders.filter(x => x.order_status === "completed").length}</strong></div></article>
        <article className="admin-management-stat"><div><span>Cancelled</span><strong>{orders.filter(x => x.order_status === "cancelled").length}</strong></div></article>
      </section>

      <section className="admin-panel admin-table-panel">
        <div className="admin-table-toolbar"><div><h3>Service-order records</h3><p>{filtered.length} orders</p></div>
          <div className="admin-table-filters">
            <label className="admin-search-field"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search orders..." /></label>
            <select className="admin-filter-select" value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="processing">Processing</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select>
          </div>
        </div>
        {loading ? <div className="admin-table-state">Loading service orders...</div> : (
          <div className="admin-table-scroll"><table className="admin-data-table">
            <thead><tr><th>Order</th><th>Driver</th><th>Truck stop</th><th>Created</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{filtered.map(order => <tr key={order.service_order_id}>
              <td>#{order.service_order_id}</td><td>{[order.first_name, order.last_name].filter(Boolean).join(" ") || `Driver #${order.driver_id}`}</td><td>{order.truck_stop_name || `Stop #${order.truck_stop_id}`}</td><td>{date(order.created_at)}</td><td>{order.total_amount != null ? money(order.total_amount) : "—"}</td>
              <td><span className={`admin-status status-${order.order_status}`}>{order.order_status}</span></td>
              <td><div className="admin-row-actions">
                <button className="admin-icon-button" title="View order" onClick={() => viewOrder(order)}><Eye size={16} /></button>
                <select className="admin-filter-select" aria-label="Update order status" value={order.order_status} onChange={e => updateStatus(order, e.target.value)}>
                  <option value="pending">Pending</option><option value="processing">Processing</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
                </select>
              </div></td>
            </tr>)}</tbody>
          </table>{!filtered.length && <div className="admin-table-state">No service orders found.</div>}</div>
        )}
      </section>

      {selected && <div className="admin-modal-backdrop"><section className="admin-modal">
        <div className="admin-modal-heading"><div><span className="admin-section-eyebrow">ORDER DETAILS</span><h3>Order #{selected.service_order_id}</h3><p>{[selected.first_name, selected.last_name].filter(Boolean).join(" ") || `Driver #${selected.driver_id}`}</p></div><button className="admin-icon-button" onClick={() => setSelected(null)}><X size={18} /></button></div>
        <p><strong>Truck stop:</strong> {selected.truck_stop_name || selected.truck_stop_id}</p>
        <p><strong>Status:</strong> {selected.order_status}</p>
        <p><strong>Total:</strong> {selected.total_amount != null ? money(selected.total_amount) : "Not provided by the admin list endpoint"}</p>
        <h4>Order items</h4>
        {itemsLoading ? <p>Loading items...</p> : items.length ? <div className="admin-table-scroll"><table className="admin-data-table"><thead><tr><th>Service</th><th>Quantity</th><th>Unit price</th><th>Subtotal</th></tr></thead><tbody>{items.map(item => <tr key={item.service_order_item_id}><td>{item.service_name || `Service #${item.service_id}`}</td><td>{item.quantity}</td><td>{money(item.unit_price)}</td><td>{money(item.subtotal)}</td></tr>)}</tbody></table></div> : <p>Item details are not included in the current administrator order-list response.</p>}
        <div className="admin-modal-actions"><button className="admin-primary-button" onClick={() => setSelected(null)}>Close</button></div>
      </section></div>}
    </div>
  );
}
