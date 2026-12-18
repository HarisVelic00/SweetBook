"""Demo data for local development and screenshots.

Only runs on an empty database (no users yet), so it never touches real data.
Every account gets the same well-known password, so never use this on a server.
"""

import shutil
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.core.uploads import upload_path
from app.models.category import Category
from app.models.comment import Comment
from app.models.favorite import Favorite
from app.models.ingredient import Ingredient
from app.models.rating import Rating
from app.models.recipe import Recipe
from app.models.recipe_image import RecipeImage
from app.models.recipe_ingredient import RecipeIngredient
from app.models.user import User

PASSWORD = "Password123!"
IMAGE_FOLDER = Path(__file__).resolve().parents[2] / "seed_images"

USERS = [
    ("admin", "admin@example.com", True),
    ("maria", "maria@example.com", False),
    ("tom", "tom@example.com", False),
]

CATEGORIES = ["Cakes", "Pies and Tarts", "Cookies", "Breakfast", "No-bake"]

# title, category, owner, servings, description, ingredients, steps, image
RECIPES = [
    (
        "Classic Chocolate Cake",
        "Cakes",
        "maria",
        8,
        "A rich, moist chocolate cake with a simple ganache.",
        [
            ("Flour", "250 g"),
            ("Sugar", "200 g"),
            ("Cocoa powder", "50 g"),
            ("Eggs", "3"),
            ("Butter", "150 g"),
            ("Milk", "1/2 cup"),
            ("Baking powder", "2 tsp"),
            ("Dark chocolate", "200 g"),
        ],
        "1. Heat the oven to 180 C and grease a 22 cm tin.\n2. Cream the butter and sugar, then beat in the eggs one at a time.\n3. Mix the flour, cocoa and baking powder, and fold them in with the milk.\n4. Bake for 35 minutes and let the cake cool.\n5. Melt the chocolate and spread it over the top.",
        "chocolate-cake.jpg",
    ),
    (
        "Lemon Tart",
        "Pies and Tarts",
        "maria",
        6,
        "A buttery crust filled with a sharp, silky lemon cream.",
        [
            ("Flour", "200 g"),
            ("Butter", "100 g"),
            ("Sugar", "150 g"),
            ("Eggs", "3"),
            ("Lemons", "3"),
            ("Cream", "1/2 cup"),
            ("Salt", "1 pinch"),
        ],
        "1. Rub the butter into the flour and a little sugar, then press the dough into a tart tin.\n2. Bake the crust blind for 15 minutes.\n3. Whisk the eggs, remaining sugar, lemon juice, zest and cream.\n4. Pour into the crust and bake for 25 minutes until just set.",
        "lemon-tart.jpg",
    ),
    (
        "Apple Pie",
        "Pies and Tarts",
        "tom",
        8,
        "Cinnamon apples under a golden, flaky crust.",
        [
            ("Flour", "300 g"),
            ("Butter", "180 g"),
            ("Apples", "6"),
            ("Sugar", "100 g"),
            ("Cinnamon", "1 1/2 tsp"),
            ("Lemons", "1"),
        ],
        "1. Make the dough from flour, cold butter and a few spoons of cold water. Chill it for 30 minutes.\n2. Slice the apples and toss them with sugar, cinnamon and lemon juice.\n3. Line a tin with two thirds of the dough, add the apples and cover with the rest.\n4. Bake at 190 C for 45 minutes.",
        "apple-pie.jpg",
    ),
    (
        "Fluffy Pancakes",
        "Breakfast",
        "tom",
        4,
        "Thick American-style pancakes, ready in 20 minutes.",
        [
            ("Flour", "200 g"),
            ("Milk", "1 1/2 cups"),
            ("Eggs", "2"),
            ("Sugar", "2 tbsp"),
            ("Baking powder", "2 tsp"),
            ("Butter", "30 g"),
        ],
        "1. Mix the dry ingredients in a bowl.\n2. Whisk the milk, eggs and melted butter, then stir them in until just combined.\n3. Cook small ladles of batter on a medium pan, about 2 minutes per side.",
        "pancakes.jpg",
    ),
    (
        "Tiramisu",
        "No-bake",
        "maria",
        6,
        "Coffee-soaked ladyfingers layered with mascarpone cream.",
        [
            ("Mascarpone", "500 g"),
            ("Eggs", "4"),
            ("Sugar", "100 g"),
            ("Ladyfingers", "24"),
            ("Espresso", "1 cup"),
            ("Cocoa powder", "2 tbsp"),
        ],
        "1. Whisk the egg yolks with the sugar, then fold in the mascarpone.\n2. Whip the egg whites to stiff peaks and fold them in.\n3. Dip the ladyfingers in the espresso and layer them with the cream.\n4. Chill for at least 6 hours and dust with cocoa before serving.",
        "tiramisu.jpg",
    ),
    (
        "Berry Cheesecake",
        "No-bake",
        "tom",
        10,
        "A creamy no-bake cheesecake with a berry topping.",
        [
            ("Digestive biscuits", "250 g"),
            ("Butter", "100 g"),
            ("Cream cheese", "600 g"),
            ("Cream", "1 cup"),
            ("Sugar", "100 g"),
            ("Berries", "300 g"),
        ],
        "1. Crush the biscuits and mix them with melted butter, then press into a tin.\n2. Beat the cream cheese, sugar and whipped cream, and spread it over the base.\n3. Chill for 5 hours and top with the berries.",
        "berry-cheesecake.jpg",
    ),
    (
        "Banana Bread",
        "Cakes",
        "maria",
        10,
        "The best use for very ripe bananas.",
        [
            ("Bananas", "3"),
            ("Flour", "250 g"),
            ("Sugar", "120 g"),
            ("Eggs", "2"),
            ("Butter", "80 g"),
            ("Baking powder", "1 tsp"),
            ("Walnuts", "3-4 tbsp"),
        ],
        "1. Mash the bananas and mix them with the melted butter, sugar and eggs.\n2. Stir in the flour and baking powder, then the chopped walnuts.\n3. Bake in a loaf tin at 175 C for 55 minutes.",
        "banana-bread.jpg",
    ),
    (
        "Oatmeal Cookies",
        "Cookies",
        "tom",
        24,
        "Chewy cookies with oats and raisins.",
        [
            ("Oats", "200 g"),
            ("Flour", "150 g"),
            ("Butter", "120 g"),
            ("Sugar", "100 g"),
            ("Eggs", "1"),
            ("Raisins", "1/2 cup"),
            ("Cinnamon", "1/2 tsp"),
        ],
        "1. Cream the butter and sugar, then beat in the egg.\n2. Stir in the oats, flour, cinnamon and raisins.\n3. Drop spoonfuls on a tray and bake at 180 C for 12 minutes.",
        "oatmeal-cookies.jpg",
    ),
]

