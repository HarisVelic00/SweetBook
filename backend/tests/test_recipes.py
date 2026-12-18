def test_anyone_can_read_recipes_but_only_users_can_create(
    client, make_user, make_recipe
):
    anna = make_user("anna")
    recipe = make_recipe(anna)

    assert client.get("/recipes/").status_code == 200
    assert client.get(f"/recipes/{recipe['id']}").json()["title"] == "Chocolate cake"

    created = client.post(
        "/recipes/",
        json={"title": "x", "instructions": "y", "category_id": recipe["category_id"]},
    )
    assert created.status_code in (401, 403)


def test_recipe_needs_an_existing_category(make_user):
    anna = make_user("anna")
    response = anna.post(
        "/recipes/", json={"title": "x", "instructions": "y", "category_id": 999}
    )
    assert response.status_code == 400


def test_recipe_validation(make_user, category):
    anna = make_user("anna")
    base = {"instructions": "y", "category_id": category["id"]}
    assert anna.post("/recipes/", json=base | {"title": ""}).status_code == 422
    assert (
        anna.post("/recipes/", json=base | {"title": "x", "servings": 0}).status_code
        == 422
    )


def test_only_the_owner_can_edit_or_delete(make_user, make_recipe):
    anna, ben = make_user("anna"), make_user("ben")
    recipe = make_recipe(anna)
    url = f"/recipes/{recipe['id']}"

    assert ben.put(url, json={"title": "Hacked"}).status_code == 403
    assert ben.delete(url).status_code == 403
    assert anna.put(url, json={"title": "Better cake"}).json()["title"] == "Better cake"
    assert anna.delete(url).status_code == 204
    assert ben.get(url).status_code == 404


def test_missing_recipe_returns_404_everywhere(make_user):
    anna = make_user("anna")
    assert anna.get("/recipes/999").status_code == 404
    assert anna.put("/recipes/999", json={"title": "x"}).status_code == 404
    assert anna.post("/comments/recipes/999", json={"text": "hi"}).status_code == 404
    assert anna.post("/favorites/", json={"recipe_id": 999}).status_code == 404
    assert anna.post("/rating/", json={"recipe_id": 999, "value": 5}).status_code == 404
    assert anna.get("/recipes/999/ingredients").status_code == 404


def test_search_filter_and_sort(admin, make_user, make_recipe):
    anna = make_user("anna")
    pies = admin.post("/categories/", json={"name": "Pies"}).json()
    cake = make_recipe(anna, title="Chocolate cake", description="Rich")
    pie = make_recipe(
        anna, title="Apple pie", description="Spiced", category_id=pies["id"]
    )
    cookie = make_recipe(
        anna, title="Zesty cookies", description="Crunchy", category_id=pies["id"]
    )

    titles = lambda r: [x["title"] for x in r.json()]  # noqa: E731

    assert titles(anna.get("/recipes/", params={"q": "apple"})) == ["Apple pie"]
    assert titles(anna.get("/recipes/", params={"q": "rich"})) == ["Chocolate cake"]
    # The category name is searched too
    assert set(titles(anna.get("/recipes/", params={"q": "pies"}))) == {
        "Apple pie",
        "Zesty cookies",
    }
    assert set(titles(anna.get("/recipes/", params={"category_id": pies["id"]}))) == {
        "Apple pie",
        "Zesty cookies",
    }
    assert titles(anna.get("/recipes/", params={"sort": "title"})) == [
        "Apple pie",
        "Chocolate cake",
        "Zesty cookies",
    ]
    assert (
        titles(anna.get("/recipes/", params={"sort": "newest"}))[0] == "Zesty cookies"
    )

    ben = make_user("ben")
    ben.post("/rating/", json={"recipe_id": pie["id"], "value": 5})
    ben.post("/rating/", json={"recipe_id": cake["id"], "value": 2})
    assert titles(anna.get("/recipes/", params={"sort": "rating"}))[:2] == [
        "Apple pie",
        "Chocolate cake",
    ]

    ben.post("/favorites/", json={"recipe_id": cookie["id"]})
    assert (
        titles(anna.get("/recipes/", params={"sort": "popular"}))[0] == "Zesty cookies"
    )

    assert anna.get("/recipes/", params={"sort": "nonsense"}).status_code == 422
    assert len(anna.get("/recipes/", params={"limit": 2}).json()) == 2


