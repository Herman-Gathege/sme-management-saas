# /backend/app/auth/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity,
    get_jwt,
    create_refresh_token
)

from ..extensions import db
from ..models.organization import Organization
from ..models.user import User
from ..models.device import Device
from ..utils.password_policy import validate_password
from datetime import datetime, timedelta
import secrets

from werkzeug.security import generate_password_hash


auth_bp = Blueprint("auth", __name__)

MAX_FAILURES = 5
LOCK_DURATION_MINUTES = 15
RESET_TOKEN_TTL_MINUTES = 60


def _utcnow():
    return datetime.utcnow()


def _is_locked(user):
    return user.locked_until is not None and user.locked_until > _utcnow()


def _record_failure(user):
    user.failed_login_count = (user.failed_login_count or 0) + 1
    if user.failed_login_count >= MAX_FAILURES:
        user.locked_until = _utcnow() + timedelta(minutes=LOCK_DURATION_MINUTES)
    db.session.commit()


def _clear_failures(user):
    user.failed_login_count = 0
    user.locked_until = None

# -------------------------
# Register Organization + Owner
# -------------------------

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json()

    if not data or not data.get("email") or not data.get("password"):
        return jsonify({"error": "Email and password required"}), 400

    user = User.query.filter_by(
        email=data.get("email"),
        is_active=True
    ).first()

    # 1️⃣ Account lockout check before password verification.
    if user and _is_locked(user):
        return jsonify(
            {"error": "Account temporarily locked. Try again later."}
        ), 401

    # 2️⃣ Validate credentials FIRST
    if not user or not user.check_password(data.get("password")):
        if user:
            _record_failure(user)
        # Generic response for both unknown email and bad password.
        return jsonify({"error": "Invalid credentials"}), 401

    # 3️⃣ If user belongs to organization → validate org
    if user.organization_id:

        org = user.organization

        if not org:
            return jsonify({"error": "Organization not found"}), 403

        # Hard stop if org disabled
        if not org.is_active:
            return jsonify({"error": "Organization is inactive"}), 403

        # Trial expired
        if org.subscription_status == "trial" and org.trial_ends_at:
            if datetime.utcnow() > org.trial_ends_at:
                return jsonify({"error": "Trial expired. Contact admin."}), 403

        # Paid expired
        if org.subscription_status == "active" and org.subscription_ends_at:
            if datetime.utcnow() > org.subscription_ends_at:
                return jsonify({"error": "Subscription expired"}), 403

        # Suspended
        if org.subscription_status == "suspended":
            return jsonify({"error": "Organization suspended"}), 403

    # 4️⃣ Reset any lockout/failure counters on success.
    _clear_failures(user)

    # 5️⃣ Issue tokens
    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "organization_id": user.organization_id,
            "role": user.role
        }
    )

    refresh_token = create_refresh_token(identity=str(user.id))

    # Persist refresh token so /auth/refresh can validate the presented
    # token and logout can revoke it.
    user.refresh_token = refresh_token
    db.session.commit()

    return jsonify({
        "access_token": access_token,
        "refresh_token": refresh_token
    })


@auth_bp.route("/refresh", methods=["POST"])
@jwt_required(refresh=True)
def refresh():
    user_id = get_jwt_identity()

    user = User.query.get(int(user_id))
    if not user or not user.is_active:
        return jsonify({"error": "User not found"}), 401

    presented = request.headers.get("Authorization", "").replace("Bearer ", "")

    if user.refresh_token is None:
        # Legacy backfill: accept once, then store.
        user.refresh_token = presented
        db.session.commit()
    elif user.refresh_token != presented:
        return jsonify({"error": "Invalid refresh token"}), 401

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "organization_id": user.organization_id,
            "role": user.role
        }
    )

    new_refresh_token = create_refresh_token(identity=str(user.id))
    user.refresh_token = new_refresh_token
    db.session.commit()

    return jsonify({
        "access_token": access_token,
        "refresh_token": new_refresh_token
    })


