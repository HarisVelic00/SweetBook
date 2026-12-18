from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.crud import recipe as recipe_crud
from app.crud import shopping_item as crud
from app.models.user import User
from app.schemas.shopping_item import (
    ShoppingItemResponse,
    ShoppingItemsAdd,
    ShoppingItemUpdate,
)

router = APIRouter(prefix="/shopping-list", tags=["Shopping list"])


@router.get("/", response_model=list[ShoppingItemResponse])
def get_shopping_list(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    return crud.get_items(db, current_user.id)


@router.post(
    "/", response_model=list[ShoppingItemResponse], status_code=status.HTTP_201_CREATED
)
def add_to_shopping_list(
    data: ShoppingItemsAdd,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add items to the list. The response is the whole updated list."""
    for item in data.items:
        if (
            item.recipe_id is not None
            and recipe_crud.get_recipe(db, item.recipe_id) is None
        ):
            raise HTTPException(status_code=404, detail="Recipe not found")
    return crud.add_items(db, current_user.id, data.items)


@router.patch("/{item_id}", response_model=ShoppingItemResponse)
def update_item(
    item_id: int,
    data: ShoppingItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = crud.get_item(db, item_id)
    # Someone else's item looks the same as one that does not exist.
    if item is None or item.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Item not found")
    return crud.set_checked(db, item, data.checked)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = crud.get_item(db, item_id)
    if item is None or item.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Item not found")
    crud.delete_item(db, item)


@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
def clear_list(
    checked_only: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Remove the ticked items, or everything with ?checked_only=false."""
    crud.clear_items(db, current_user.id, checked_only)
