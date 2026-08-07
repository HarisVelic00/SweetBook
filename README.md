# SweetBook

SweetBook is an app for cake and dessert recipes.

## Requirements

Before starting, install:

- Python 3.14+
- Node.js
- npm
- GitHub Desktop (optional)
- PostgreSQL

---

# Download the Project

Download the project from GitHub:

1. Click **Code → Download ZIP** and extract it.

or

2. Open GitHub Desktop and clone the repository.

Open the project folder.

---

# Backend Setup

Open a terminal inside the project folder.

Make sure PostgreSQL is installed and running before starting the backend.

Go to the backend folder:

```cmd
cd backend
```

Create a virtual environment:

```cmd
python -m venv venv
```

Activate the virtual environment:

```cmd
venv\Scripts\activate
```

Install required packages:

```cmd
pip install -r requirements.txt
```

Start the backend server:

```cmd
uvicorn app.main:app --reload
```

The backend server should now be running.

---

# Frontend Setup

Open another terminal.

Go to the frontend application folder:

```cmd
cd frontend/app
```

Install dependencies:

```cmd
npm install
```

Start the frontend:

```cmd
npm run dev
```

The frontend application should now be running.

---

# Project Structure

The project is organized into separate backend and frontend applications:

```
SweetBook/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   └── ...
│   ├── requirements.txt
│   └── venv/
│
└── frontend/
    └── app/
        ├── src/
        ├── package.json
        ├── node_modules/
        └── ...
```

---

# Notes

- The `venv` folder is not included in the repository and must be created after downloading the project.
- The `node_modules` folder is not included in the repository and must be recreated using `npm install`.
- The `.env` file containing private information is not included in the repository. Create your own `.env` file if required.
- The backend entry point is located inside the `app` folder, so the backend must be started using `uvicorn app.main:app --reload`.
- The frontend application is located inside `frontend/app`, so npm commands must be executed from that folder.
