#!/usr/bin/env sh
set -e

# Initialise / migrate the database (skipped by the worker to avoid a race).
if [ "${SKIP_DB_INIT:-0}" != "1" ]; then
    python db_init.py
fi

# If a command was supplied (e.g. the Celery worker), run it; otherwise serve.
if [ "$#" -gt 0 ]; then
    exec "$@"
fi

echo "starting gunicorn"
exec gunicorn --workers 1 --bind 0.0.0.0:8000 --timeout 120 --access-logfile - run:app