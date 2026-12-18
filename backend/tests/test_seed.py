from sqlalchemy import func, select

from app.core.database import SessionLocal
from app.db.seed import PASSWORD, seed_demo_data
from app.models.recipe import Recipe
from app.models.user import User


def count(model):
    with SessionLocal() as db:
        return db.scalar(select(func.count(model.id)))


def test_seed_fills_an_empty_database_once(client):
    seed_demo_data()
    assert count(User) == 3
    assert count(Recipe) == 8

    seed_demo_data()  # a second run must not add anything
    assert count(User) == 3
    assert count(Recipe) == 8


def test_demo_accounts_can_log_in_and_admin_is_admin(client):
    seed_demo_data()

    for name, is_admin in (("admin", True), ("maria", False), ("tom", False)):
        login = client.post(
            "/auth/login",
            json={"email": f"{name}@example.com", "password": PASSWORD},
        )
        assert login.status_code == 200
        me = client.get(
            "/profile/me",
            headers={"Authorization": f"Bearer {login.json()['access_token']}"},
        )
        assert me.json()["is_admin"] is is_admin


def test_seed_never_touches_a_database_with_users(make_user):
    make_user("existing")
    seed_demo_data()
    assert count(User) == 1
    assert count(Recipe) == 0


def test_demo_recipes_are_complete(client):
    seed_demo_data()
    recipes = client.get("/recipes/").json()
    assert all(r["ingredients"] and r["images"] and r["servings"] for r in recipes)
    assert any(r["rating_count"] for r in recipes)


def test_missing_demo_images_are_restored(client):
    from app.core.uploads import upload_path

    seed_demo_data()
    picture = upload_path() / "pancakes.jpg"
    picture.unlink()

    seed_demo_data()  # database is not empty, but the file comes back
    assert picture.is_file()
