import { useNavigate, NavLink } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="home">
      <PublicNavbar />

      <section className="home-hero" aria-labelledby="hero-heading">
        <div className="page-container home-hero-grid">
          <div className="home-hero-content">
            <h1 id="hero-heading">
              Run your business with{" "}
              <span className="company-blue">clarity</span> and confidence
            </h1>

            <p className="home-hero-subtitle">
              Azani SmartDuka helps small and medium businesses track stock,
              sales, and staff activity — without complexity or guesswork.
            </p>

            <div className="home-hero-actions flex gap-md mt-lg">
              <button
                className="btn btn-primary btn-lg"
                onClick={() => navigate("/register")}
              >
                Create Your Account
              </button>
              <button
                className="btn btn-secondary btn-lg"
                onClick={() => navigate("/login")}
              >
                Sign In
              </button>
            </div>

            <p className="home-hero-note text-muted mt-md">
              No credit card required · 14-day free trial · Cancel anytime
            </p>
          </div>

          <div className="home-hero-image hidden-on-mobile">
            <div className="home-hero-image-wrapper">
              <img
                src="/assets/hero.jpeg"
                alt="Azani SmartDuka dashboard preview showing inventory, sales, and staff management"
              />
            </div>
          </div>
        </div>

        <div className="home-hero-decor" aria-hidden="true">
          <div className="home-hero-blob blob-1" />
          <div className="home-hero-blob blob-2" />
          <div className="home-hero-blob blob-3" />
        </div>
      </section>

      <section className="home-trust" aria-labelledby="trust-heading">
        <div className="page-container home-trust-content">
          <h2 id="trust-heading" className="visually-hidden">
            Trusted by growing businesses
          </h2>

          <p className="trust-text text-center">
            Trusted by <strong>shops, marts, hardware stores</strong>, and
            sales-driven SMEs that need visibility — not complexity.
          </p>

          <div className="home-trust-image">
            <img
              src="/assets/demo-dash.png"
              alt="Azani SmartDuka dashboard overview showing inventory levels, sales analytics, and staff activity"
            />
          </div>
        </div>
      </section>

      <section className="home-features" aria-labelledby="features-heading">
        <div className="page-container">
          <header className="home-section-header">
            <h2 id="features-heading" className="text-center">
              Everything you need to stay in control
            </h2>
            <p className="text-center text-muted mb-lg">
              A clear picture of your business — in seconds.
            </p>
          </header>

          <div className="home-feature-grid">
            <article className="card feature-card">
              <div className="feature-card-icon" aria-hidden="true">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                  <line x1="12" y1="22.08" x2="12" y2="12" />
                </svg>
              </div>
              <h3>Stock Management</h3>
              <p className="text-muted">
                Track inventory, spot low stock early, and reduce losses.
              </p>
            </article>

            <article className="card feature-card">
              <div className="feature-card-icon" aria-hidden="true">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
              </div>
              <h3>Sales Tracking</h3>
              <p className="text-muted">
                See daily sales and performance at a glance.
              </p>
            </article>

            <article className="card feature-card">
              <div className="feature-card-icon" aria-hidden="true">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h3>Staff Accountability</h3>
              <p className="text-muted">
                Assign roles and ensure every sale is recorded.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="home-benefits" aria-labelledby="benefits-heading">
        <div className="page-container">
          <header className="home-section-header">
            <h2 id="benefits-heading" className="text-center">
              Why business owners choose Azani
            </h2>
            <p className="text-center text-muted mb-lg">
              Built for the realities of running a shop, not a spreadsheet.
            </p>
          </header>

          <div className="home-benefits-grid">
            <article className="card benefit-card">
              <div className="benefit-card-number">01</div>
              <h3>Quick to set up</h3>
              <p className="text-muted">
                Start tracking in minutes, not hours. No technical expertise
                needed.
              </p>
            </article>

            <article className="card benefit-card">
              <div className="benefit-card-number">02</div>
              <h3>Works offline</h3>
              <p className="text-muted">
                Your data syncs when you're back online. Never miss a sale.
              </p>
            </article>

            <article className="card benefit-card">
              <div className="benefit-card-number">03</div>
              <h3>KRA eTIMS ready</h3>
              <p className="text-muted">
                Built-in compliance for Kenyan tax requirements.
              </p>
            </article>

            <article className="card benefit-card">
              <div className="benefit-card-number">04</div>
              <h3>Mobile first</h3>
              <p className="text-muted">
                Manage your business from the counter or on the go.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="home-steps" aria-labelledby="steps-heading">
        <div className="page-container">
          <header className="home-section-header">
            <h2 id="steps-heading" className="text-center mb-md">
              Simple to start. Easy to use.
            </h2>
          </header>

          <div className="home-step-grid">
            <article className="card step-card">
              <div className="step-card-number" aria-hidden="true">1</div>
              <h3>Create your account</h3>
              <p className="text-muted">
                Register your business and set up your profile in minutes.
              </p>
            </article>
            <article className="card step-card">
              <div className="step-card-number" aria-hidden="true">2</div>
              <h3>Add stock and staff</h3>
              <p className="text-muted">
                Import products, set prices, and invite your team.
              </p>
            </article>
            <article className="card step-card">
              <div className="step-card-number" aria-hidden="true">3</div>
              <h3>Track sales and stay in control</h3>
              <p className="text-muted">
                See real-time insights and make confident decisions.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="home-cta" aria-labelledby="cta-heading">
        <div className="page-container">
          <h2 id="cta-heading">Start managing your business with confidence</h2>
          <p className="text-muted mb-lg">
            Join business owners replacing guesswork with clarity.
          </p>

          <button className="btn btn-primary btn-lg" onClick={() => navigate("/register")}>
            Create Your Account
          </button>
        </div>

        <div className="home-cta-decor" aria-hidden="true">
          <div className="home-cta-blob blob-1" />
          <div className="home-cta-blob blob-2" />
        </div>
      </section>

      <footer className="home-footer" role="contentinfo">
        <div className="page-container home-footer-grid">
          <div className="home-footer-brand">
            <img
              src="/assets/azani-logo 1.png"
              alt=""
              className="home-footer-logo"
            />
            <p className="text-muted">
              Built for growing businesses who want clarity, not complexity.
            </p>
          </div>

          <nav className="home-footer-nav" aria-label="Footer navigation">
            <div className="home-footer-links">
              <NavLink to="/" className="home-footer-link">Home</NavLink>
              <NavLink to="/login" className="home-footer-link">Sign In</NavLink>
              <NavLink to="/register" className="home-footer-link">Get Started</NavLink>
            </div>
          </nav>

          <div className="home-footer-social">
            <a
              href="https://webloom-tech.onrender.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="home-footer-link company-blue"
            >
              Webloom Tech
            </a>
          </div>
        </div>

        <div className="home-footer-bottom">
          <p className="text-sm text-muted">
            © {new Date().getFullYear()} Azani SmartDuka. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}