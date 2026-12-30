
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  CalendarDays,
  MapPin,
  ParkingSquare,
  RefreshCw,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import api from "../../services/api";

const statisticCards = [
  {
    key: "truck_stops",
    title: "Truck stops",
    description: "Total registered locations",
    icon: MapPin,
    format: "number",
  },
  {
    key: "drivers",
    title: "Registered drivers",
    description: "Driver accounts on the platform",
    icon: Users,
    format: "number",
  },
  {
    key: "trucks",
    title: "Registered trucks",
    description: "Trucks registered by drivers",
    icon: Truck,
    format: "number",
  },
  {
    key: "active_bookings",
    title: "Active bookings",
    description: "Pending, confirmed and checked-in reservations",
    icon: CalendarDays,
    format: "number",
  },
  {
    key: "parking_spaces",
    title: "Parking spaces",
    description: "Total registered spaces",
    icon: ParkingSquare,
    format: "number",
  },
  {
    key: "pending_payments",
    title: "Pending payments",
    description: "Payment records awaiting settlement",
    icon: Wallet,
    format: "number",
  },
];

function formatNumber(value) {
  if (value === null || value === undefined) {
    return "—";
  }

  return new Intl.NumberFormat("en-ZA").format(Number(value));
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getActivityDescription(item) {
  if (item.description) return item.description;

  const entity = item.entity_type || "record";
  const identifier = item.entity_id ? ` #${item.entity_id}` : "";

  return `${entity}${identifier}`;
}

function StatCard({ card, value }) {
  const Icon = card.icon;

  const displayValue = formatNumber(value);

  return (
    <article className="admin-stat-card">
      <div className="admin-stat-card-top">
        <span>{card.title}</span>

        <div className="admin-stat-icon">
          <Icon size={20} strokeWidth={1.8} />
        </div>
      </div>

      <strong className="admin-stat-value">
        {displayValue}
      </strong>

      <span className="admin-stat-description">
        {card.description}
      </span>
    </article>
  );
}

export default function AdminOverview() {
  const [summary, setSummary] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [summaryResponse, activityResponse] = await Promise.all([
        api.get("/admin/dashboard/summary"),
        api.get("/admin/audit-logs", {
          params: { limit: 6 },
        }),
      ]);

      setSummary(summaryResponse.data);

      const activityData = activityResponse.data;

      setActivity(
        Array.isArray(activityData)
          ? activityData
          : activityData?.items || activityData?.results || []
      );
    } catch (requestError) {
      console.error(
        "Unable to load administrator dashboard:",
        requestError
      );

      setError(
        requestError.response?.data?.detail ||
          "Dashboard data could not be loaded. The required administrator API endpoints may not yet be available."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalSpaces = Number(summary?.parking_spaces || 0);

  return (
    <div className="admin-page">
      <section className="admin-page-heading">
        <div>
          <span className="admin-section-eyebrow">
            PLATFORM OVERVIEW
          </span>

          <h2>Administration overview</h2>

          <p>
            Monitor truck stops, drivers, trucks, bookings and platform
            activity.
          </p>
        </div>

        <button
          type="button"
          className="admin-secondary-button"
          onClick={loadDashboard}
          disabled={loading}
        >
          <RefreshCw
            size={16}
            className={loading ? "admin-refresh-icon" : ""}
          />
          {loading ? "Refreshing..." : "Refresh data"}
        </button>
      </section>

      {error && (
        <div className="admin-error-message" role="alert">
          <AlertCircle size={19} />
          <span>{error}</span>
        </div>
      )}

      <section className="admin-stat-grid">
        {statisticCards.map((card) => (
          <StatCard
            key={card.key}
            card={card}
            value={summary?.[card.key]}
          />
        ))}
      </section>

      <section className="admin-overview-grid">
        <article className="admin-panel occupancy-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-section-eyebrow">
                PARKING CAPACITY
              </span>
              <h3>Platform occupancy</h3>
            </div>

            <ParkingSquare size={21} />
          </div>

          {loading ? (
            <p className="admin-empty-state">
              Loading parking information...
            </p>
          ) : summary ? (
            <div className="admin-empty-state">
              <p>The current dashboard API reports registered parking capacity, but does not yet return live occupied-space counts.</p>
              <p><strong>{formatNumber(totalSpaces)}</strong> registered parking spaces</p>
            </div>
          ) : (
            <p className="admin-empty-state">Parking information is unavailable.</p>
          )}

          {summary && (
            <div className="occupancy-extra">
              <span>Approved active truck stops</span>
              <strong>
                {formatNumber(summary.approved_truck_stops)}
              </strong>
            </div>
          )}
        </article>

        <article className="admin-panel activity-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-section-eyebrow">
                PLATFORM RECORDS
              </span>
              <h3>Recent activity</h3>
            </div>

            <Activity size={21} />
          </div>

          {loading ? (
            <p className="admin-empty-state">
              Loading recent activity...
            </p>
          ) : activity.length === 0 ? (
            <div className="admin-empty-state">
              No audit log records were returned.
            </div>
          ) : (
            <div className="admin-activity-list">
              {activity.map((item, index) => (
                <div
                  className="admin-activity-item"
                  key={
                    item.audit_log_id ||
                    item.id ||
                    `${item.action}-${item.timestamp}-${index}`
                  }
                >
                  <div className="admin-activity-icon">
                    <Activity size={16} />
                  </div>

                  <div className="admin-activity-details">
                    <strong>
                      {item.action || "Platform activity"}
                    </strong>

                    <p>{getActivityDescription(item)}</p>

                    <small>
                      {formatDate(item.created_at || item.timestamp)}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
