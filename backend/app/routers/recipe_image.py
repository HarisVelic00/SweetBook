from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.uploads import delete_image_file, save_image
from app.crud import recipe_image as crud
from app.models.user import User
from app.routers.recipe import get_own_recipe_or_error, get_recipe_or_404
from app.schemas.recipe_image import RecipeImageCreate, RecipeImageResponse

router = APIRouter(tags=["Recipe Images"])


@router.post(
    "/recipes/{recipe_id}/images",
    response_model=RecipeImageResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_recipe_image(
    recipe_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_own_recipe_or_error(db, recipe_id, current_user)
    url = save_image(file)
    return crud.create_recipe_image(db, recipe_id, RecipeImageCreate(url=url))


@router.get("/recipes/{recipe_id}/images", response_model=list[RecipeImageResponse])
def get_recipe_images(recipe_id: int, db: Session = Depends(get_db)):
    get_recipe_or_404(db, recipe_id)
    return crud.get_recipe_images(db, recipe_id)


@router.delete("/recipe-images/{image_id}", response_model=RecipeImageResponse)
def delete_recipe_image(
    image_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    image = crud.get_image_by_id(db, image_id)

    if image is None:
        raise HTTPException(status_code=404, detail="Image not found")

    if image.recipe.user_id != current_user.id:
        raise HTTPException(
            status_code=403, detail="You are not the owner of this recipe."
        )

    deleted = crud.delete_recipe_image(db, image_id)
    delete_image_file(deleted.url)
    return deleted
