from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.shopping_item import ShoppingItem
from app.schemas.shopping_item import ShoppingItemCreate


def get_items(db: Session, user_id: int) -> list[ShoppingItem]:
    statement = (
        select(ShoppingItem)
        .options(joinedload(ShoppingItem.recipe))
        .where(ShoppingItem.user_id == user_id)
        .order_by(ShoppingItem.checked, ShoppingItem.id)
    )
    return list(db.scalars(statement).all())


def get_item(db: Session, item_id: int) -> ShoppingItem | None:
    return db.get(ShoppingItem, item_id)


def add_items(
    db: Session, user_id: int, items: list[ShoppingItemCreate]
) -> list[ShoppingItem]:
    created = [
        ShoppingItem(
            name=item.name.strip(),
            quantity=item.quantity.strip() if item.quantity else None,
            recipe_id=item.recipe_id,
            user_id=user_id,
        )
        for item in items
    ]
    db.add_all(created)
    db.commit()
    return get_items(db, user_id)


def set_checked(db: Session, item: ShoppingItem, checked: bool) -> ShoppingItem:
    item.checked = checked
    db.commit()
    db.refresh(item)
    return item


def delete_item(db: Session, item: ShoppingItem) -> None:
    db.delete(item)
    db.commit()


def clear_items(db: Session, user_id: int, only_checked: bool) -> None:
    for item in get_items(db, user_id):
        if item.checked or not only_checked:
            db.delete(item)
    db.commit()
