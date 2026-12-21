
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Clock3,
  Truck,
  Menu,
  X,
  ParkingSquare,
  BedDouble,
  Utensils,
  ShowerHead,
  Route,
  CheckCircle2,
} from "lucide-react";

import { checkBackendConnection } from "./services/api";

const facilities = [
  {
    icon: ShieldCheck,
    title: "Security",
    description:
      "Find facilities designed around controlled access, surveillance and driver safety.",
  },
  {
    icon: ParkingSquare,
    title: "Secure parking",
    description:
      "Discover dedicated parking facilities for heavy-duty vehicles and long-haul trucks.",
  },
  {
    icon: BedDouble,
    title: "Accommodation",
    description:
      "Find places where drivers can rest and recover during long journeys.",
  },
  {
    icon: Utensils,
    title: "Food services",
    description:
      "Access truck stops with restaurants and food services along your route.",
  },
  {
    icon: ShowerHead,
    title: "Bathrooms and showers",
    description:
      "Find essential facilities that make time away from home more comfortable.",
  },
  {
    icon: Clock3,
    title: "Driver rest areas",
    description:
      "Identify places to take a proper break before continuing your journey.",
  },
];

const steps = [
  {
    number: "01",
    title: "Find a truck stop",
    description:
      "Explore truck-stop facilities and discover options along your journey.",
  },
  {
    number: "02",
    title: "Check the facilities",
    description:
      "Review available amenities and information before choosing where to stop.",
  },
  {
    number: "03",
    title: "Reserve your parking",
    description:
      "Choose a suitable parking space and submit your booking.",
  },
];

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    const checkConnection = async () => {
      try {
        const result = await checkBackendConnection();
        if (active) setBackendStatus(result?.status === "healthy" ? "connected" : "unavailable");
      } catch (error) {
        if (active) {
          setBackendStatus("unavailable");
        }

        console.error("Backend connection failed:", error);
      }
    };

    checkConnection();

    return () => {
      active = false;
    };
  }, []);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <main>
      {/* Navigation */}
      <header className="site-header">
        <a href="#home" className="brand" onClick={closeMenu}>
          <span className="brand-mark">
            <Truck size={25} strokeWidth={2.2} />
          </span>

          <span className="brand-copy">
            <strong>TRUCKSTOP</strong>
            <small>SOUTH AFRICA</small>
          </span>
        </a>

        <button
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={`main-nav ${menuOpen ? "nav-open" : ""}`}>
          <a href="#home" onClick={closeMenu}>
            Home
          </a>

          <a href="#about" onClick={closeMenu}>
            About us
          </a>

          <a href="#facilities" onClick={closeMenu}>
            Facilities
          </a>

          <a href="#how-it-works" onClick={closeMenu}>
            How it works
          </a>

          <a href="#partners" onClick={closeMenu}>
            For operators
          </a>

          <Link
            to="/login"
            className="nav-auth-link"
            onClick={closeMenu}
          >
            Login
          </Link>

          <Link
            to="/register"
            className="nav-register-link"
            onClick={closeMenu}
          >
            Register <ArrowUpRight size={16} />
          </Link>

          <a
            href="#discover"
            className="nav-cta"
            onClick={closeMenu}
          >
            Explore network <ArrowUpRight size={16} />
          </a>
        </nav>
      </header>

      {/* Hero */}
      <section className="hero" id="home">
        <div className="hero-image" />
        <div className="hero-overlay" />

        <div className="hero-content">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            BUILT FOR SOUTH AFRICAN ROAD FREIGHT
          </div>

          <h1>
            Every journey
            <br />
            deserves a <span>safe stop.</span>
          </h1>

          <p className="hero-description">
            Connecting truck drivers with secure parking, essential
            facilities and reliable truck stops across South Africa.
          </p>

          <div className="hero-actions">
            <a href="#discover" className="button button-primary">
              Explore the network <ArrowRight size={18} />
            </a>

            <a href="#about" className="button button-outline">
              Discover our mission
            </a>
          </div>

          <div className="hero-note">
            <span className="note-icon">
              <ShieldCheck size={18} />
            </span>

            <span>
              A better way to find a place to stop.
            </span>
          </div>
        </div>

        <div className="hero-bottom">
          <span>01 / CONNECTING THE ROAD FREIGHT INDUSTRY</span>

          <a href="#about">
            SCROLL TO EXPLORE <ArrowDown size={15} />
          </a>
        </div>

        <div className="hero-side-label">
          SOUTH AFRICA <span>•</span> ROAD FREIGHT NETWORK
        </div>
      </section>

      {/* Introduction */}
      <section className="intro-section section-padding" id="about">
        <div className="section-kicker">
          <span /> THE NETWORK
        </div>

        <div className="intro-grid">
          <h2>
            More than a place to park.
            <span> A network built around the journey.</span>
          </h2>

          <div className="intro-copy">
            <p>
              Long-distance road transport keeps South Africa moving.
              But finding reliable places to park, rest and access
              essential services should not be another challenge
              for the people behind the wheel.
            </p>

            <p>
              South African Truck Stop Network aims to connect
              drivers with truck-stop operators through one
              accessible platform.
            </p>

            <a href="#how-it-works" className="text-link">
              See how it works <ArrowUpRight size={17} />
            </a>
          </div>
        </div>
      </section>

      {/* Our purpose */}
      <section className="mission-section" id="discover">
        <div className="mission-image">
          <div className="mission-image-caption">
            <span>THE ROAD NEVER STOPS</span>
            <span>SA / 001</span>
          </div>
        </div>

        <div className="mission-content">
          <div className="section-kicker">
            <span /> OUR PURPOSE
          </div>

          <h2>
            Making every stop
            <span> count.</span>
          </h2>

          <p>
            We are building a platform that brings truck drivers
            and truck-stop operators together. Our goal is to make
            truck-stop information easier to discover and parking
            easier to manage.
          </p>

          <div className="mission-points">
            <div>
              <CheckCircle2 size={19} />
              <span>Discover truck-stop facilities</span>
            </div>

            <div>
              <CheckCircle2 size={19} />
              <span>Review available services</span>
            </div>

            <div>
              <CheckCircle2 size={19} />
              <span>Manage parking reservations</span>
            </div>
          </div>

          <a href="#facilities" className="button button-primary">
            Explore our platform <ArrowRight size={18} />
          </a>
        </div>
      </section>

      {/* Facilities */}
      <section
        className="facilities-section section-padding"
        id="facilities"
      >
        <div className="section-heading">
          <div>
            <div className="section-kicker">
              <span /> WHAT MATTERS ON THE ROAD
            </div>

            <h2>
              Essential facilities.
              <br />
              <span>One connected network.</span>
            </h2>
          </div>

          <p>
            Discover the services that help make long-distance
            journeys safer and more comfortable.
          </p>
        </div>

        <div className="facility-grid">
          {facilities.map((facility) => {
            const Icon = facility.icon;

            return (
              <article
                className="facility-card"
                key={facility.title}
              >
                <div className="facility-icon">
                  <Icon size={24} strokeWidth={1.7} />
                </div>

                <h3>{facility.title}</h3>

                <p>{facility.description}</p>

                <span className="facility-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </article>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section
        className="how-section section-padding"
        id="how-it-works"
      >
        <div className="section-heading">
          <div>
            <div className="section-kicker">
              <span /> SIMPLE BY DESIGN
            </div>

            <h2>
              A more straightforward
              <br />
              <span>way to stop.</span>
            </h2>
          </div>

          <p>
            The platform is being developed to make finding and
            reserving truck parking more straightforward.
          </p>
        </div>

        <div className="steps-grid">
          {steps.map((step) => (
            <article className="step-card" key={step.number}>
              <span className="step-number">
                {step.number}
              </span>

              <div className="step-line" />

              <h3>{step.title}</h3>

              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Operator partnerships */}
      <section className="partner-section" id="partners">
        <div className="partner-content">
          <div className="section-kicker">
            <span /> GROW WITH THE NETWORK
          </div>

          <h2>
            Operate a truck stop?
            <span> Let's connect.</span>
          </h2>

          <p>
            Bring your facilities closer to the people who need them.
            Join us in building a connected truck-stop network
            across South Africa.
          </p>

          <a
            href="#contact"
            className="button button-primary"
          >
            Become a partner <ArrowRight size={18} />
          </a>

          <span className="partner-footnote">
            Partnership enquiries
          </span>
        </div>

        <div className="partner-decoration">
          <Route size={210} strokeWidth={0.6} />
        </div>
      </section>

      {/* Footer */}
      <footer className="site-footer" id="contact">
        <div className="footer-top">
          <a href="#home" className="brand footer-brand">
            <span className="brand-mark">
              <Truck size={25} />
            </span>

            <span className="brand-copy">
              <strong>TRUCKSTOP</strong>
              <small>SOUTH AFRICA</small>
            </span>
          </a>

          <p>
            Connecting South Africa's road freight journey,
            one stop at a time.
          </p>

          <a href="#home" className="back-to-top">
            Back to top <ArrowUpRight size={16} />
          </a>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} South African Truck Stop Network
          </span>

          <span className="backend-status">
            <span
              className={`status-dot ${
                backendStatus === "connected" ? "connected" : ""
              }`}
            />

            {backendStatus === "checking" &&
              "Checking platform services..."}

            {backendStatus === "connected" &&
              "Platform services connected"}

            {backendStatus === "unavailable" &&
              "Platform services unavailable"}
          </span>

          <span>Built for the road ahead.</span>
        </div>
      </footer>
    </main>
  );
}

export default App;
