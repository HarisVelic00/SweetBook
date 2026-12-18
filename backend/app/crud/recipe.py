from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.category import Category
from app.models.favorite import Favorite
from app.models.rating import Rating
from app.models.recipe import Recipe
from app.schemas.recipe import RecipeCreate, RecipeUpdate

SORT_OPTIONS = ("newest", "oldest", "rating", "popular", "title")


def _with_relations():
    return (
        selectinload(Recipe.ingredients),
        selectinload(Recipe.images),
        selectinload(Recipe.ratings),
        selectinload(Recipe.favorites),
        selectinload(Recipe.category),
    )


def get_recipes(
    db: Session,
    q: str | None = None,
    category_id: int | None = None,
    sort: str = "newest",
    limit: int = 100,
    offset: int = 0,
) -> list[Recipe]:
    statement = select(Recipe).options(*_with_relations())

    if q:
        like = f"%{q.strip()}%"
        statement = statement.where(
            Recipe.title.ilike(like)
            | Recipe.description.ilike(like)
            | Recipe.category.has(Category.name.ilike(like))
        )

    if category_id:
        statement = statement.where(Recipe.category_id == category_id)

    if sort == "title":
        statement = statement.order_by(func.lower(Recipe.title))
    elif sort == "oldest":
        statement = statement.order_by(Recipe.created_at.asc(), Recipe.id.asc())
    elif sort == "rating":
        avg = (
            select(func.coalesce(func.avg(Rating.value), 0))
            .where(Rating.recipe_id == Recipe.id)
            .scalar_subquery()
        )
        statement = statement.order_by(avg.desc(), Recipe.id.desc())
    elif sort == "popular":
        saves = (
            select(func.count(Favorite.id))
            .where(Favorite.recipe_id == Recipe.id)
            .scalar_subquery()
        )
        statement = statement.order_by(saves.desc(), Recipe.id.desc())
    else:
        statement = statement.order_by(Recipe.created_at.desc(), Recipe.id.desc())

    return list(db.scalars(statement.limit(limit).offset(offset)).all())


def get_recipe(db: Session, recipe_id: int) -> Recipe | None:
    return db.scalar(
        select(Recipe).options(*_with_relations()).where(Recipe.id == recipe_id)
    )


def create_recipe(db: Session, data: RecipeCreate, user_id: int) -> Recipe:
    recipe = Recipe(**data.model_dump(), user_id=user_id)
    db.add(recipe)
    db.commit()
    return get_recipe(db, recipe.id)


def update_recipe(db: Session, recipe: Recipe, data: RecipeUpdate) -> Recipe:
    for key, value in data.model_dump(exclude_unset=True).items():
        # These columns cannot be empty, so a null from the client is ignored.
        if value is None and key in (
            "title",
            "instructions",
            "category_id",
            "servings",
        ):
            continue
        setattr(recipe, key, value)
    db.commit()
    return get_recipe(db, recipe.id)


def delete_recipe(db: Session, recipe: Recipe) -> None:
    db.delete(recipe)
    db.commit()


def category_exists(db: Session, category_id: int) -> bool:
    return db.get(Category, category_id) is not None
