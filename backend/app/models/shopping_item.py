from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, false
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class ShoppingItem(Base):
    __tablename__ = "shopping_items"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    quantity = Column(String(100), nullable=True)

    checked = Column(Boolean, nullable=False, server_default=false())

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )

    # Which recipe the item came from (kept even if the recipe is deleted).
    recipe_id = Column(
        Integer, ForeignKey("recipes.id", ondelete="SET NULL"), nullable=True
    )

    user = relationship("User", back_populates="shopping_items")

    recipe = relationship("Recipe")

    @property
    def recipe_title(self):
        return self.recipe.title if self.recipe else None
