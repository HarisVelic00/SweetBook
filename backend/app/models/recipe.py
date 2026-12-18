from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import relationship

from app.core.database import Base


class Recipe(Base):
    __tablename__ = "recipes"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(255), nullable=False)

    description = Column(Text, nullable=True)

    instructions = Column(Text, nullable=False)

    servings = Column(Integer, nullable=False, server_default="4")

    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)

    images = relationship(
        "RecipeImage", back_populates="recipe", cascade="all, delete-orphan"
    )

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )

    owner = relationship("User", back_populates="recipes")

    category = relationship("Category", back_populates="recipes")

    favorites = relationship(
        "Favorite", back_populates="recipe", cascade="all, delete-orphan"
    )

    comments = relationship(
        "Comment", back_populates="recipe", cascade="all, delete-orphan"
    )

    ratings = relationship(
        "Rating", back_populates="recipe", cascade="all, delete-orphan"
    )

    ingredients = relationship(
        "RecipeIngredient", back_populates="recipe", cascade="all, delete-orphan"
    )

    @property
    def category_name(self):
        return self.category.name

    @property
    def average_rating(self):
        if not self.ratings:
            return 0.0
        return round(sum(r.value for r in self.ratings) / len(self.ratings), 1)

    @property
    def rating_count(self):
        return len(self.ratings)

    @property
    def favorite_count(self):
        return len(self.favorites)