def test_recipe_includes_rating_and_favorite_numbers(make_user, make_recipe):
    anna, ben, cy = make_user("anna"), make_user("ben"), make_user("cy")
    recipe = make_recipe(anna)

    ben.post("/rating/", json={"recipe_id": recipe["id"], "value": 5})
    cy.post("/rating/", json={"recipe_id": recipe["id"], "value": 4})
    ben.post("/favorites/", json={"recipe_id": recipe["id"]})

    data = anna.get(f"/recipes/{recipe['id']}").json()
    assert data["average_rating"] == 4.5
    assert data["rating_count"] == 2
    assert data["favorite_count"] == 1


def test_ingredients_on_a_recipe(make_user, make_recipe):
    anna, ben = make_user("anna"), make_user("ben")
    recipe = make_recipe(anna)

    flour = anna.post("/ingredients/", json={"name": "Flour"}).json()
    # Same name again (any case) gives back the same ingredient
    assert (
        anna.post("/ingredients/", json={"name": "flour"}).json()["id"] == flour["id"]
    )

    url = f"/recipes/{recipe['id']}/ingredients"
    added = anna.post(url, json={"ingredient_id": flour["id"], "quantity": "200 g"})
    assert added.status_code == 200
    assert anna.post(url, json={"ingredient_id": flour["id"]}).status_code == 400
    assert anna.post(url, json={"ingredient_id": 999}).status_code == 404
    assert ben.post(url, json={"ingredient_id": flour["id"]}).status_code == 403

    data = anna.get(f"/recipes/{recipe['id']}").json()
    assert data["ingredients"][0]["ingredient_name"] == "Flour"
    assert data["ingredients"][0]["quantity"] == "200 g"


def test_only_admins_can_manage_categories_and_edit_ingredients(
    admin, make_user, category
):
    anna = make_user("anna")

    assert anna.post("/categories/", json={"name": "Pies"}).status_code == 403
    assert (
        anna.put(f"/categories/{category['id']}", json={"name": "x"}).status_code == 403
    )
    assert anna.delete(f"/categories/{category['id']}").status_code == 403
    assert (
        admin.post("/categories/", json={"name": "cakes"}).status_code == 400
    )  # duplicate

    ingredient = anna.post("/ingredients/", json={"name": "Flour"}).json()
    assert (
        anna.put(f"/ingredients/{ingredient['id']}", json={"name": "x"}).status_code
        == 403
    )
    assert anna.delete(f"/ingredients/{ingredient['id']}").status_code == 403
    assert (
        admin.put(
            f"/ingredients/{ingredient['id']}", json={"name": "Rye flour"}
        ).status_code
        == 200
    )
    assert admin.delete(f"/ingredients/{ingredient['id']}").status_code == 204


def test_anonymous_users_cannot_write_categories_or_ingredients(client, category):
    # These used to be open to everyone.
    assert client.post("/categories/", json={"name": "Hacked"}).status_code in (
        401,
        403,
    )
    assert client.delete(f"/categories/{category['id']}").status_code in (401, 403)
    assert client.post("/ingredients/", json={"name": "Hacked"}).status_code in (
        401,
        403,
    )


def test_category_with_recipes_cannot_be_deleted(
    admin, make_user, make_recipe, category
):
    make_recipe(make_user("anna"))
    assert admin.delete(f"/categories/{category['id']}").status_code == 400


def test_change_and_remove_a_recipe_ingredient(make_user, make_recipe):
    anna, ben = make_user("anna"), make_user("ben")
    recipe = make_recipe(anna)
    flour = anna.post("/ingredients/", json={"name": "Flour"}).json()
    link = anna.post(
        f"/recipes/{recipe['id']}/ingredients",
        json={"ingredient_id": flour["id"], "quantity": "200 g"},
    ).json()
    url = f"/recipe-ingredients/{link['id']}"

    assert ben.put(url, json={"quantity": "1 kg"}).status_code == 403
    assert ben.delete(url).status_code == 403

    assert anna.put(url, json={"quantity": "300 g"}).json()["quantity"] == "300 g"
    assert anna.delete(url).status_code == 204
    assert anna.delete(url).status_code == 404
    assert anna.get(f"/recipes/{recipe['id']}").json()["ingredients"] == []
