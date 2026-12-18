from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.recipe_image import RecipeImageResponse
from app.schemas.recipe_ingredient import RecipeIngredientResponse


class RecipeCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    instructions: str = Field(min_length=1)
    category_id: int
    servings: int = Field(default=4, ge=1, le=100)


class RecipeUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    instructions: str | None = Field(default=None, min_length=1)
    category_id: int | None = None
    servings: int | None = Field(default=None, ge=1, le=100)


class RecipeResponse(BaseModel):
    id: int
    title: str
    description: str | None
    instructions: str
    servings: int
    category_id: int
    category_name: str
    ingredients: list[RecipeIngredientResponse]
    images: list[RecipeImageResponse]
    average_rating: float
    rating_count: int
    favorite_count: int
    created_at: datetime
    updated_at: datetime
    user_id: int

    model_config = ConfigDict(from_attributes=True)
