import { Link, Outlet } from "react-router-dom";
import { ArrowUpRight, Truck } from "lucide-react";

export default function PublicLayout() {
  return (
    <>
      <header className="public-header">
        <Link to="/" className="brand">
          <span className="brand-symbol">
            <Truck size={22} strokeWidth={1.8} />
          </span>
          <span>
            <strong>TRUCK STOP</strong>
            <small>NETWORK SOUTH AFRICA</small>
          </span>
        </Link>

        <nav className="public-nav">
          <Link to="/#how-it-works">How it works</Link>
          <Link to="/#services">Services</Link>
          <Link to="/#about">About</Link>
        </nav>

        <div className="header-actions">
          <Link to="/login" className="header-login">Sign in</Link>
          <Link to="/register" className="button button-primary header-register">
            Get started <ArrowUpRight size={16} />
          </Link>
        </div>
      </header>

      <Outlet />

      <footer className="public-footer">
        <div className="footer-inner">
          <div className="brand footer-brand">
            <span className="brand-symbol">
              <Truck size={21} />
            </span>
            <span>
              <strong>TRUCK STOP</strong>
              <small>NETWORK SOUTH AFRICA</small>
            </span>
          </div>
          <p>Connecting drivers to safer places to stop.</p>
          <span>© {new Date().getFullYear()} Truck Stop Network</span>
        </div>
      </footer>
    </>
  );
}