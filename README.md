# InterviewIQ — AI-Powered Personalized Interview Preparation Platform

**Practice. Improve. Get Hired.**

InterviewIQ is a full-stack SaaS interview preparation platform built for students, fresh graduates, and job seekers. Users upload their resume, run AI skill & quality audits, practice text or voice mock interviews tailored to their background and target role, receive 7-dimension rubric evaluations, and follow a personalized improvement roadmap backed by real performance analytics.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, React Router, Lucide React, Recharts
- **Backend**: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy ORM, Alembic
- **Database**: MySQL 8.0 (`pymysql` + `cryptography`)
- **Resume Parsing**: PyMuPDF (`fitz`), `pdfplumber`, `python-docx`
- **Voice**: Browser `SpeechRecognition` + `SpeechSynthesis` with automatic text fallback
- **AI Service Layer**: Configurable provider abstraction (`openai`, `gemini`, or `openai_compatible`) via environment variables

---

## Project Structure

```text
InterviewIQ/
├── frontend/
│   └── src/
│       ├── components/   # Reusable UI, charts, logo, protected route
│       ├── context/      # AuthContext, ThemeContext
│       ├── hooks/        # useVoiceInterview (SpeechRecognition + SpeechSynthesis)
│       ├── layouts/      # Responsive DashboardLayout with collapsible sidebar
│       ├── pages/        # Landing, Auth, Dashboard, Resume, Setup, Room, Results, History, Analytics, Roadmap, Settings
│       ├── services/     # Modular REST API client & domain services
│       └── types/        # TypeScript domain contracts
├── backend/
│   ├── app/
│   │   ├── ai/           # Provider abstraction, sanitizer, 6 AI services
│   │   ├── api/          # REST routers (auth, users, resumes, interviews, analytics, improvement)
│   │   ├── core/         # Config, database, JWT/bcrypt security, dependencies, rate limiter
│   │   ├── models/       # SQLAlchemy relational models
│   │   ├── schemas/      # Pydantic request/response & AI JSON schemas
│   │   └── services/     # PDF/DOCX resume text extraction
│   ├── migrations/       # Alembic migrations
│   ├── tests/            # Pytest suite
│   └── requirements.txt
├── .env.example
└── .gitignore
```

---

## Local Setup

### 1. Environment Variables
Copy `.env.example` to `.env` in the repository root and update values:

```bash
cp .env.example .env
```

Configure:
- `DATABASE_URL` (e.g. `mysql+pymysql://root:your_password@localhost:3306/interviewiq`)
- `JWT_SECRET_KEY` (use a long random secret)
- `AI_PROVIDER` (`openai`, `gemini`, or `openai_compatible`)
- `AI_MODEL` (e.g. `gpt-4o-mini` or `gemini-2.0-flash`)
- `AI_API_KEY` (your provider API key; never commit `.env`)

### 2. Create MySQL Database & Run Migrations
Create the `interviewiq` database in MySQL 8.0:

```sql
CREATE DATABASE IF NOT EXISTS interviewiq CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then run Alembic migrations from `backend/`:

```powershell
cd backend
.\.venv\Scripts\activate
alembic upgrade head
```

### 3. Run the Backend API
```powershell
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
API docs are available at `http://localhost:8000/docs`.

### 4. Run the Frontend App
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Running Tests

### Backend Tests
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend Build Check
```powershell
cd frontend
npm run build
```
