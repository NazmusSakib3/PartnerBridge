import os
import subprocess
import sys


def main() -> None:
    if not os.getenv("DATABASE_URL"):
        print("DATABASE_URL is not set; skipping database migrations and seed.")
        return
    subprocess.run([sys.executable, "manage.py", "migrate", "--noinput"], check=True)
    subprocess.run([sys.executable, "manage.py", "seed_demo"], check=True)


if __name__ == "__main__":
    main()
