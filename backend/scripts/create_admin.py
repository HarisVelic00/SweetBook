"""Create an admin account: uv run python -m scripts.create_admin USERNAME EMAIL"""

import getpass
import sys

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.crud import user as crud


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("Usage: python -m scripts.create_admin USERNAME EMAIL")

    username, email = sys.argv[1], sys.argv[2]
    password = getpass.getpass("Password (min 8 characters): ")
    if len(password) < 8:
        sys.exit("Password is too short.")

    with SessionLocal() as db:
        if crud.get_user_by_email(db, email) or crud.get_user_by_username(db, username):
            sys.exit("That username or email already exists.")
        crud.create_user(db, username, email, hash_password(password), is_admin=True)

    print(f"Admin '{username}' created.")


if __name__ == "__main__":
    main()
