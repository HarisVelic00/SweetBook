from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.uploads import delete_image_file
from app.crud import recipe as crud
from app.models.user import User
from app.schemas.recipe import RecipeCreate, RecipeResponse, RecipeUpdate

router = APIRouter(prefix="/recipes", tags=["Recipes"])


def get_recipe_or_404(db: Session, recipe_id: int):
    recipe = crud.get_recipe(db, recipe_id)
    if recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")
    return recipe


def get_own_recipe_or_error(db: Session, recipe_id: int, user: User):
    """404 if the recipe does not exist, 403 if it belongs to someone else."""
    recipe = get_recipe_or_404(db, recipe_id)
    if recipe.user_id != user.id:
        raise HTTPException(
            status_code=403, detail="You are not the owner of this recipe."
        )
    return recipe


@router.get("/", response_model=list[RecipeResponse])
def get_recipes(
    q: str | None = Query(default=None, max_length=100),
    category_id: int | None = None,
    sort: Literal["newest", "oldest", "rating", "popular", "title"] = "newest",
    limit: int = Query(default=100, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    return crud.get_recipes(db, q, category_id, sort, limit, offset)


@router.get("/{recipe_id}", response_model=RecipeResponse)
def get_recipe(recipe_id: int, db: Session = Depends(get_db)):
    return get_recipe_or_404(db, recipe_id)


@router.post("/", response_model=RecipeResponse, status_code=status.HTTP_201_CREATED)
def create_recipe(
    data: RecipeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not crud.category_exists(db, data.category_id):
        raise HTTPException(status_code=400, detail="Category does not exist")
    return crud.create_recipe(db, data, current_user.id)


@router.put("/{recipe_id}", response_model=RecipeResponse)
def update_recipe(
    recipe_id: int,
    data: RecipeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    recipe = get_own_recipe_or_error(db, recipe_id, current_user)
    if data.category_id is not None and not crud.category_exists(db, data.category_id):
        raise HTTPException(status_code=400, detail="Category does not exist")
    return crud.update_recipe(db, recipe, data)


@router.delete("/{recipe_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_recipe(
    recipe_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    recipe = get_own_recipe_or_error(db, recipe_id, current_user)
    image_urls = [image.url for image in recipe.images]
    crud.delete_recipe(db, recipe)
    for url in image_urls:
        delete_image_file(url)
