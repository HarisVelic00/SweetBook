from pydantic import BaseModel, ConfigDict, Field


class ShoppingItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    quantity: str | None = Field(default=None, max_length=100)
    recipe_id: int | None = None


class ShoppingItemsAdd(BaseModel):
    items: list[ShoppingItemCreate] = Field(min_length=1, max_length=100)


class ShoppingItemUpdate(BaseModel):
    checked: bool


class ShoppingItemResponse(BaseModel):
    id: int
    name: str
    quantity: str | None
    checked: bool
    recipe_id: int | None
    recipe_title: str | None

    model_config = ConfigDict(from_attributes=True)
