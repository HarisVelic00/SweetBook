"""add servings, admin flag and shopping list

Revision ID: b7c3f1a92d10
Revises: e679b43455fb
Create Date: 2026-12-16 15:00:00

"""

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "b7c3f1a92d10"
down_revision: Union[str, Sequence[str], None] = "e679b43455fb"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "recipes",
        sa.Column("servings", sa.Integer(), server_default="4", nullable=False),
    )
    op.add_column(
        "users",
        sa.Column("is_admin", sa.Boolean(), server_default=sa.false(), nullable=False),
    )
    op.create_table(
        "shopping_items",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("quantity", sa.String(length=100), nullable=True),
        sa.Column("checked", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("recipe_id", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["recipe_id"], ["recipes.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_shopping_items_id"), "shopping_items", ["id"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_shopping_items_id"), table_name="shopping_items")
    op.drop_table("shopping_items")
    op.drop_column("users", "is_admin")
    op.drop_column("recipes", "servings")
