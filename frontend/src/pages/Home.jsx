import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  ShieldCheck,
  Clock3,
  Utensils,
  ShowerHead,
  Fuel,
  ParkingSquare,
  Navigation,
  CheckCircle2,
} from "lucide-react";

const benefits = [
  {
    icon: MapPin,
    title: "Find stops along your route",
    description:
      "Discover truck stops based on your current location and journey.",
  },
  {
    icon: ShieldCheck,
    title: "Plan a safer stop",
    description:
      "Find facilities and stopping locations with useful information before arrival.",
  },
  {
    icon: Clock3,
    title: "Book without unnecessary delays",
    description:
      "Check parking availability and reserve an available space directly.",
  },
];

const services = [
  { icon: ParkingSquare, name: "Secure parking", detail: "Available parking spaces" },
  { icon: ShowerHead, name: "Showers", detail: "Facilities for drivers" },
  { icon: Utensils, name: "Food services", detail: "Meals and refreshments" },
  { icon: Fuel, name: "Fuel services", detail: "Fuel-related services" },
];

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            BUILT FOR SOUTH AFRICAN ROAD FREIGHT
          </div>

          <h1>
            Every journey
            <br />
            deserves a <span>better stop.</span>
          </h1>

          <p className="hero-description">
            Find available truck parking, plan your stops and access essential
            driver services through one connected platform.
          </p>

          <div className="hero-actions">
            <Link to="/register" className="button button-primary button-large">
              Create your account <ArrowRight size={18} />
            </Link>
            <Link to="/login" className="button button-outline button-large">
              Sign in to continue
            </Link>
          </div>

          <div className="hero-assurance">
            <CheckCircle2 size={16} />
            <span>Designed around drivers, routes and real parking availability.</span>
          </div>
        </div>

        <div className="hero-visual">
          <img
            src="/images/truck-hero.png"
            alt="Heavy goods truck travelling on a South African highway"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
          <div className="hero-image-overlay" />
          <div className="hero-image-caption">
            <span className="caption-line" />
            <div>
              <strong>THE ROAD CONNECTED</strong>
              <small>A smarter way to plan every stop</small>
            </div>
          </div>
        </div>

        <div className="hero-bottom-label">
          <span>01</span>
          <span className="hero-bottom-rule" />
          <span>BUILT FOR THE JOURNEY</span>
        </div>
      </section>

      <section className="intro-section" id="about">
        <div className="section-kicker">THE PLATFORM</div>
        <div className="intro-grid">
          <h2>
            More than a place to park.
            <br />
            <span>A connected stopping network.</span>
          </h2>
          <p>
            Truck Stop Network brings parking discovery, reservations and
            driver services together. Drivers can make informed stopping
            decisions while administrators manage the network through one
            central system.
          </p>
        </div>
      </section>

      <section className="benefits-section" id="how-it-works">
        <div className="section-heading">
          <div>
            <div className="section-kicker">HOW IT WORKS</div>
            <h2>A more organised journey.</h2>
          </div>
          <p>
            The information drivers need, available when they need it.
          </p>
        </div>

        <div className="benefit-grid">
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon;

            return (
              <article className="benefit-card" key={benefit.title}>
                <div className="benefit-number">0{index + 1}</div>
                <div className="benefit-icon"><Icon size={23} /></div>
                <h3>{benefit.title}</h3>
                <p>{benefit.description}</p>
                <ArrowUpRight className="benefit-arrow" size={19} />
              </article>
            );
          })}
        </div>
      </section>

      <section className="services-section" id="services">
        <div className="services-copy">
          <div className="section-kicker">DRIVER SERVICES</div>
          <h2>
            Essential services.
            <br />
            <span>In one place.</span>
          </h2>
          <p>
            Discover the services available at participating truck stops
            before you arrive. Service availability and pricing are displayed
            by location.
          </p>
          <Link to="/register" className="text-link">
            Explore the platform <ArrowRight size={17} />
          </Link>
        </div>

        <div className="service-list">
          {services.map((service) => {
            const Icon = service.icon;

            return (
              <div className="service-row" key={service.name}>
                <div className="service-icon"><Icon size={22} /></div>
                <div>
                  <h3>{service.name}</h3>
                  <p>{service.detail}</p>
                </div>
                <ArrowUpRight size={18} />
              </div>
            );
          })}
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-icon"><Navigation size={23} /></div>
        <div>
          <div className="section-kicker">YOUR NEXT STOP STARTS HERE</div>
          <h2>Make your next journey easier to plan.</h2>
          <p>Create a driver account to discover locations and manage bookings.</p>
        </div>
        <Link to="/register" className="button button-light">
          Get started <ArrowRight size={17} />
        </Link>
      </section>
    </main>
  );
}