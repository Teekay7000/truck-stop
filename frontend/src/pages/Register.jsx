import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, Phone, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    password: "",
    confirm_password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (form.password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirm_password) {
      setError("Your passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await register({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone_number: form.phone_number.trim(),
        password: form.password,
      });

      setSuccess("Your account has been created. You can now sign in.");
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "We could not create your account. Please check your information."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page register-page">
      <div className="auth-side-panel">
        <Link to="/" className="auth-back">
          <ArrowLeft size={17} /> Back to home
        </Link>

        <div className="auth-side-content">
          <div className="auth-brand-mark"><User size={29} /></div>
          <div className="section-kicker">JOIN THE NETWORK</div>
          <h1>Start with a
            <br />
            better journey.
          </h1>
          <p>
            Create your driver account. You will be able to add your driving
            information, company details and truck before making a reservation.
          </p>
        </div>

        <div className="auth-side-bottom">
          ONE ACCOUNT. YOUR DRIVER SERVICES.
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-form-wrap register-form-wrap">
          <div className="auth-form-heading">
            <div className="section-kicker">DRIVER REGISTRATION</div>
            <h2>Create your account</h2>
            <p>Begin with your personal contact information.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-two-column">
              <div>
                <label htmlFor="first_name">First name</label>
                <div className="input-with-icon">
                  <User size={18} />
                  <input
                    id="first_name"
                    name="first_name"
                    placeholder="First name"
                    value={form.first_name}
                    onChange={updateField}
                    autoComplete="given-name"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="last_name">Last name</label>
                <div className="input-with-icon">
                  <input
                    id="last_name"
                    name="last_name"
                    placeholder="Last name"
                    value={form.last_name}
                    onChange={updateField}
                    autoComplete="family-name"
                    required
                  />
                </div>
              </div>
            </div>

            <label htmlFor="email">Email address</label>
            <div className="input-with-icon">
              <Mail size={18} />
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={updateField}
                autoComplete="email"
                required
              />
            </div>

            <label htmlFor="phone_number">Phone number</label>
            <div className="input-with-icon">
              <Phone size={18} />
              <input
                id="phone_number"
                name="phone_number"
                type="tel"
                placeholder="+27"
                value={form.phone_number}
                onChange={updateField}
                autoComplete="tel"
                required
              />
            </div>

            <label htmlFor="password">Password</label>
            <div className="input-with-icon">
              <LockKeyhole size={18} />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                value={form.password}
                onChange={updateField}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <label htmlFor="confirm_password">Confirm password</label>
            <div className="input-with-icon">
              <LockKeyhole size={18} />
              <input
                id="confirm_password"
                name="confirm_password"
                type="password"
                placeholder="Enter your password again"
                value={form.confirm_password}
                onChange={updateField}
                autoComplete="new-password"
                required
              />
            </div>

            {error && <div className="form-error">{error}</div>}
            {success && <div className="form-success">{success}</div>}

            <button
              type="submit"
              className="button button-primary auth-submit"
              disabled={submitting}
            >
              {submitting ? "Creating account..." : "Create driver account"}
            </button>
          </form>

          <p className="auth-switch">
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </main>
  );
}