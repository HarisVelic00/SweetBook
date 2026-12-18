"""Saving and removing uploaded recipe images."""

import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile

from app.core.config import settings

# The file type is decided from the first bytes of the file, never from the
# name the client sends.
SIGNATURES = {
    ".jpg": lambda head: head.startswith(b"\xff\xd8\xff"),
    ".png": lambda head: head.startswith(b"\x89PNG\r\n\x1a\n"),
    ".webp": lambda head: head[:4] == b"RIFF" and head[8:12] == b"WEBP",
}


def upload_path() -> Path:
    path = Path(settings.upload_dir) / "recipes"
    path.mkdir(parents=True, exist_ok=True)
    return path


def detect_extension(head: bytes) -> str | None:
    for extension, matches in SIGNATURES.items():
        if matches(head):
            return extension
    return None


def save_image(file: UploadFile) -> str:
    """Store the upload under a random name and return its URL path."""
    max_bytes = settings.max_upload_mb * 1024 * 1024
    data = file.file.read(max_bytes + 1)

    if len(data) > max_bytes:
        raise HTTPException(
            status_code=413, detail=f"Image is larger than {settings.max_upload_mb} MB"
        )

    extension = detect_extension(data[:16])
    if extension is None:
        raise HTTPException(
            status_code=400, detail="Only JPG, PNG and WebP images are allowed"
        )

    name = f"{uuid.uuid4().hex}{extension}"
    (upload_path() / name).write_bytes(data)
    return f"/uploads/recipes/{name}"


def delete_image_file(url: str) -> None:
    """Remove the file behind an image URL. Files outside the upload folder are never touched."""
    folder = upload_path().resolve()
    target = (Path(settings.upload_dir) / url.removeprefix("/uploads/")).resolve()
    if target.parent == folder and target.is_file():
        target.unlink()
