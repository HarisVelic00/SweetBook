from pydantic import BaseModel, ConfigDict, Field


class RecipeIngredientCreate(BaseModel):
    ingredient_id: int
    quantity: str | None = Field(default=None, max_length=100)


class RecipeIngredientUpdate(BaseModel):
    quantity: str | None = Field(default=None, max_length=100)


class RecipeIngredientResponse(BaseModel):
    id: int
    recipe_id: int
    ingredient_id: int
    ingredient_name: str
    quantity: str | None = None

    model_config = ConfigDict(from_attributes=True)
