# Importing every model here registers all tables with SQLAlchemy.
# ruff: noqa: F401
from app.models.category import Category
from app.models.comment import Comment
from app.models.favorite import Favorite
from app.models.ingredient import Ingredient
from app.models.rating import Rating
from app.models.recipe import Recipe
from app.models.recipe_image import RecipeImage
from app.models.recipe_ingredient import RecipeIngredient
from app.models.shopping_item import ShoppingItem
from app.models.user import User
