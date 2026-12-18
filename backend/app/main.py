from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.uploads import upload_path
from app.routers import (
    auth,
    category,
    comment,
    favorite,
    ingredient,
    profile,
    rating,
    recipe,
    recipe_image,
    recipe_ingredient,
    shopping_list,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.seed_demo_data:
        from app.db.seed import seed_demo_data

        seed_demo_data()
    yield


app = FastAPI(title="SweetBook API", lifespan=lifespan)

upload_path()  # make sure the upload folder exists before it is mounted
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for module in (
    auth,
    profile,
    category,
    ingredient,
    recipe,
    recipe_ingredient,
    recipe_image,
    comment,
    rating,
    favorite,
    shopping_list,
):
    app.include_router(module.router)
