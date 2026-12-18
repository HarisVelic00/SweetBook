from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_admin
from app.crud import category as crud
from app.schemas.category import CategoryCreate, CategoryResponse, CategoryUpdate

router = APIRouter(prefix="/categories", tags=["Categories"])


def _get_or_404(db: Session, category_id: int):
    category = crud.get_category_by_id(db, category_id)
    if category is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.get("/", response_model=list[CategoryResponse])
def get_categories(db: Session = Depends(get_db)):
    return crud.get_categories(db)


@router.get("/{category_id}", response_model=CategoryResponse)
def get_category(category_id: int, db: Session = Depends(get_db)):
    return _get_or_404(db, category_id)


@router.post(
    "/",
    response_model=CategoryResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_category(data: CategoryCreate, db: Session = Depends(get_db)):
    if crud.get_category_by_name(db, data.name):
        raise HTTPException(status_code=400, detail="Category already exists")
    return crud.create_category(db, data.name)


@router.put(
    "/{category_id}",
    response_model=CategoryResponse,
    dependencies=[Depends(require_admin)],
)
def update_category(
    category_id: int, data: CategoryUpdate, db: Session = Depends(get_db)
):
    category = _get_or_404(db, category_id)
    other = crud.get_category_by_name(db, data.name)
    if other and other.id != category.id:
        raise HTTPException(status_code=400, detail="Category already exists")
    return crud.update_category(db, category, data.name)


@router.delete(
    "/{category_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_category(category_id: int, db: Session = Depends(get_db)):
    category = _get_or_404(db, category_id)
    if category.recipes:
        raise HTTPException(
            status_code=400, detail="Category still has recipes, move them first"
        )
    crud.delete_category(db, category)
