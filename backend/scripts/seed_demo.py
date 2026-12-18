"""Fill an empty database with demo data: uv run python -m scripts.seed_demo"""

from app.db.seed import seed_demo_data

if __name__ == "__main__":
    seed_demo_data()
    print("Done. Log in with admin, maria or tom and the password Password123!")
