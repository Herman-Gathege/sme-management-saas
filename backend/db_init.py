"""Baseline the database schema.

The repository never shipped a base migration: its "initial" migration assumes
the core tables already exist (they were created with db.create_all during
development). On a fresh database we therefore build the current schema from the
models and stamp Alembic at head. On an existing database we apply pending
migrations normally.
"""
from sqlalchemy import inspect

from app import create_app
from app.extensions import db
from flask_migrate import upgrade, stamp

# Ensure every model is imported so metadata is complete.
import app.models  # noqa: F401

app = create_app()

with app.app_context():
    tables = inspect(db.engine).get_table_names()
    if "alembic_version" not in tables:
        print("empty database detected: creating baseline schema from models")
        db.create_all()
        stamp(revision="head")
        print("baseline schema created and stamped at head")
    else:
        print("existing database detected: applying pending migrations")
        upgrade()