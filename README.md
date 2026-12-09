# BranchFlow Security Lab — Frontend Demo

A minimal, frontend-only record management dashboard built with plain HTML, CSS, and Vanilla JavaScript.

## Features

- **Dashboard**: Sidebar navigation, top bar, welcome banner, live summary cards, and recent activity feed.
- **Records**: Table of sample records displaying title, description, category, and status.
- **Add Record Modal**: Add new records directly in the browser (stored temporarily in memory for the current session).
- **Responsive Layout**: Adapts cleanly across desktop, tablet, and mobile screens.

> Record search is intentionally excluded from this initial version so it can be implemented later on a separate Git feature branch.

## Project Structure

```text
branchflow-security-lab/
├── index.html
├── styles.css
├── app.js
└── README.md
```

## Running Locally

Open `index.html` directly in your browser (or serve the folder with a static server such as VS Code Live Server). No build step, backend, or dependencies are required.

## Backend (FastAPI + SQLite)

A standalone FastAPI backend with SQLite persistence is available in the `backend/` directory.

### Install Dependencies

From the repository root, create and activate a Python virtual environment, then install the backend dependencies:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

- **Windows (PowerShell):**
  ```powershell
  .\.venv\Scripts\Activate.ps1
  ```
- **macOS / Linux:**
  ```bash
  source .venv/bin/activate
  ```

Install packages:

```bash
pip install -r requirements.txt
```

### Run the Backend Locally

From the `backend/` directory (with the virtual environment activated):

```bash
uvicorn app.main:app --reload --port 8000
```

- API base URL: `http://127.0.0.1:8000`
- Interactive Swagger UI docs: `http://127.0.0.1:8000/docs`
- SQLite database file: `backend/branchflow.db` (created automatically on startup; configurable via `BRANCHFLOW_DB_PATH`)

### API Endpoints

- `GET /api/records` — List all records
- `GET /api/records/{id}` — Retrieve a single record by ID
- `POST /api/records` — Create a new record
- `PUT /api/records/{id}` — Update an existing record
- `DELETE /api/records/{id}` — Delete a record

---------------------------------------