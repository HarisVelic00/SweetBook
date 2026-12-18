import io

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 100


def test_comments(make_user, make_recipe, admin):
    anna, ben = make_user("anna"), make_user("ben")
    recipe = make_recipe(anna)
    url = f"/comments/recipes/{recipe['id']}"

    created = ben.post(url, json={"text": "Lovely"})
    assert created.status_code == 201
    assert created.json()["user"]["username"] == "ben"
    assert ben.post(url, json={"text": ""}).status_code == 422
    assert ben.post(url, json={"text": "x" * 501}).status_code == 422
    assert len(anna.get(url).json()) == 1

    comment_id = created.json()["id"]
    assert anna.delete(f"/comments/{comment_id}").status_code == 403
    assert admin.delete(f"/comments/{comment_id}").status_code == 204
    assert ben.delete(f"/comments/{comment_id}").status_code == 404


def test_ratings(make_user, make_recipe):
    anna, ben = make_user("anna"), make_user("ben")
    recipe = make_recipe(anna)
    rid = recipe["id"]

    assert ben.post("/rating/", json={"recipe_id": rid, "value": 6}).status_code == 422
    assert ben.post("/rating/", json={"recipe_id": rid, "value": 4}).status_code == 201
    assert ben.post("/rating/", json={"recipe_id": rid, "value": 5}).status_code == 400

    assert ben.put(f"/rating/{rid}", json={"value": 2}).json()["value"] == 2
    assert ben.get(f"/rating/recipe/{rid}/average").json() == {
        "average": 2.0,
        "count": 1,
    }
    assert len(ben.get("/rating/me").json()) == 1
    assert ben.delete(f"/rating/{rid}").status_code == 200
    assert ben.delete(f"/rating/{rid}").status_code == 404


def test_favorites(make_user, make_recipe):
    anna, ben = make_user("anna"), make_user("ben")
    rid = make_recipe(anna)["id"]

    assert ben.post("/favorites/", json={"recipe_id": rid}).status_code == 201
    assert ben.post("/favorites/", json={"recipe_id": rid}).status_code == 400
    assert ben.get(f"/favorites/recipe/{rid}/count").json() == 1

    mine = ben.get("/favorites/").json()
    assert mine[0]["recipe"]["title"] == "Chocolate cake"
    assert anna.get("/favorites/").json() == []

    assert ben.delete(f"/favorites/{rid}").status_code == 200
    assert ben.delete(f"/favorites/{rid}").status_code == 404


def upload(person, recipe_id, content, filename="photo.png"):
    return person.post(
        f"/recipes/{recipe_id}/images",
        files={"file": (filename, io.BytesIO(content), "image/png")},
    )


def test_image_upload(client, make_user, make_recipe):
    anna, ben = make_user("anna"), make_user("ben")
    rid = make_recipe(anna)["id"]

    response = upload(anna, rid, PNG)
    assert response.status_code == 201
    url = response.json()["url"]
    assert url.startswith("/uploads/recipes/") and url.endswith(".png")
    assert client.get(url).status_code == 200

    assert upload(ben, rid, PNG).status_code == 403


def test_upload_ignores_the_client_filename(make_user, make_recipe):
    anna = make_user("anna")
    rid = make_recipe(anna)["id"]

    response = upload(anna, rid, PNG, filename="../../../evil.png")
    assert response.status_code == 201
    assert "evil" not in response.json()["url"]
    assert ".." not in response.json()["url"]


def test_upload_rejects_non_images_and_big_files(make_user, make_recipe):
    anna = make_user("anna")
    rid = make_recipe(anna)["id"]

    # A script with an image name is still a script
    assert upload(anna, rid, b"<?php echo 1;", "shell.png").status_code == 400
    assert upload(anna, rid, b"hello", "notes.txt").status_code == 400
    assert upload(anna, rid, PNG + b"0" * (6 * 1024 * 1024)).status_code == 413


def test_deleting_an_image_removes_the_file(client, make_user, make_recipe):
    anna = make_user("anna")
    rid = make_recipe(anna)["id"]
    image = upload(anna, rid, PNG).json()

    assert client.get(image["url"]).status_code == 200
    assert anna.delete(f"/recipe-images/{image['id']}").status_code == 200
    assert client.get(image["url"]).status_code == 404


def test_shopping_list(make_user, make_recipe):
    anna, ben = make_user("anna"), make_user("ben")
    rid = make_recipe(anna)["id"]

    items = [
        {"name": "Flour", "quantity": "200 g", "recipe_id": rid},
        {"name": "Eggs", "quantity": "3", "recipe_id": rid},
        {"name": "Milk"},
    ]
    added = anna.post("/shopping-list/", json={"items": items})
    assert added.status_code == 201
    assert [i["name"] for i in added.json()] == ["Flour", "Eggs", "Milk"]
    assert added.json()[0]["recipe_title"] == "Chocolate cake"
    assert added.json()[2]["recipe_title"] is None

    flour = added.json()[0]["id"]
    assert anna.patch(f"/shopping-list/{flour}", json={"checked": True}).json()[
        "checked"
    ]
    # Ticked items move to the bottom
    assert anna.get("/shopping-list/").json()[-1]["name"] == "Flour"

    # Another user cannot see or touch it
    assert ben.get("/shopping-list/").json() == []
    assert (
        ben.patch(f"/shopping-list/{flour}", json={"checked": False}).status_code == 404
    )
    assert ben.delete(f"/shopping-list/{flour}").status_code == 404

    assert anna.delete("/shopping-list/").status_code == 204  # ticked items only
    assert [i["name"] for i in anna.get("/shopping-list/").json()] == ["Eggs", "Milk"]
    assert (
        anna.delete("/shopping-list/", params={"checked_only": False}).status_code
        == 204
    )
    assert anna.get("/shopping-list/").json() == []


def test_shopping_list_validation(make_user):
    anna = make_user("anna")
    assert anna.post("/shopping-list/", json={"items": []}).status_code == 422
    assert (
        anna.post("/shopping-list/", json={"items": [{"name": ""}]}).status_code == 422
    )
    bad = anna.post(
        "/shopping-list/", json={"items": [{"name": "x", "recipe_id": 999}]}
    )
    assert bad.status_code == 404


def test_shopping_item_survives_recipe_deletion(make_user, make_recipe):
    anna = make_user("anna")
    rid = make_recipe(anna)["id"]
    anna.post("/shopping-list/", json={"items": [{"name": "Flour", "recipe_id": rid}]})

    anna.delete(f"/recipes/{rid}")
    items = anna.get("/shopping-list/").json()
    assert len(items) == 1 and items[0]["recipe_title"] is None
