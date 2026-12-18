from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.crud import ingredient as ingredient_crud
from app.crud import recipe_ingredient as crud
from app.models.user import User
from app.routers.recipe import get_own_recipe_or_error, get_recipe_or_404
from app.schemas.recipe_ingredient import (
    RecipeIngredientCreate,
    RecipeIngredientResponse,
    RecipeIngredientUpdate,
)

router = APIRouter(tags=["Recipe Ingredients"])


@router.post(
    "/recipes/{recipe_id}/ingredients", response_model=RecipeIngredientResponse
)
def add_ingredient_to_recipe(
    recipe_id: int,
    ingredient: RecipeIngredientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_own_recipe_or_error(db, recipe_id, current_user)

    if ingredient_crud.get_ingredient_by_id(db, ingredient.ingredient_id) is None:
        raise HTTPException(status_code=404, detail="Ingredient not found")

    try:
        return crud.add_ingredient_to_recipe(db, recipe_id, ingredient)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=400, detail="Ingredient already exists in this recipe."
        )


@router.get(
    "/recipes/{recipe_id}/ingredients", response_model=list[RecipeIngredientResponse]
)
def get_recipe_ingredients(recipe_id: int, db: Session = Depends(get_db)):
    get_recipe_or_404(db, recipe_id)
    return crud.get_recipe_ingredients(db, recipe_id)


@router.put(
    "/recipe-ingredients/{recipe_ingredient_id}",
    response_model=RecipeIngredientResponse,
)
def update_recipe_ingredient(
    recipe_ingredient_id: int,
    ingredient: RecipeIngredientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_recipe_ingredient = crud.get_recipe_ingredient_by_id(db, recipe_ingredient_id)

    if db_recipe_ingredient is None:
        raise HTTPException(status_code=404, detail="Recipe ingredient not found")

    if db_recipe_ingredient.recipe.user_id != current_user.id:
        raise HTTPException(
            status_code=403, detail="You are not the owner of this recipe."
        )

    return crud.update_recipe_ingredient(db, recipe_ingredient_id, ingredient)


@router.delete(
    "/recipe-ingredients/{recipe_ingredient_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_recipe_ingredient(
    recipe_ingredient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_recipe_ingredient = crud.get_recipe_ingredient_by_id(db, recipe_ingredient_id)

    if db_recipe_ingredient is None:
        raise HTTPException(status_code=404, detail="Recipe ingredient not found")

    if db_recipe_ingredient.recipe.user_id != current_user.id:
        raise HTTPException(
            status_code=403, detail="You are not the owner of this recipe."
        )

    crud.delete_recipe_ingredient(db, recipe_ingredient_id)