@auth_bp.route("/logout", methods=["POST"])
@jwt_required(verify_type=False)
def logout():
    user_id = get_jwt_identity()

    user = User.query.get(int(user_id))
    if user:
        # Empty string = revoked session. NULL means "legacy pre-migration
        # token" and is accepted once on /refresh for backfill.
        user.refresh_token = ""
        db.session.commit()

    return jsonify({"message": "Logged out"}), 200


@auth_bp.route("/forgot-password", methods=["POST"])
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = data.get("email")
    generic = {"message": "If that email exists, a reset link has been sent."}

    if not email:
        return jsonify(generic), 200

    user = User.query.filter_by(email=email).first()

    if not user:
        # Same generic response — no account enumeration.
        return jsonify(generic), 200

    token = secrets.token_urlsafe(32)
    user.reset_token = token
    user.reset_token_expiry = _utcnow() + timedelta(minutes=RESET_TOKEN_TTL_MINUTES)
    db.session.commit()

    # DEV ONLY: no email/SMTP infrastructure yet. Return the token so the
    # flow can be tested locally. Remove before shipping to production.
    response = dict(generic)
    response["reset_token"] = token
    return jsonify(response), 200


@auth_bp.route("/reset-password", methods=["POST"])
def reset_password():
    data = request.get_json(silent=True) or {}
    token = data.get("token")
    new_password = data.get("new_password")

    if not token or not new_password:
        return jsonify({"error": "Token and new_password are required"}), 400

    user = User.query.filter_by(reset_token=token).first()
    if (
        not user
        or not user.reset_token_expiry
        or user.reset_token_expiry <= _utcnow()
    ):
        return jsonify({"error": "Invalid or expired token"}), 400

    ok, message = validate_password(new_password, email=user.email)
    if not ok:
        return jsonify({"error": message}), 400

    user.password_hash = generate_password_hash(new_password)
    # Empty string = revoked session; NULL = legacy token (backfill on refresh).
    user.refresh_token = ""
    user.reset_token = None
    user.reset_token_expiry = None
    user.failed_login_count = 0
    user.locked_until = None
    db.session.commit()

    return jsonify({"message": "Password reset successful"}), 200


@auth_bp.route("/change-password", methods=["POST"])
@jwt_required()
def change_password():
    data = request.get_json(silent=True) or {}
    current_password = data.get("current_password")
    new_password = data.get("new_password")

    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({"error": "User not found"}), 401

    if not current_password or not new_password:
        return jsonify({"error": "current_password and new_password are required"}), 400

    if not user.check_password(current_password):
        return jsonify({"error": "Current password is incorrect"}), 401

    if new_password == current_password:
        return jsonify({"error": "New password must differ from current password"}), 400

    ok, message = validate_password(new_password, email=user.email)
    if not ok:
        return jsonify({"error": message}), 400

    user.password_hash = generate_password_hash(new_password)
    # Invalidate all sessions (empty string = revoked, not legacy NULL).
    user.refresh_token = ""
    db.session.commit()

    return jsonify({"message": "Password changed"}), 200


# -------------------------
# Authenticated User Info
# -------------------------
@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    claims = get_jwt()

    user = User.query.get(user_id)
    if not user or not user.is_active:
        return jsonify({"error": "Invalid token"}), 401

    default_device_id = None
    if user.branch_id:
        first_device = (
            Device.query
            .filter_by(branch_id=user.branch_id)
            .order_by(Device.id)
            .first()
        )
        default_device_id = first_device.id if first_device else None

    response = {
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "branch_id": user.branch_id,
            "device_id": default_device_id
        }
    }

    # Only attach organization if exists
    if user.organization_id:
        org = user.organization
        response["organization"] = {
            "id": org.id,
            "name": org.name,
            "subscription_status": org.subscription_status,
            "is_active": org.is_active
        }
    else:
        response["organization"] = None

    return jsonify(response)


