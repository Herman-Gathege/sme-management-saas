//frontend/src/features/auth/Register.jsx

import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { registerOrg } from "../../api/auth";
import PublicNavbar from "../../components/PublicNavbar";

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await registerOrg({
        name,
        owner_name: ownerName,
        owner_email: ownerEmail,
        owner_phone: ownerPhone,
        owner_password: ownerPassword,
      });
      setMessage(res.message || res.error);
      if (res.message) {
        setTimeout(() => navigate("/login"), 2000);
      }
    } catch (err) {
      setError("Registration failed. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <PublicNavbar />

      <main className="auth-page">
        <div className="auth-page-illustration hidden-on-mobile" aria-hidden="true">
          <img src="/assets/auth-image.jpeg" alt="" />
        </div>

        <form className="auth-card card form-stack" onSubmit={handleSubmit}>
          <div className="auth-card-header">
            <NavLink to="/" className="auth-card-brand" aria-label="Azani SmartDuka - Home">
              <img src="/assets/azani-logo 1.png" alt="" className="auth-card-logo" />
              <span>Azani SmartDuka</span>
            </NavLink>
            <h2>Create your account</h2>
            <p className="text-muted">Start managing your business in minutes</p>
          </div>

          <div className="form-stack">
            <div className="form-field">
              <label htmlFor="businessName" className="form-label">Business Name</label>
              <input
                type="text"
                id="businessName"
                placeholder="My Shop"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="ownerName" className="form-label">Your Name</label>
              <input
                type="text"
                id="ownerName"
                placeholder="John Doe"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="input"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="ownerEmail" className="form-label">Email</label>
              <input
                type="email"
                id="ownerEmail"
                placeholder="you@example.com"
                autoComplete="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                className="input"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="ownerPhone" className="form-label">Phone Number</label>
              <input
                type="tel"
                id="ownerPhone"
                placeholder="+254 7XX XXX XXX"
                autoComplete="tel"
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                className="input"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="ownerPassword" className="form-label">Password</label>
              <input
                type="password"
                id="ownerPassword"
                placeholder="••••••••"
                autoComplete="new-password"
                value={ownerPassword}
                onChange={(e) => setOwnerPassword(e.target.value)}
                className="input"
                required
                minLength={8}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </button>

          {error && <p className="text-error text-center mt-md" role="alert">{error}</p>}
          {message && !error && (
            <p className="text-success text-center mt-md" role="status">{message}</p>
          )}

          <p className="text-center text-sm text-muted mt-lg">
            Already have an account?{" "}
            <NavLink to="/login" className="company-blue">
              Sign in
            </NavLink>
          </p>
        </form>
      </main>
    </div>
  );
}