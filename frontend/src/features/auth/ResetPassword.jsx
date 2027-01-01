// src/features/auth/ResetPassword.jsx
import { useState } from "react";
import { NavLink, useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword } from "../../api/auth";
import PublicNavbar from "../../components/PublicNavbar";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Missing reset token. Please request a new reset link.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      navigate("/login", {
        state: { message: "Password reset successful. Please log in." },
      });
    } catch (err) {
      setError(err.message || "Could not reset password.");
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
            <h2>Reset password</h2>
            <p className="text-muted">Choose a new password for your account.</p>
          </div>

          <div className="form-stack">
            <div className="form-field">
              <label htmlFor="newPassword" className="form-label">New password</label>
              <input
                type="password"
                id="newPassword"
                placeholder="At least 10 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input"
                required
                minLength={10}
                autoComplete="new-password"
              />
            </div>

            <div className="form-field">
              <label htmlFor="confirmPassword" className="form-label">Confirm new password</label>
              <input
                type="password"
                id="confirmPassword"
                placeholder="Repeat your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input"
                required
                minLength={10}
                autoComplete="new-password"
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? "Resetting…" : "Reset password"}
          </button>

          {error && <p className="text-error text-center mt-md" role="alert">{error}</p>}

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
