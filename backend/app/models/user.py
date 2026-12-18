from sqlalchemy import Boolean, Column, DateTime, Integer, String, false
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    username = Column(String(50), unique=True, nullable=False)

    email = Column(String(255), unique=True, nullable=False)

    password_hash = Column(String(255), nullable=False)

    is_admin = Column(Boolean, nullable=False, server_default=false())

    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    recipes = relationship(
        "Recipe", back_populates="owner", cascade="all, delete-orphan"
    )

    favorites = relationship(
        "Favorite", back_populates="user", cascade="all, delete-orphan"
    )

    comments = relationship(
        "Comment", back_populates="user", cascade="all, delete-orphan"
    )

    ratings = relationship(
        "Rating", back_populates="user", cascade="all, delete-orphan"
    )

    shopping_items = relationship(
        "ShoppingItem", back_populates="user", cascade="all, delete-orphan"
    )
