from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.ingredient import Ingredient


def get_ingredients(db: Session) -> list[Ingredient]:
    return list(db.scalars(select(Ingredient).order_by(Ingredient.name)).all())


def get_ingredient_by_id(db: Session, ingredient_id: int) -> Ingredient | None:
    return db.get(Ingredient, ingredient_id)


def get_ingredient_by_name(db: Session, name: str) -> Ingredient | None:
    return db.scalar(
        select(Ingredient).where(func.lower(Ingredient.name) == name.lower())
    )


def get_or_create_ingredient(db: Session, name: str) -> Ingredient:
    """Ingredients are shared, so a name that exists already is reused."""
    existing = get_ingredient_by_name(db, name.strip())
    if existing:
        return existing
    ingredient = Ingredient(name=name.strip())
    db.add(ingredient)
    db.commit()
    db.refresh(ingredient)
    return ingredient


def update_ingredient(db: Session, ingredient: Ingredient, name: str) -> Ingredient:
    ingredient.name = name.strip()
    db.commit()
    db.refresh(ingredient)
    return ingredient


def delete_ingredient(db: Session, ingredient: Ingredient) -> None:
    db.delete(ingredient)
    db.commit()
