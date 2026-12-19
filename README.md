# SweetBook

A recipe app for cakes and desserts. Browse and search recipes, change the number of servings and watch the ingredient amounts adjust, save favorites, rate and comment, and send a recipe's ingredients to a shopping list.

[![CI](https://github.com/HarisVelic00/SweetBook/actions/workflows/ci.yml/badge.svg)](https://github.com/HarisVelic00/SweetBook/actions/workflows/ci.yml)

> Portfolio project. The demo recipes are made up, and the demo pictures are simple generated placeholders.

<table>
  <tr>
    <td align="center"><img src="images/recipes.png" width="100%" alt="Recipes page"><br><sub>Recipes: search, category filter and sorting</sub></td>
  </tr>
</table>

## Features

- Search recipes by title, description or category, filter by category and sort by newest, rating, most saved or title
- Servings scaler: change the number of servings on a recipe and every amount is recalculated (`200 g`, `1 1/2 cups` and `3-4 tbsp` all work, text like `a pinch` stays as it is)
- Shopping list: add all ingredients of a recipe at the amount you scaled to, tick items off, remove them
- Create, edit and delete your own recipes, with ingredients and a photo
- Ratings (1 to 5 stars), favorites and comments
- Registration and login with JWT tokens, passwords hashed with Argon2
- Admins manage categories and shared ingredients, and can remove any comment
- Works on phones: the menu is a drawer that slides in from the side

<table>
  <tr>
    <td width="50%" align="center"><img src="images/servings.png" width="100%" alt="Servings scaler"><br><sub>Servings scaler</sub></td>
    <td width="50%" align="center"><img src="images/shopping-list.png" width="100%" alt="Shopping list"><br><sub>Shopping list</sub></td>
  </tr>
</table>

<table align="center">
  <tr>
    <td align="center"><img src="images/mobile.png" width="260" alt="Mobile menu"><br><sub>On a phone the menu is a drawer</sub></td>
  </tr>
</table>

## Who can do what

The web app asks for a login on every page except login and register. The table below describes the **API**: recipes, comments, categories and ingredients can be read without a token, everything else needs one.

| Action                                                            | No login | Logged in | Admin |
| ----------------------------------------------------------------- | :------: | :-------: | :---: |
| Read recipes, comments, categories, ingredients                   |    x     |     x     |   x   |
| Create recipes, rate, favorite, comment, use the shopping list    |          |     x     |   x   |
| Edit or delete a recipe, its photo and ingredients                |          |   owner   | owner |
| Add an ingredient name while writing a recipe                     |          |     x     |   x   |
| Delete your own comment                                           |          |     x     |   x   |
| Create, rename or delete categories, rename or delete ingredients |          |           |   x   |
| Delete someone else's comment                                     |          |           |   x   |

New accounts are always normal users. An admin is created from the command line (see below) or comes with the demo data.

## Tech stack

| Part     | Technologies                                                          |
| -------- | --------------------------------------------------------------------- |
| Backend  | Python, FastAPI, SQLAlchemy, Alembic, Pydantic, PostgreSQL            |
| Frontend | React, Vite, Tailwind CSS, shadcn/ui, React Router, React Hook Form, Zod |
| Tooling  | uv, Docker Compose, pytest, Vitest, ESLint, Ruff, GitHub Actions      |

## Getting started

You need Python 3.13 or newer, [uv](https://docs.astral.sh/uv/), Node.js 22 or newer and Docker Desktop.

### 1. Start the database

```bash
docker compose up -d
```

This starts PostgreSQL 17 on port 5432. The credentials in `compose.yaml` are for local development only.

### 2. Backend

```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
```

Open `.env` and set `SECRET_KEY` to a long random value:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Then install, create the tables and start the API:

```bash
uv sync
uv run python -m alembic upgrade head
uv run python -m uvicorn app.main:app --reload
```

The API runs on http://localhost:8000 and its documentation on http://localhost:8000/docs.

### 3. Frontend

```bash
cd frontend
cp .env.example .env        # Windows: copy .env.example .env
npm install
npm run dev
```

Open http://localhost:5173.

### 4. Demo data

With `SEED_DEMO_DATA=true` in `backend/.env` (it is in `.env.example`), the first start fills an **empty** database with 8 recipes with pictures, ratings, favorites and comments. If the database already has users, nothing is added. You can also run it by hand with `uv run python -m scripts.seed_demo`.

| Email               | Role  | Password       |
| ------------------- | ----- | -------------- |
| `admin@example.com` | Admin | `Password123!` |
| `maria@example.com` | User  | `Password123!` |
| `tom@example.com`   | User  | `Password123!` |

Do not enable this on a real server, because these accounts have a public password. The setting is off unless you turn it on.

To start again with only the demo data, remove the database volume and repeat steps 1 and 2:

```bash
docker compose down -v
```

### 5. Create your own admin (optional)

```bash
cd backend
uv run python -m scripts.create_admin myadmin me@example.com
```

## How the servings scaler works

Ingredient amounts are stored as text (`"1 1/2 cups"`), because that is how people write recipes. `frontend/src/lib/scale.js` reads the number at the start of the text, multiplies it and writes it back, using simple fractions where they fit (`0.33` becomes `1/3`) and whole numbers for large amounts. The unit and any other words are kept. The logic has its own tests in `scale.test.js`.

Scaling only happens in the browser. The server stores the original recipe, and the shopping list stores the scaled text that was added.

## Tests

The backend tests use a real PostgreSQL database and create the tables with the Alembic migrations, so the migrations are tested too. Create a separate test database once, then run the tests:

```bash
docker exec -it sweetbook-db psql -U admin -c 'CREATE DATABASE "SweetBook_test"'
cd backend
uv run python -m pytest
```

They cover registration and login, the permission rules (who can edit or delete what), recipe search, filters and sorting, ratings, favorites, comments, image uploads (including bad files), the shopping list and the demo data. The frontend is checked with `npm test` (the scaler), `npm run lint` and `npm run build`. GitHub Actions runs all of it on every push, with the backend on Python 3.13, 3.14 and 3.15.

## Security notes

- Passwords are hashed with Argon2, and login gives the same error for a wrong password and an unknown email.
- Every endpoint that changes data needs a valid token, and the server checks ownership or the admin flag. The frontend hides buttons too, but only for convenience.
- Uploaded images are checked by their first bytes (JPG, PNG or WebP only), limited to 5 MB and saved under a random name, so the name sent by the browser is never used.
- The token is kept in `localStorage`. That is simple, but a cross-site scripting bug would expose it. For a real product an `HttpOnly` cookie is the safer choice (this is how my other project, ExpoWebApp, does it).
- Before deploying: set a real `SECRET_KEY`, add your domain to `CORS_ORIGINS`, use HTTPS and real database credentials, and keep `SEED_DEMO_DATA` off.

## Project structure

```
├── backend/
│   ├── app/
│   │   ├── core/        # settings, security (hashing, tokens, admin check), uploads
│   │   ├── crud/        # database operations
│   │   ├── db/          # demo data (seed.py)
│   │   ├── models/      # SQLAlchemy models
│   │   ├── routers/     # API endpoints
│   │   └── schemas/     # request and response models
│   ├── alembic/         # migrations
│   ├── scripts/         # create_admin.py, seed_demo.py
│   ├── seed_images/     # generated placeholder pictures for the demo recipes
│   └── tests/
├── frontend/
│   └── src/             # pages, components, api helper, lib/scale.js
├── .github/workflows/   # CI
└── compose.yaml         # PostgreSQL
```

## Known limits

- Scaling a whole-number ingredient can give odd amounts (`3 eggs` for 10 servings becomes `3 3/4`). Round it yourself.
- Images are stored on the local disk. A real deployment would use object storage.
- There is no email verification or password reset.

## License

MIT, see [LICENSE](LICENSE).
