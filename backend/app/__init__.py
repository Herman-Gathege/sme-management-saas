# backend/app/__init__.py
from flask import Flask, jsonify, request
from werkzeug.exceptions import HTTPException
from flask_cors import CORS
from sqlalchemy import text

from .config import Config
from .extensions import db, jwt, migrate
from .celery_app import create_celery

from .modules.sales.routes import sales_bp
from .modules.stock.routes import stock_bp
from .modules.customers.routes import customers_bp
from .modules.staff.routes import staff_bp
from .modules.reports.routes import reports_bp
from .auth.routes import auth_bp
from app.modules.customers.payments_routes import customer_payments_bp
from app.modules.suppliers.payments.routes import payments_bp as supplier_payments_bp
from app.super_admin.routes import super_admin_bp
from app.modules.kra_compliance.branches.routes import branches_bp
from app.modules.kra_compliance.devices.routes import devices_bp
from app.modules.kra_compliance.admin_functions.routes import admin_bp
from app.modules.kra.routes import kra_bp

# Import models so Flask-Migrate sees them
from .models import payment, customer, user  # noqa: F401
from app.modules.suppliers.routes import suppliers_bp
from app.modules.suppliers.purchases.routes import purchases_bp
from app.modules.profits.routes import profits_bp


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)

    # JWT error handlers
    @jwt.unauthorized_loader
    def missing_token(reason):
        return {"error": "Missing token"}, 401

    @jwt.invalid_token_loader
    def invalid_token(reason):
        return {"error": "Invalid token"}, 401

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return {"error": "Token expired"}, 401

    origins = app.config.get("CORS_ORIGINS") or []
    CORS(
        app,
        origins=origins,
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
        allow_headers=["Content-Type", "Authorization"],
        supports_credentials=True,
    )

    # --- Health endpoints (used by Docker healthcheck and the proxy) ---
    @app.route("/health", methods=["GET"])
    @app.route("/api/health", methods=["GET"])
    def health():
        try:
            db.session.execute(text("SELECT 1"))
            return jsonify({"status": "ok", "db": "ok"}), 200
        except Exception as exc:  # pragma: no cover - defensive
            app.logger.exception("health check failed")
            return jsonify({"status": "error", "db": "unavailable"}), 503

    # Register blueprints
    app.register_blueprint(profits_bp)
    app.register_blueprint(auth_bp, url_prefix="/auth")
    app.register_blueprint(staff_bp, url_prefix="/api/staff")
    app.register_blueprint(sales_bp, url_prefix="/api/sales")
    app.register_blueprint(stock_bp, url_prefix="/api/stock")
    app.register_blueprint(reports_bp, url_prefix="/api/reports")
    app.register_blueprint(customers_bp)
    app.register_blueprint(suppliers_bp)
    app.register_blueprint(purchases_bp)
    app.register_blueprint(customer_payments_bp)
    app.register_blueprint(supplier_payments_bp)
    app.register_blueprint(super_admin_bp)
    app.register_blueprint(branches_bp)
    app.register_blueprint(devices_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(kra_bp)

    # Register one-time provisioning CLI (disabled unless explicitly enabled)
    from app.cli import register_cli

    register_cli(app)

    # Configure Celery
    create_celery(app)

    @app.errorhandler(HTTPException)
    def handle_http_exception(exc):
        if request.path.startswith(("/api/", "/auth/")):
            return jsonify({"error": exc.description}), exc.code
        return exc

    return app