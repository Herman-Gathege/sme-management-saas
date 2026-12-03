# backend/app/cli.py
"""One-time organisation/owner provisioning.

Disabled by default. It only runs when BOTH environment variables are set:
    ALLOW_BOOTSTRAP=true
    BOOTSTRAP_PASSWORD=<strong password>

The password is read from the environment (never hard-coded, never logged).
After provisioning, unset ALLOW_BOOTSTRAP so the command refuses to run again.
"""
import os

import click
from flask import Flask

from .extensions import db
from .models.organization import Organization
from .models.user import User


def register_cli(app: Flask) -> None:
    @app.cli.command("bootstrap-owner")
    @click.option("--org-name", default="Webloom Internal", show_default=True)
    @click.option("--email", default="admin@webloomtechkenya.com", show_default=True)
    @click.option("--full-name", default="Webloom Admin", show_default=True)
    def bootstrap_owner(org_name, email, full_name):
        if os.environ.get("ALLOW_BOOTSTRAP", "false").lower() != "true":
            raise click.ClickException(
                "Bootstrap disabled. Set ALLOW_BOOTSTRAP=true to enable once."
            )

        password = os.environ.get("BOOTSTRAP_PASSWORD")
        if not password or len(password) < 12:
            raise click.ClickException(
                "BOOTSTRAP_PASSWORD must be set and at least 12 characters."
            )

        with app.app_context():
            org = Organization.query.filter_by(name=org_name).first()
            if org is None:
                org = Organization(
                    name=org_name,
                    subscription_status="trial",
                    is_active=True,
                )
                db.session.add(org)
                db.session.commit()

            user = User.query.filter_by(email=email).first()
            if user is None:
                user = User(
                    organization_id=org.id,
                    full_name=full_name,
                    email=email,
                    role="owner",
                    is_active=True,
                )
                user.set_password(password)
                db.session.add(user)
                db.session.commit()
                click.echo(
                    f"Created organisation '{org_name}' (id={org.id}) and owner "
                    f"'{email}' (id={user.id})."
                )
            else:
                click.echo(
                    f"Owner '{email}' already exists (id={user.id}); no change made."
                )