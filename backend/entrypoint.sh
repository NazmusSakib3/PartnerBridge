#!/bin/sh
set -e

echo "Waiting for Postgres..."
python - <<'PY'
import os, time
import psycopg

host = os.getenv("POSTGRES_HOST", "db")
port = int(os.getenv("POSTGRES_PORT", "5432"))
user = os.getenv("POSTGRES_USER", "partnerbridge")
password = os.getenv("POSTGRES_PASSWORD", "partnerbridge")
dbname = os.getenv("POSTGRES_DB", "partnerbridge")

for _ in range(60):
    try:
        with psycopg.connect(
            host=host, port=port, user=user, password=password, dbname=dbname
        ):
            break
    except Exception:
        time.sleep(1)
else:
    raise SystemExit("Postgres not ready")
PY

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
  python manage.py makemigrations accounts catalog orders billing --noinput
  python manage.py migrate --noinput
  python manage.py seed_demo || true
fi

exec "$@"
