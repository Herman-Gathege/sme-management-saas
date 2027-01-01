// src/features/auth/Login.jsx
import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { loginUser } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";
import { getTokenMeta } from "../../utils/jwt";
import { clearAuthStorage } from "../../utils/auth";
import PublicNavbar from "../../components/PublicNavbar";

export default function Login() {
  const navigate = useNavigate();
  const { refreshAuth } = useAuth();
  const location = useLocation();
  const successMessage = location.state?.message || "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");

    try {
      const data = await loginUser({ email, password });

      clearAuthStorage();
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("refresh", data.refresh_token);

      const meta = getTokenMeta(data.access_token);
      if (!meta) {
        clearAuthStorage();
        setError("Invalid token");
        return;
      }

      localStorage.setItem("role", meta.role || "");
      localStorage.setItem(
        "org",
        meta.organizationId != null ? String(meta.organizationId) : ""
      );

      await refreshAuth();
      navigate("/dashboard");
    } catch (err) {
      setError("Invalid email or password");
    } finally {
      setSubmitting(false);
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
            <h2>Welcome back</h2>
            <p className="text-muted">Sign in to your account</p>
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

            <div className="form-field">
              <label htmlFor="password" className="form-label">Password</label>
              <input
                type="password"
                id="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                required
                autoComplete="current-password"
              />
              <div className="text-right text-sm mt-xs">
                <NavLink to="/forgot-password" className="company-blue">
                  Forgot password?
                </NavLink>
              </div>
            </div>
          </div>

          {successMessage && (
            <p className="text-success text-center mt-md" role="status">
              {successMessage}
            </p>
          )}

          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign In"}
          </button>

          {error && <p className="text-error text-center mt-md" role="alert">{error}</p>}

          <p className="text-center text-sm text-muted mt-lg">
            Don't have an account?{" "}
            <NavLink to="/register" className="company-blue">
              Create one
            </NavLink>
          </p>
        </form>
      </main>
    </div>
  );
}
