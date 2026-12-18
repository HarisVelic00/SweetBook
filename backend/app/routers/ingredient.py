from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.crud import ingredient as crud
from app.schemas.ingredient import (
    IngredientCreate,
    IngredientResponse,
    IngredientUpdate,
)

router = APIRouter(prefix="/ingredients", tags=["Ingredients"])


def _get_or_404(db: Session, ingredient_id: int):
    ingredient = crud.get_ingredient_by_id(db, ingredient_id)
    if ingredient is None:
        raise HTTPException(status_code=404, detail="Ingredient not found")
    return ingredient


@router.get("/", response_model=list[IngredientResponse])
def get_ingredients(db: Session = Depends(get_db)):
    return crud.get_ingredients(db)


@router.get("/{ingredient_id}", response_model=IngredientResponse)
def get_ingredient(ingredient_id: int, db: Session = Depends(get_db)):
    return _get_or_404(db, ingredient_id)


# Any logged-in user can add an ingredient while writing a recipe. If the name
# exists already, the existing one is returned.
@router.post(
    "/",
    response_model=IngredientResponse,
    dependencies=[Depends(get_current_user)],
)
def create_ingredient(data: IngredientCreate, db: Session = Depends(get_db)):
    return crud.get_or_create_ingredient(db, data.name)


# Ingredients are shared between recipes, so only admins rename or delete them.
@router.put(
    "/{ingredient_id}",
    response_model=IngredientResponse,
    dependencies=[Depends(require_admin)],
)
def update_ingredient(
    ingredient_id: int, data: IngredientUpdate, db: Session = Depends(get_db)
):
    ingredient = _get_or_404(db, ingredient_id)
    other = crud.get_ingredient_by_name(db, data.name)
    if other and other.id != ingredient.id:
        raise HTTPException(status_code=400, detail="Ingredient already exists")
    return crud.update_ingredient(db, ingredient, data.name)


@router.delete(
    "/{ingredient_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_ingredient(ingredient_id: int, db: Session = Depends(get_db)):
    crud.delete_ingredient(db, _get_or_404(db, ingredient_id))
