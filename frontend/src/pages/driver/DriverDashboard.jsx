import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Truck,
  CalendarCheck,
  MapPin,
  ArrowRight,
  Plus,
  Clock3,
  CircleAlert,
} from "lucide-react";
import api from "../../services/api";

function formatDate(value) {
  if (!value) return "Not scheduled";
  return new Date(value).toLocaleString("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function DriverDashboard() {
  const [bookings, setBookings] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const results = await Promise.allSettled([
          api.get("/bookings/"),
          api.get("/trucks/"),
          api.get("/drivers/me"),
        ]);

        if (results[0].status === "fulfilled") {
          setBookings(Array.isArray(results[0].value.data)
            ? results[0].value.data
            : results[0].value.data.items || []);
        }

        if (results[1].status === "fulfilled") {
          setTrucks(Array.isArray(results[1].value.data)
            ? results[1].value.data
            : results[1].value.data.items || []);
        }

        if (results[2].status === "fulfilled") {
          setProfile(results[2].value.data);
        }

        const failures = results.filter((item) => item.status === "rejected");

        if (failures.length === results.length) {
          setError("We could not load your dashboard. Please try again.");
        }
      } catch {
        setError("Unable to load dashboard information.");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const upcomingBookings = bookings
    .filter((booking) =>
      ["pending", "confirmed", "checked_in"].includes(booking.booking_status)
    )
    .sort((a, b) => new Date(a.arrival_time) - new Date(b.arrival_time))
    .slice(0, 4);

  if (loading) {
    return <div className="dashboard-loading">Loading your dashboard...</div>;
  }

  return (
    <div className="dashboard-page">
      <section className="welcome-row">
        <div>
          <div className="section-kicker">YOUR JOURNEY STARTS HERE</div>
          <h2>Welcome back{profile?.first_name ? `, ${profile.first_name}` : ""}.</h2>
          <p>Manage your vehicle, discover truck stops and keep track of your reservations.</p>
        </div>

        <Link to="/dashboard/stops" className="button button-primary">
          <MapPin size={17} /> Find a truck stop
        </Link>
      </section>

      {error && <div className="dashboard-alert"><CircleAlert size={18} />{error}</div>}

      <section className="dashboard-stat-grid">
        <article className="dashboard-stat">
          <div className="stat-icon"><Truck size={20} /></div>
          <span>Registered trucks</span>
          <strong>{trucks.length}</strong>
          <Link to="/dashboard/trucks">Manage trucks <ArrowRight size={14} /></Link>
        </article>

        <article className="dashboard-stat">
          <div className="stat-icon"><CalendarCheck size={20} /></div>
          <span>Total bookings</span>
          <strong>{bookings.length}</strong>
          <Link to="/dashboard/bookings">View bookings <ArrowRight size={14} /></Link>
        </article>

        <article className="dashboard-stat">
          <div className="stat-icon"><MapPin size={20} /></div>
          <span>Active reservations</span>
          <strong>{upcomingBookings.length}</strong>
          <Link to="/dashboard/bookings">See reservations <ArrowRight size={14} /></Link>
        </article>
      </section>

      <section className="dashboard-columns">
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h3>Upcoming bookings</h3>
              <p>Your next scheduled stops</p>
            </div>
            <Link to="/dashboard/bookings" className="panel-link">View all</Link>
          </div>

          {upcomingBookings.length === 0 ? (
            <div className="empty-state">
              <CalendarCheck size={28} />
              <h4>No upcoming bookings</h4>
              <p>Your reservations will appear here after you book a parking space.</p>
              <Link to="/dashboard/stops" className="button button-primary">
                Find available parking
              </Link>
            </div>
          ) : (
            <div className="booking-preview-list">
              {upcomingBookings.map((booking) => (
                <article className="booking-preview" key={booking.booking_id}>
                  <div className="booking-date-icon"><Clock3 size={19} /></div>
                  <div className="booking-preview-info">
                    <strong>{booking.truck_stop_name || `Truck stop #${booking.truck_stop_id}`}</strong>
                    <span>{formatDate(booking.arrival_time)}</span>
                  </div>
                  <span className={`status-pill status-${booking.booking_status}`}>
                    {booking.booking_status?.replace("_", " ")}
                  </span>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="dashboard-panel quick-actions-panel">
          <div className="panel-heading">
            <div>
              <h3>Quick actions</h3>
              <p>Common driver tasks</p>
            </div>
          </div>

          <Link to="/dashboard/profile" className="quick-action">
            <span className="quick-action-icon"><Plus size={18} /></span>
            <span><strong>Complete driver profile</strong><small>Add your driving credentials</small></span>
            <ArrowRight size={17} />
          </Link>

          <Link to="/dashboard/trucks" className="quick-action">
            <span className="quick-action-icon"><Truck size={18} /></span>
            <span><strong>Register a truck</strong><small>Add your vehicle details</small></span>
            <ArrowRight size={17} />
          </Link>

          <Link to="/dashboard/stops" className="quick-action">
            <span className="quick-action-icon"><MapPin size={18} /></span>
            <span><strong>Discover truck stops</strong><small>Find parking along your route</small></span>
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </div>
  );
}