def register(client, **overrides):
    data = {"username": "anna", "email": "anna@test.com", "password": "Password123!"}
    return client.post("/auth/register", json=data | overrides)


def test_register_and_login(client):
    assert register(client).status_code == 201

    response = client.post(
        "/auth/login", json={"email": "anna@test.com", "password": "Password123!"}
    )
    assert response.status_code == 200
    token = response.json()["access_token"]

    me = client.get("/profile/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["username"] == "anna"
    assert me.json()["is_admin"] is False
    assert "password" not in me.text


def test_registered_users_are_never_admins(client):
    register(client, **{"is_admin": True})
    token = client.post(
        "/auth/login", json={"email": "anna@test.com", "password": "Password123!"}
    ).json()["access_token"]
    me = client.get("/profile/me", headers={"Authorization": f"Bearer {token}"})
    assert me.json()["is_admin"] is False


def test_duplicate_email_or_username_is_rejected(client):
    register(client)
    assert register(client, username="other").status_code == 400
    assert register(client, email="other@test.com").status_code == 400
    # Same email in another case is still the same email
    assert register(client, username="x1x", email="ANNA@test.com").status_code == 400


def test_weak_input_is_rejected(client):
    assert register(client, password="short").status_code == 422
    assert register(client, username="ab").status_code == 422
    assert register(client, email="not-an-email").status_code == 422


def test_wrong_password_and_unknown_email_look_the_same(client):
    register(client)
    wrong = client.post(
        "/auth/login", json={"email": "anna@test.com", "password": "nope"}
    )
    unknown = client.post(
        "/auth/login", json={"email": "no@test.com", "password": "nope"}
    )
    assert wrong.status_code == unknown.status_code == 400
    assert wrong.json() == unknown.json()


def test_protected_endpoints_need_a_valid_token(client):
    assert client.get("/profile/me").status_code in (401, 403)
    bad = client.get("/profile/me", headers={"Authorization": "Bearer garbage"})
    assert bad.status_code == 401


def test_users_endpoints_no_longer_exist(client):
    # These used to let anyone list, edit and delete every account.
    assert client.get("/users/").status_code == 404
    assert client.delete("/users/1").status_code == 404


def test_profile_update_rejects_taken_email(make_user):
    anna = make_user("anna")
    make_user("ben")
    response = anna.put(
        "/profile/me", json={"username": "anna", "email": "ben@test.com"}
    )
    assert response.status_code == 400

    ok = anna.put("/profile/me", json={"username": "anna2", "email": "anna@test.com"})
    assert ok.status_code == 200
    assert ok.json()["username"] == "anna2"


def test_change_password(client, make_user):
    anna = make_user("anna")
    wrong = anna.put(
        "/profile/me/password",
        json={"current_password": "x", "new_password": "NewPassword1"},
    )
    assert wrong.status_code == 400

    ok = anna.put(
        "/profile/me/password",
        json={"current_password": "Password123!", "new_password": "NewPassword1"},
    )
    assert ok.status_code == 200
    login = client.post(
        "/auth/login", json={"email": "anna@test.com", "password": "NewPassword1"}
    )
    assert login.status_code == 200


def test_delete_own_account(client, make_user):
    anna = make_user("anna")
    assert anna.delete("/profile/me").status_code == 204
    login = client.post(
        "/auth/login", json={"email": "anna@test.com", "password": "Password123!"}
    )
    assert login.status_code == 400
