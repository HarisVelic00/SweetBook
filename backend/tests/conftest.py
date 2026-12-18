"""Test setup.

The tests need a real PostgreSQL database (set DATABASE_URL to a *test*
database, never your development one). The tables are created by running the
Alembic migrations, so the migrations are tested too.
"""

import os
import tempfile
from itertools import count

import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import text

from alembic import command

# Must be set before the app is imported, because settings are read on import.
os.environ.setdefault(
    "DATABASE_URL", "postgresql+psycopg://admin:admin@localhost:5432/SweetBook_test"
)
os.environ.setdefault("SECRET_KEY", "test-only-secret-key-0123456789abcdef")
os.environ["SEED_DEMO_DATA"] = "false"
os.environ["UPLOAD_DIR"] = tempfile.mkdtemp(prefix="sweetbook-uploads-")

from app.core.database import SessionLocal, engine  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.crud import user as user_crud  # noqa: E402
from app.main import app  # noqa: E402

PASSWORD = "Password123!"
_numbers = count(1)


@pytest.fixture(scope="session", autouse=True)
def migrated_database():
    command.upgrade(Config("alembic.ini"), "head")
    yield


@pytest.fixture(autouse=True)
def clean_tables():
    """Empty every table before each test so tests do not affect each other."""
    with engine.begin() as conn:
        tables = conn.execute(
            text(
                "SELECT tablename FROM pg_tables "
                "WHERE schemaname = 'public' AND tablename <> 'alembic_version'"
            )
        ).scalars()
        names = ", ".join(f'"{t}"' for t in tables)
        if names:
            conn.execute(text(f"TRUNCATE {names} RESTART IDENTITY CASCADE"))
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


class Person:
    """A logged-in user: remembers the id and sends the token with each request."""

    def __init__(self, client: TestClient, user_id: int, token: str):
        self.client = client
        self.id = user_id
        self.headers = {"Authorization": f"Bearer {token}"}

    def get(self, url, **kw):
        return self.client.get(url, headers=self.headers, **kw)

    def post(self, url, **kw):
        return self.client.post(url, headers=self.headers, **kw)

    def put(self, url, **kw):
        return self.client.put(url, headers=self.headers, **kw)

    def patch(self, url, **kw):
        return self.client.patch(url, headers=self.headers, **kw)

    def delete(self, url, **kw):
        return self.client.delete(url, headers=self.headers, **kw)


@pytest.fixture
def make_user(client):
    def _make(name: str | None = None, admin: bool = False) -> Person:
        name = name or f"user{next(_numbers)}"
        with SessionLocal() as db:
            user = user_crud.create_user(
                db, name, f"{name}@test.com", hash_password(PASSWORD), is_admin=admin
            )
            user_id = user.id
        response = client.post(
            "/auth/login", json={"email": f"{name}@test.com", "password": PASSWORD}
        )
        return Person(client, user_id, response.json()["access_token"])

    return _make


@pytest.fixture
def admin(make_user):
    return make_user("boss", admin=True)


@pytest.fixture
def category(admin):
    return admin.post("/categories/", json={"name": "Cakes"}).json()


@pytest.fixture
def make_recipe(category):
    def _make(owner: Person, **overrides) -> dict:
        data = {
            "title": "Chocolate cake",
            "description": "Rich and moist",
            "instructions": "Mix. Bake.",
            "category_id": category["id"],
            "servings": 8,
        } | overrides
        response = owner.post("/recipes/", json=data)
        assert response.status_code == 201, response.text
        return response.json()

    return _make
