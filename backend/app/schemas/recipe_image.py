from pydantic import BaseModel, ConfigDict


class RecipeImageCreate(BaseModel):
    url: str


class RecipeImageResponse(BaseModel):
    id: int
    url: str
    recipe_id: int

    model_config = ConfigDict(from_attributes=True)