# user, recipe title, rating
RATINGS = [
    ("tom", "Classic Chocolate Cake", 5),
    ("admin", "Classic Chocolate Cake", 5),
    ("maria", "Apple Pie", 4),
    ("tom", "Tiramisu", 5),
    ("admin", "Tiramisu", 4),
    ("maria", "Fluffy Pancakes", 4),
    ("admin", "Lemon Tart", 5),
    ("tom", "Lemon Tart", 4),
    ("maria", "Berry Cheesecake", 5),
    ("admin", "Banana Bread", 3),
    ("tom", "Banana Bread", 4),
]

FAVORITES = [
    ("tom", "Classic Chocolate Cake"),
    ("tom", "Tiramisu"),
    ("admin", "Lemon Tart"),
    ("maria", "Fluffy Pancakes"),
    ("maria", "Berry Cheesecake"),
    ("admin", "Classic Chocolate Cake"),
]

COMMENTS = [
    (
        "tom",
        "Classic Chocolate Cake",
        "Made this for a birthday and it disappeared in an hour.",
    ),
    ("admin", "Tiramisu", "Chill it overnight, it tastes even better the next day."),
    ("maria", "Fluffy Pancakes", "Great base recipe. I add a spoon of vanilla."),
    ("tom", "Lemon Tart", "Sharp and creamy, exactly what I wanted."),
]


def restore_demo_images() -> None:
    """Copy any demo picture that is missing from the upload folder.

    The database can outlive the uploads folder (for example after unpacking a
    new copy of the project), which leaves recipes pointing at files that are
    gone.
    """
    for source in IMAGE_FOLDER.glob("*.jpg"):
        target = upload_path() / source.name
        if not target.exists():
            shutil.copy(source, target)


def seed_demo_data() -> None:
    restore_demo_images()
    with SessionLocal() as db:
        if db.scalar(select(func.count(User.id))):
            return
        _fill(db)


def _fill(db: Session) -> None:
    users = {}
    for username, email, is_admin in USERS:
        user = User(
            username=username,
            email=email,
            password_hash=hash_password(PASSWORD),
            is_admin=is_admin,
        )
        db.add(user)
        users[username] = user

    categories = {name: Category(name=name) for name in CATEGORIES}
    db.add_all(categories.values())

    ingredients: dict[str, Ingredient] = {}
    for recipe in RECIPES:
        for name, _ in recipe[5]:
            if name not in ingredients:
                ingredients[name] = Ingredient(name=name)
    db.add_all(ingredients.values())
    db.flush()

    recipes = {}
    for title, category, owner, servings, description, items, steps, image in RECIPES:
        recipe = Recipe(
            title=title,
            description=description,
            instructions=steps,
            servings=servings,
            category_id=categories[category].id,
            user_id=users[owner].id,
        )
        db.add(recipe)
        db.flush()
        recipes[title] = recipe

        for name, quantity in items:
            db.add(
                RecipeIngredient(
                    recipe_id=recipe.id,
                    ingredient_id=ingredients[name].id,
                    quantity=quantity,
                )
            )

        source = IMAGE_FOLDER / image
        if source.is_file():
            shutil.copy(source, upload_path() / image)
            db.add(RecipeImage(recipe_id=recipe.id, url=f"/uploads/recipes/{image}"))

    for username, title, value in RATINGS:
        db.add(
            Rating(user_id=users[username].id, recipe_id=recipes[title].id, value=value)
        )

    for username, title in FAVORITES:
        db.add(Favorite(user_id=users[username].id, recipe_id=recipes[title].id))

    for username, title, text in COMMENTS:
        db.add(
            Comment(user_id=users[username].id, recipe_id=recipes[title].id, text=text)
        )

    db.commit()
