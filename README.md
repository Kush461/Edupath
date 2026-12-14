# EduPath

An education and career platform that takes a student from an admission query to interview practice.
Built solo during a 48-hour hackathon (13-14 December 2026) for **Problem Statement 01: AI-Powered Education & Career Intelligence Platform**.

**Live app:** https://edupath-chi-three.vercel.app
**ML service:** https://edupath-i122.onrender.com/health

> The ML service runs on a free plan and sleeps when idle, so the first resume analysis or prediction can be slow.

![Home page](screenshots/01-home.png)

## The idea
Most student apps trust whatever the student types. EduPath separates the two:

- **Faculty** maintain attendance, CGPA and marks.
- **Students** prove a claimed skill by passing a timed quiz.

## Features
| Requirement | What is built |
|---|---|
| AI Admission Assistant | Eligibility check, institute-wise Q&A, unanswered questions go to faculty, admission proposals |
| Smart Student Management | Faculty console to add and update students, cohort figures, change logging |
| Performance Prediction | Logistic regression risk score with reasons, CSV export |
| Resume Analyzer | PDF parsing, score out of 100, AI suggestions, resume builder |
| Career Recommendation | 8 career tracks, verified skills weigh more than claimed ones |
| Learning Path | Task roadmap per role, linked to skill checks |
| Interview Preparation | 5 timed questions, voice input, scored report |

Also included: a Study Hub (focus timer, task planner, AI study coach) and light/dark themes.

## Tech stack
Next.js 16, React 19, TypeScript, Tailwind CSS 4, MongoDB Atlas, FastAPI, scikit-learn, pdfplumber, Gemini API (Groq as fallback), Vercel and Render.

## Screenshots
| | |
|---|---|
| ![Dashboard](screenshots/03-student-dashboard.png) Student dashboard | ![Resume](screenshots/04-resume-analysis.png) Resume analysis |
| ![Quiz](screenshots/05-skill-check-result.png) Skill check result | ![Careers](screenshots/09-career-paths.png) Career paths |
| ![Interview](screenshots/11-interview-question.png) Mock interview | ![Report](screenshots/12-interview-report.png) Interview report |
| ![Admission](screenshots/13-admission-assistant.png) Admission assistant | ![Risk](screenshots/14-faculty-risk.png) Faculty risk view |

More in the [screenshots folder](screenshots).

## Run locally
Needs Node.js 20.9+, Python 3 and a MongoDB Atlas cluster.

```bash
git clone https://github.com/Kush461/Edupath.git
cd Edupath
npm install
```

Create `.env.local`:

```
GEMINI_API_KEY=
GROQ_API_KEY=
MONGODB_URI=
SESSION_SECRET=
ML_SERVICE_URL=http://localhost:8000
```

Terminal 1:

```bash
cd ml-service
python -m venv .venv
.venv\Scripts\activate        # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

Terminal 2:

```bash
npm run dev
```

Open http://localhost:3000/api/seed once (development only) to create the demo accounts.

## Demo accounts
| Role | Email | Password |
|---|---|---|
| Student | student@demo.com | student123 |
| Faculty | faculty@demo.com | faculty123 |

## Limitations
- The risk model is trained on **synthetic** data.
- Admission cutoffs, fees and dates are **illustrative sample data**, not verified figures. Check official sources.
- Timed quizzes make cheating harder but cannot prevent it.

## Author
Kushagra Manraj Verma, B.Tech CSE, NIT Jamshedpur.
AI coding assistants were used for code generation and debugging.
