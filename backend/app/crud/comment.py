from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.comment import Comment
from app.schemas.comment import CommentCreate


def create_comment(
    db: Session, data: CommentCreate, user_id: int, recipe_id: int
) -> Comment:
    comment = Comment(text=data.text.strip(), user_id=user_id, recipe_id=recipe_id)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment


def get_recipe_comments(db: Session, recipe_id: int) -> list[Comment]:
    statement = (
        select(Comment)
        .options(joinedload(Comment.user))
        .where(Comment.recipe_id == recipe_id)
        .order_by(Comment.created_at.desc(), Comment.id.desc())
    )
    return list(db.scalars(statement).all())


def get_comment(db: Session, comment_id: int) -> Comment | None:
    return db.get(Comment, comment_id)


def delete_comment(db: Session, comment: Comment) -> None:
    db.delete(comment)
    db.commit()
