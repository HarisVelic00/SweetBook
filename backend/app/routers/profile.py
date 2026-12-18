from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, hash_password, verify_password
from app.crud import user as crud
from app.models.user import User
from app.schemas.user import UserChangePassword, UserResponse, UserUpdate

router = APIRouter(prefix="/profile", tags=["Profile"])


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/me", response_model=UserResponse)
def update_me(
    data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    same_email = crud.get_user_by_email(db, data.email)
    if same_email and same_email.id != current_user.id:
        raise HTTPException(status_code=400, detail="Email already exists")

    same_name = crud.get_user_by_username(db, data.username)
    if same_name and same_name.id != current_user.id:
        raise HTTPException(status_code=400, detail="Username already taken")

    current_user.username = data.username
    current_user.email = data.email.lower()
    db.commit()
    db.refresh(current_user)

    return current_user


@router.put("/me/password")
def change_password(
    data: UserChangePassword,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not verify_password(data.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect password")

    current_user.password_hash = hash_password(data.new_password)
    db.commit()

    return {"message": "Password updated successfully"}


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_me(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    db.delete(current_user)
    db.commit()
