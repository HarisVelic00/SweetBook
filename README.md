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
uvicorn main:app --reload
```

The backend server should now be running.

---

# Frontend Setup

Open another terminal.

Go to the frontend folder:

```cmd
cd frontend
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

# Notes

- The `venv` folder is not included in the repository and must be created after downloading the project.
- The `node_modules` folder is not included and must be recreated using `npm install`.
- The `.env` file containing private information is not included in the repository. Create your own `.env` file if required.
