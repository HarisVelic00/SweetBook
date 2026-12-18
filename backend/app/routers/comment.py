from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.crud import comment as crud
from app.models.user import User
from app.routers.recipe import get_recipe_or_404
from app.schemas.comment import CommentCreate, CommentResponse

router = APIRouter(prefix="/comments", tags=["Comments"])


@router.post(
    "/recipes/{recipe_id}",
    response_model=CommentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_comment(
    recipe_id: int,
    data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_recipe_or_404(db, recipe_id)
    return crud.create_comment(db, data, current_user.id, recipe_id)


@router.get("/recipes/{recipe_id}", response_model=list[CommentResponse])
def get_comments(recipe_id: int, db: Session = Depends(get_db)):
    get_recipe_or_404(db, recipe_id)
    return crud.get_recipe_comments(db, recipe_id)


@router.delete("/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_comment(
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    comment = crud.get_comment(db, comment_id)

    if comment is None:
        raise HTTPException(status_code=404, detail="Comment not found")

    # The author can delete their comment, and so can an admin.
    if comment.user_id != current_user.id and not current_user.is_admin:
        raise HTTPException(
            status_code=403, detail="You can only delete your own comments"
        )

    crud.delete_comment(db, comment)
