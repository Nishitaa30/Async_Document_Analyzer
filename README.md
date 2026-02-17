# Async Document Analyzer

A full-stack web application that allows users to upload documents (.txt, .pdf, .docx), trigger asynchronous text analysis, and view results through an interactive dashboard.

## Tech Stack

**Backend:**
- FastAPI (Python)
- PostgreSQL with SQLAlchemy (async)
- Alembic for migrations
- JWT Authentication (OAuth2)
- Background processing with FastAPI BackgroundTasks

**Frontend:**
- Next.js 14 (App Router)
- TypeScript
- React Context for auth state

## Features

- User registration and login with JWT authentication
- Document upload (supports .txt, .pdf, .docx)
- Asynchronous document processing
- Text extraction and analysis:
  - Word count
  - Character count
  - Top 10 most frequent words
  - Full extracted text preview
- Interactive dashboard with status tracking
- Document detail view with bar charts and stat cards

## Project Structure

```
Task-Async/
├── backend/
│   ├── app/
│   │   ├── api/          # Routes and dependencies
│   │   ├── models/       # SQLAlchemy ORM models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── services/     # Auth service
│   │   ├── utils/        # File utils, text extractors
│   │   ├── worker/       # Background task processing
│   │   ├── config.py     # App configuration
│   │   ├── database.py   # Database setup
│   │   └── main.py       # FastAPI app entry point
│   ├── alembic/          # Database migrations
│   ├── uploads/          # Uploaded documents
│   ├── requirements.txt
│   └── .env
└── frontend/
    ├── src/
    │   ├── app/          # Next.js pages (login, register, dashboard)
    │   ├── components/   # Sidebar, DashboardLayout
    │   ├── lib/          # API client, auth context
    │   └── types/        # TypeScript types
    └── package.json
```

## Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Update `.env` with your database credentials, then:

```bash
alembic upgrade head
uvicorn app.main:app --reload
```

Backend runs at `http://localhost:8000`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Health check |
| POST | `/api/v1/auth/register` | Register user |
| POST | `/api/v1/auth/login` | Login (OAuth2 form) |
| POST | `/api/v1/auth/logout` | Logout |
| GET | `/api/v1/documents` | List documents |
| POST | `/api/v1/documents` | Upload document |
| GET | `/api/v1/documents/{id}` | Get document details |
| POST | `/api/v1/documents/{id}/process` | Trigger processing |
