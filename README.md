# InterviewIQ 🎯
### AI-Powered Interview Preparation Platform

**Practice smarter. Prepare better. Interview with confidence.**

[🌐 Live Demo](https://interviewiq-l21h.netlify.app/) · [💻 GitHub Repository](https://github.com/RajaRajeshwari2609/InterviewIQ)

---

## 📌 About the Project

InterviewIQ is an AI-powered interview preparation platform designed to help students and job seekers prepare for technical interviews.

Users can upload their resumes, receive AI-powered resume feedback, practice interviews based on their target role, and understand their performance through detailed evaluations.

The platform uses Google's Gemini AI to generate interview questions, evaluate answers, identify improvement areas, and provide personalized learning recommendations.

## ✨ Key Features

### 1. AI Resume Analysis
- Upload your resume for AI-powered analysis.
- Identify technical skills and qualifications.
- Receive a resume score and detailed feedback.
- Discover missing skills and improvement opportunities.

### 2. AI-Powered Mock Interviews
- Practice interviews based on your target job role.
- Choose interview difficulty levels.
- Answer questions through typed or voice-based interaction.
- Receive dynamically generated interview questions.

### 3. Answer Evaluation
- AI-powered answer assessment.
- Technical and communication performance evaluation.
- Identify strengths and weaknesses.
- Receive suggestions for better answers.

### 4. Personalized Improvement Roadmap
- Identify areas that need improvement.
- Get personalized learning recommendations.
- Follow suggested topics to improve interview readiness.

### 5. Performance Analytics
- Track interview performance.
- View previous interview attempts.
- Analyze scores and progress.
- Understand areas that require more practice.

### 6. User Authentication
- User registration and login.
- Protected dashboard.
- Individual interview history and performance data.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Database | MySQL |
| AI Integration | Google Gemini API |
| Authentication | JWT |
| Database Migrations | Alembic |
| Version Control | Git, GitHub |
| Frontend Deployment | Netlify |

## 🏗️ System Architecture

```text
             USER
               |
               v
       React + TypeScript
          (Frontend)
               |
               v
          FastAPI
          (Backend)
               |
       +-------+-------+
       |               |
       v               v
    MySQL         Gemini AI API
   Database       AI Processing
       |               |
       +-------+-------+
               |
               v
       Evaluation & Feedback
               |
               v
        User Dashboard
```

## ⚙️ Getting Started

Follow these instructions to run InterviewIQ locally.

### Prerequisites

- Python
- Node.js and npm
- MySQL Server
- Google Gemini API key
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/RajaRajeshwari2609/InterviewIQ.git
cd InterviewIQ
```

### 2. Backend Setup

```bash
cd backend

python -m venv .venv
```

Activate the virtual environment on Windows:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your environment variables using the root `.env.example` file. Set your MySQL database connection, JWT secret, and Gemini API configuration.

Run database migrations:

```bash
alembic upgrade head
```

Start the backend:

```bash
uvicorn app.main:app --reload --port 8001
```

Backend URL:

```text
http://127.0.0.1:8001
```

API documentation:

```text
http://127.0.0.1:8001/docs
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a frontend `.env` file with:

```env
VITE_API_BASE_URL=http://127.0.0.1:8001/api
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

**Important:** Never upload your actual `.env` files, API keys, database passwords, or JWT secrets to GitHub.

## 📂 Project Structure

```text
InterviewIQ/
│
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── services/
│   ├── migrations/
│   ├── tests/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   └── types/
│   ├── package.json
│   └── vite.config.ts
│
├── .env.example
├── .gitignore
└── README.md
```

## 🚀 Deployment

- **Frontend:** Hosted on Netlify.
- **Backend:** Available for local execution.
- **Database:** MySQL local development setup.

The live demo currently showcases the deployed frontend. Backend-dependent features require the backend and database to be running.

## 🎯 Project Objective

The main objective of InterviewIQ is to make interview preparation more accessible and personalized by combining artificial intelligence with practical interview practice.

Instead of simply practicing questions, users can understand their strengths, identify knowledge gaps, and continuously improve their interview performance.

## 👩‍💻 Developed By

**Rajarajeshwari Nimmanagoti**

B.Tech – Computer Science and Engineering

[GitHub](https://github.com/RajaRajeshwari2609)

---

⭐ If you find this project interesting, consider giving the repository a star!