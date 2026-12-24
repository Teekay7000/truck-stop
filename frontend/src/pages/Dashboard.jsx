
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./Dashboard.css";

const getList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

const getError = (error) =>
  error.response?.data?.detail ||
  error.message ||
  "Something went wrong. Please try again.";

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState("overview");
  const [bookings, setBookings] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [truckStops, setTruckStops] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingTrucks, setLoadingTrucks] = useState(false);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");

  const [truckId, setTruckId] = useState("");
  const [truckStopId, setTruckStopId] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [availableSpaces, setAvailableSpaces] = useState([]);
  const [parkingSpaceId, setParkingSpaceId] = useState("");

  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const firstName = user?.first_name || "Driver";

  // Load the driver's trucks independently.
  const loadTrucks = useCallback(async () => {
    setLoadingTrucks(true);

    try {
      const response = await api.get("/trucks/");
      const truckList = getList(response.data);

      setTrucks(truckList);

      return truckList;
    } catch (error) {
      setTrucks([]);
      setPageError(`Unable to load trucks: ${getError(error)}`);

      return [];
    } finally {
      setLoadingTrucks(false);
    }
  }, []);

  // Load dashboard information.
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setPageError("");

    const results = await Promise.allSettled([
      api.get("/bookings/"),
      api.get("/trucks/"),
      api.get("/truck-stops/"),
    ]);

    const errors = [];

    if (results[0].status === "fulfilled") {
      setBookings(getList(results[0].value.data));
    } else {
      setBookings([]);
      errors.push(`Bookings: ${getError(results[0].reason)}`);
    }

    if (results[1].status === "fulfilled") {
      setTrucks(getList(results[1].value.data));
    } else {
      setTrucks([]);
      errors.push(`Trucks: ${getError(results[1].reason)}`);
    }

    if (results[2].status === "fulfilled") {
      setTruckStops(getList(results[2].value.data));
    } else {
      setTruckStops([]);
      errors.push(`Truck stops: ${getError(results[2].reason)}`);
    }

    if (errors.length) {
      setPageError(errors.join(" | "));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const resetAvailability = () => {
    setAvailableSpaces([]);
    setParkingSpaceId("");
  };

  // Open booking form and refresh trucks.
  const openBookingForm = async (stop) => {
    setPageError("");
    setSuccessMessage("");

    setTruckStopId(String(stop.truck_stop_id));
    setTruckId("");

    setArrivalTime("");
    setDepartureTime("");

    resetAvailability();

    setActiveSection("create-booking");

    await loadTrucks();
  };

  // Check parking availability.
  const checkAvailability = async () => {
    if (!truckStopId || !arrivalTime || !departureTime) {
      setPageError("Select a truck stop, arrival time and departure time.");
      return;
    }

    const arrival = new Date(arrivalTime);
    const departure = new Date(departureTime);

    if (
      Number.isNaN(arrival.getTime()) ||
      Number.isNaN(departure.getTime()) ||
      departure <= arrival
    ) {
      setPageError("Departure must be later than arrival.");
      return;
    }

    setCheckingAvailability(true);
    setPageError("");
    setSuccessMessage("");
    resetAvailability();

    try {
      const response = await api.get(
        `/truck-stops/${truckStopId}/available-spaces`,
        {
          params: {
            arrival_time: arrival.toISOString(),
            departure_time: departure.toISOString(),
          },
        }
      );

      const spaces = getList(response.data).filter(
        (space) => space.is_active
      );

      setAvailableSpaces(spaces);

      if (spaces.length === 0) {
        setSuccessMessage(
          "No available parking spaces were returned for those dates."
        );
      }
    } catch (error) {
      setPageError(getError(error));
    } finally {
      setCheckingAvailability(false);
    }
  };

  // Submit booking.
  const makeBooking = async (event) => {
    event.preventDefault();

    if (!truckId || !truckStopId || !parkingSpaceId) {
      setPageError("Select your truck, truck stop and parking space.");
      return;
    }

    if (!arrivalTime || !departureTime) {
      setPageError("Select your arrival and departure times.");
      return;
    }

    setSubmittingBooking(true);
    setPageError("");
    setSuccessMessage("");

    try {
      await api.post("/bookings/", {
        truck_id: Number(truckId),
        truck_stop_id: Number(truckStopId),
        parking_space_id: Number(parkingSpaceId),
        arrival_time: new Date(arrivalTime).toISOString(),
        departure_time: new Date(departureTime).toISOString(),
      });

      setSuccessMessage("Your booking was submitted successfully.");

      setTruckId("");
      setTruckStopId("");
      setArrivalTime("");
      setDepartureTime("");

      resetAvailability();

      setActiveSection("bookings");

      await loadDashboard();
    } catch (error) {
      setPageError(getError(error));
    } finally {
      setSubmittingBooking(false);
    }
  };

  // Cancel booking.
  const cancelBooking = async (bookingId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    setPageError("");
    setSuccessMessage("");

    try {
      await api.post(`/bookings/${bookingId}/cancel`);

      setSuccessMessage("Booking cancellation submitted.");

      await loadDashboard();
    } catch (error) {
      setPageError(getError(error));
    }
  };

  const filteredStops = truckStops.filter((stop) => {
    const term = search.toLowerCase();

    return (
      stop.is_active &&
      [
        stop.name,
        stop.city,
        stop.province,
        stop.street_address,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(term)
        )
    );
  });

  const upcomingBookings = bookings.filter((booking) => {
    return (
      new Date(booking.arrival_time) >= new Date() &&
      !["cancelled", "completed", "rejected"].includes(
        String(booking.booking_status).toLowerCase()
      )
    );
  });

  const handleSectionChange = (section) => {
    setActiveSection(section);
    setPageError("");
    setSuccessMessage("");
  };

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <div className="dashboard-brand">
          <div className="brand-mark">TS</div>
          <div>
            <h2>TruckStop</h2>
            <span>NETWORK</span>
          </div>
        </div>

        <div className="sidebar-section-label">DRIVER WORKSPACE</div>

        <nav className="dashboard-nav">
          {[
            ["overview", "Overview"],
            ["bookings", "My Bookings"],
            ["find-stops", "Find Truck Stops"],
            ["my-truck", "My Truck"],
            ["profile", "My Profile"],
          ].map(([section, label]) => (
            <button
              key={section}
              type="button"
              className={`nav-item ${
                activeSection === section ? "active" : ""
              }`}
              onClick={() => handleSectionChange(section)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <strong>South African Truck Stop Network</strong>
            <p>Driver operations workspace</p>
          </div>

          <button className="sidebar-logout" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <span className="breadcrumb">
              Driver Workspace / {activeSection.replace("-", " ")}
            </span>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">
              {firstName.charAt(0).toUpperCase()}
            </div>
            <div className="topbar-user-details">
              <strong>{firstName}</strong>
              <span>Driver account</span>
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          {pageError && (
            <div className="dashboard-alert error-alert">
              {pageError}
              <button onClick={() => setPageError("")}>Dismiss</button>
            </div>
          )}

          {successMessage && (
            <div className="dashboard-alert success-alert">
              {successMessage}
              <button onClick={() => setSuccessMessage("")}>
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="dashboard-panel loading-state">
              Loading your driver workspace...
            </div>
          ) : (
            <>
              {activeSection === "overview" && (
                <>
                  <section className="page-heading">
                    <div>
                      <span className="welcome-label">
                        DRIVER OPERATIONS
                      </span>
                      <h1>Good day, {firstName}.</h1>
                      <p>
                        Manage your trucks, reservations and truck-stop
                        arrangements.
                      </p>
                    </div>

                    <button
                      className="primary-button"
                      onClick={() => handleSectionChange("find-stops")}
                    >
                      Find a truck stop
                    </button>
                  </section>

                  <section className="dashboard-stats">
                    <div className="stat-card">
                      <span>Upcoming bookings</span>
                      <strong>{upcomingBookings.length}</strong>
                      <small>From your booking records</small>
                    </div>

                    <div className="stat-card">
                      <span>Registered trucks</span>
                      <strong>{trucks.length}</strong>
                      <small>From your truck records</small>
                    </div>

                    <div className="stat-card">
                      <span>Available truck stops</span>
                      <strong>{filteredStops.length}</strong>
                      <small>Active stops returned by the API</small>
                    </div>
                  </section>

                  <section className="dashboard-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Upcoming reservations</h2>
                        <p>Your next scheduled truck-stop visits.</p>
                      </div>

                      <button
                        className="text-button"
                        onClick={() => handleSectionChange("bookings")}
                      >
                        View all bookings
                      </button>
                    </div>

                    <BookingTable
                      bookings={upcomingBookings.slice(0, 5)}
                      onCancel={cancelBooking}
                    />
                  </section>
                </>
              )}

              {activeSection === "bookings" && (
                <section className="dashboard-panel">
                  <div className="panel-heading">
                    <div>
                      <h1>My bookings</h1>
                      <p>Review and manage your reservations.</p>
                    </div>

                    <button
                      className="primary-button"
                      onClick={() => handleSectionChange("find-stops")}
                    >
                      Create booking
                    </button>
                  </div>

                  <BookingTable
                    bookings={bookings}
                    onCancel={cancelBooking}
                  />
                </section>
              )}

              {activeSection === "find-stops" && (
                <>
                  <section className="page-heading">
                    <div>
                      <span className="welcome-label">
                        TRUCK STOP DIRECTORY
                      </span>
                      <h1>Find a truck stop</h1>
                      <p>
                        Browse participating truck stops and check
                        parking availability.
                      </p>
                    </div>
                  </section>

                  <section className="dashboard-panel">
                    <label className="field-label" htmlFor="stop-search">
                      Search by truck stop, city or address
                    </label>

                    <input
                      id="stop-search"
                      className="dashboard-input"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="e.g. Vereeniging"
                    />

                    <div className="stop-list">
                      {filteredStops.length === 0 ? (
                        <div className="empty-state">
                          No active truck stops were found.
                        </div>
                      ) : (
                        filteredStops.map((stop) => (
                          <article
                            className="stop-card"
                            key={stop.truck_stop_id}
                          >
                            <div>
                              <h3>{stop.name}</h3>
                              <p>
                                {stop.street_address}, {stop.city},{" "}
                                {stop.province}
                              </p>

                              {stop.contact_number && (
                                <small>{stop.contact_number}</small>
                              )}
                            </div>

                            <button
                              className="secondary-button"
                              onClick={() => openBookingForm(stop)}
                            >
                              Select stop
                            </button>
                          </article>
                        ))
                      )}
                    </div>
                  </section>
                </>
              )}

              {activeSection === "create-booking" && (
                <section className="dashboard-panel booking-panel">
                  <div className="panel-heading">
                    <div>
                      <h1>Create a booking</h1>
                      <p>
                        Reserve a parking space directly as a driver.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={makeBooking} className="booking-form">
                    <div className="form-field">
                      <label htmlFor="booking-truck">Your truck</label>

                      <select
                        id="booking-truck"
                        value={truckId}
                        onChange={(event) =>
                          setTruckId(event.target.value)
                        }
                        required
                        disabled={loadingTrucks}
                      >
                        <option value="">
                          {loadingTrucks
                            ? "Loading your trucks..."
                            : "Select your truck"}
                        </option>

                        {trucks
                          .filter((truck) => truck.is_active)
                          .map((truck) => (
                            <option
                              key={truck.truck_id}
                              value={truck.truck_id}
                            >
                              {truck.registration_number} —{" "}
                              {truck.make || ""} {truck.model || ""}
                            </option>
                          ))}
                      </select>

                      {!loadingTrucks &&
                        trucks.filter((truck) => truck.is_active).length ===
                          0 && (
                          <small className="form-note">
                            No active trucks found for your account.
                          </small>
                        )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="booking-stop">Truck stop</label>

                      <select
                        id="booking-stop"
                        value={truckStopId}
                        onChange={(event) => {
                          setTruckStopId(event.target.value);
                          resetAvailability();
                        }}
                        required
                      >
                        <option value="">Select a truck stop</option>

                        {truckStops
                          .filter((stop) => stop.is_active)
                          .map((stop) => (
                            <option
                              key={stop.truck_stop_id}
                              value={stop.truck_stop_id}
                            >
                              {stop.name} — {stop.city}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="form-field">
                      <label htmlFor="arrival-time">Arrival</label>

                      <input
                        id="arrival-time"
                        type="datetime-local"
                        value={arrivalTime}
                        onChange={(event) => {
                          setArrivalTime(event.target.value);
                          resetAvailability();
                        }}
                        required
                      />
                    </div>

                    <div className="form-field">
                      <label htmlFor="departure-time">Departure</label>

                      <input
                        id="departure-time"
                        type="datetime-local"
                        value={departureTime}
                        onChange={(event) => {
                          setDepartureTime(event.target.value);
                          resetAvailability();
                        }}
                        required
                      />
                    </div>

                    <button
                      type="button"
                      className="secondary-button availability-button"
                      onClick={checkAvailability}
                      disabled={checkingAvailability}
                    >
                      {checkingAvailability
                        ? "Checking..."
                        : "Check parking availability"}
                    </button>

                    {availableSpaces.length > 0 && (
                      <div className="form-field full-width">
                        <label htmlFor="parking-space">
                          Available parking spaces
                        </label>

                        <select
                          id="parking-space"
                          value={parkingSpaceId}
                          onChange={(event) =>
                            setParkingSpaceId(event.target.value)
                          }
                          required
                        >
                          <option value="">
                            Select a parking space
                          </option>

                          {availableSpaces.map((space) => (
                            <option
                              key={space.parking_space_id}
                              value={space.parking_space_id}
                            >
                              {space.space_number} — {space.space_type}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="primary-button full-width"
                      disabled={
                        submittingBooking ||
                        loadingTrucks ||
                        !truckId ||
                        !parkingSpaceId ||
                        availableSpaces.length === 0
                      }
                    >
                      {submittingBooking
                        ? "Submitting booking..."
                        : "Confirm booking"}
                    </button>
                  </form>
                </section>
              )}

              {activeSection === "my-truck" && (
                <section className="dashboard-panel">
                  <div className="panel-heading">
                    <div>
                      <h1>My trucks</h1>
                      <p>Trucks registered to your driver account.</p>
                    </div>
                  </div>

                  {trucks.length === 0 ? (
                    <div className="empty-state">
                      No trucks are currently associated with your account.
                    </div>
                  ) : (
                    <div className="truck-list">
                      {trucks.map((truck) => (
                        <article
                          className="truck-card"
                          key={truck.truck_id}
                        >
                          <div>
                            <span className="welcome-label">
                              {truck.truck_type}
                            </span>

                            <h3>{truck.registration_number}</h3>

                            <p>
                              {[truck.make, truck.model, truck.year]
                                .filter(Boolean)
                                .join(" ")}
                            </p>

                            <small>
                              Maximum weight:{" "}
                              {truck.maximum_weight ?? "Not provided"}
                            </small>
                          </div>

                          <span
                            className={`status-pill ${
                              truck.is_active
                                ? "status-active"
                                : "status-inactive"
                            }`}
                          >
                            {truck.is_active ? "Active" : "Inactive"}
                          </span>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {activeSection === "profile" && (
                <section className="dashboard-panel">
                  <div className="panel-heading">
                    <div>
                      <h1>My account</h1>
                      <p>Your authenticated account information.</p>
                    </div>
                  </div>

                  <div className="profile-details">
                    <div>
                      <span>Full name</span>
                      <strong>
                        {user?.first_name} {user?.last_name}
                      </strong>
                    </div>

                    <div>
                      <span>Email address</span>
                      <strong>{user?.email}</strong>
                    </div>

                    <div>
                      <span>Phone number</span>
                      <strong>
                        {user?.phone_number || "Not provided"}
                      </strong>
                    </div>

                    <div>
                      <span>Account role</span>
                      <strong>
                        {user?.roles?.join(", ") || "Driver"}
                      </strong>
                    </div>
                  </div>
                </section>
              )}
            </>
          )}

          <footer className="dashboard-footer">
            <span>South African Truck Stop Network</span>
            <span>Driver Operations</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function BookingTable({ bookings, onCancel }) {
  if (!bookings.length) {
    return (
      <div className="empty-state">
        <h3>No bookings to display</h3>
        <p>
          Your reservations will appear here after you make a booking.
        </p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="operations-table">
        <thead>
          <tr>
            <th>Booking</th>
            <th>Truck</th>
            <th>Arrival</th>
            <th>Departure</th>
            <th>Status</th>
            <th>Amount</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {bookings.map((booking) => {
            const status = String(
              booking.booking_status || "unknown"
            ).toLowerCase();

            const canCancel = ![
              "cancelled",
              "completed",
              "rejected",
            ].includes(status);

            return (
              <tr key={booking.booking_id}>
                <td>#{booking.booking_id}</td>
                <td>{booking.truck_id}</td>
                <td>{formatDate(booking.arrival_time)}</td>
                <td>{formatDate(booking.departure_time)}</td>

                <td>
                  <span className={`status-pill status-${status}`}>
                    {booking.booking_status}
                  </span>
                </td>

                <td>R {booking.total_amount}</td>

                <td>
                  {canCancel ? (
                    <button
                      className="table-action"
                      onClick={() => onCancel(booking.booking_id)}
                    >
                      Cancel
                    </button>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default Dashboard;
