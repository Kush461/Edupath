# EduPath

Comprehensive student readiness, academic telemetry, and career preparation platform built with **Next.js 16**, **Tailwind CSS v4**, **MongoDB**, **Gemini / Groq LLMs**, and a **FastAPI + scikit-learn + pdfplumber** ML service.

## Features

- **Landing Showcase (`/`)**: Interactive track readiness preview, 4-stage verified pipeline, student toolkit bento grid, and role switcher.
- **Student Command Center (`/profile`)**: Faculty-verified CGPA, attendance, and internal marks, live ML early-warning insights, interactive Attendance Recovery & CGPA Target "What-If" simulators, and verified skill showcase management.
- **Study Hub & AI Coach (`/study`)**: Pomodoro / Deep-Work timer with persisted focus logs, academic task & exam planner, and an AI Study Coach (Feynman explainer, interactive flip flashcards, and 3-session revision plans).
- **Resume Studio (`/resume`)**:
  - **Analyze PDF**: 4-pillar ATS scoring (Sections, Skills Depth, Impact & Action Verbs, Contact & Links), 65+ categorized skills, and AI suggestions.
  - **Build Resume**: Split-screen editor with 3 print-ready templates (`Modern Emerald`, `Classic Academic`, `Minimalist Tech`) and AI bullet polishing.
- **Career Paths & Skill Checks (`/career`)**: Weighted matching across 8 career tracks, interactive checklist roadmaps persisted in MongoDB, and timed 5-question skill verification quizzes with post-quiz explanations.
- **AI Mock Interview Studio (`/interview`)**: Configurable role, focus mode, and difficulty, optional browser voice dictation + read-aloud, rubric scoring with coach tips, and saved interview history.
- **Admissions Assistant (`/admission`)**: Multi-program eligibility matrix, quick-ask prompts, grounded AI Q&A, and automatic escalation to the faculty admissions queue.
- **Faculty Advising Console (`/faculty`)**: Cohort KPIs, explainable ML early-warning predictions with CSV export, student record management with audit logs, and admissions FAQ management.

## Running Locally

### 1. Start the Python ML Service (Port 8000)

```powershell
cd e:\Buildathon\edupath\ml-service
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

### 2. Start the Next.js Web App (Port 3000)

In a second terminal:

```powershell
cd e:\Buildathon\edupath
npm run dev
```

### 3. Open and Seed Demo Accounts

1. Open [http://localhost:3000](http://localhost:3000)
2. Go to `/login` and click **Initialize / Reset Demo Accounts** (or visit `http://localhost:3000/api/seed`)
3. Use the quick-fill buttons on `/login`:
   - **Student**: `student@demo.com` / `student123`
   - **Faculty**: `faculty@demo.com` / `faculty123`
