from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.crud import favorite as crud
from app.models.user import User
from app.routers.recipe import get_recipe_or_404
from app.schemas.favorite import (
    FavoriteCreate,
    FavoriteDeleteResponse,
    FavoriteResponse,
)

router = APIRouter(prefix="/favorites", tags=["Favorites"])


@router.post("/", response_model=FavoriteResponse, status_code=201)
def create_favorite(
    favorite: FavoriteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    get_recipe_or_404(db, favorite.recipe_id)

    try:
        db_favorite = crud.create_favorite(
            db=db, favorite=favorite, user_id=current_user.id
        )

        return db_favorite

    except IntegrityError:
        db.rollback()

        raise HTTPException(status_code=400, detail="Recipe already added to favorites")


@router.get("/", response_model=list[FavoriteResponse])
def get_my_favorites(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    return crud.get_user_favorites(db=db, user_id=current_user.id)


@router.get("/recipe/{recipe_id}/count")
def get_favorite_count(recipe_id: int, db: Session = Depends(get_db)):
    get_recipe_or_404(db, recipe_id)
    return crud.get_favorite_count(db, recipe_id)


@router.delete("/{recipe_id}", response_model=FavoriteDeleteResponse)
def delete_favorite(
    recipe_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    db_favorite = crud.delete_favorite(
        db=db, user_id=current_user.id, recipe_id=recipe_id
    )

    if db_favorite is None:
        raise HTTPException(status_code=404, detail="Favorite not found")

    return db_favorite
