// src/features/auth/ForgotPassword.jsx
import { useState } from "react";
import { NavLink } from "react-router-dom";
import { forgotPassword } from "../../api/auth";
import PublicNavbar from "../../components/PublicNavbar";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setMessage("");
    setResetToken("");

    try {
      const res = await forgotPassword(email);
      setMessage(res.message || "If that email exists, a reset link has been sent.");
      // DEV ONLY: show token so local testing is feasible. Remove in prod.
      if (res.reset_token) {
        setResetToken(res.reset_token);
      }
    } catch (err) {
      setError(err.message || "Could not request reset.");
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
            <h2>Forgot your password?</h2>
            <p className="text-muted">
              Enter your email and we'll send you a reset link.
            </p>
          </div>

          <div className="form-stack">
            <div className="form-field">
              <label htmlFor="email" className="form-label">Email</label>
              <input
                type="email"
                id="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                required
                autoComplete="email"
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? "Sending…" : "Send reset link"}
          </button>

          {message && <p className="text-muted text-center mt-md">{message}</p>}
          {error && <p className="text-error text-center mt-md" role="alert">{error}</p>}

          {resetToken && (
            <div className="text-center text-sm mt-md">
              <p className="text-muted">
                DEV ONLY: no email delivery configured. Use this link to reset:
              </p>
              <NavLink
                to={`/reset-password?token=${encodeURIComponent(resetToken)}`}
                className="company-blue"
              >
                Reset password
              </NavLink>
            </div>
          )}

          <p className="text-center text-sm text-muted mt-lg">
            <NavLink to="/login" className="company-blue">
              Back to login
            </NavLink>
          </p>
        </form>
      </main>
    </div>
  );
}
