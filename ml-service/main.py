import io
import re
import numpy as np
import pdfplumber
from fastapi import FastAPI, HTTPException, UploadFile
from pydantic import BaseModel
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

app = FastAPI(title="EduPath ML Service", version="2.0.0")

SKILL_TAXONOMY: dict[str, list[str]] = {
    "Languages": [
        "Python", "Java", "C++", "C", "C#", "Go", "Rust",
        "JavaScript", "TypeScript", "SQL", "R", "Kotlin", "Swift",
    ],
    "Frontend": [
        "React", "Next.js", "Vue", "Angular", "Tailwind CSS",
        "HTML", "CSS", "Redux", "Framer Motion", "Accessibility",
    ],
    "Backend & Databases": [
        "Node.js", "Express", "FastAPI", "Django", "Flask", "Spring Boot",
        "REST API", "GraphQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Prisma",
    ],
    "Cloud & DevOps": [
        "Git", "GitHub", "Docker", "Kubernetes", "AWS", "GCP", "Azure",
        "Linux", "CI/CD", "Terraform", "Nginx",
    ],
    "Data & AI": [
        "Machine Learning", "Deep Learning", "Data Analysis", "Pandas", "NumPy",
        "Scikit-Learn", "PyTorch", "TensorFlow", "NLP", "LLM", "RAG",
        "Power BI", "Tableau", "Excel", "Statistics",
    ],
    "Design & Product": [
        "Figma", "UI/UX", "Wireframing", "Prototyping", "Design Systems", "User Research",
    ],
    "CS Fundamentals": [
        "Data Structures", "Algorithms", "OOP", "DBMS", "Operating Systems",
        "Computer Networks", "System Design", "Testing",
    ],
}

ALL_SKILLS = [skill for group in SKILL_TAXONOMY.values() for skill in group]

SECTION_SYNONYMS: dict[str, list[str]] = {
    "education": ["education", "academic", "academics", "qualification", "university", "b.tech", "bachelor"],
    "projects": ["projects", "project", "academic projects", "personal projects"],
    "experience": ["experience", "internship", "internships", "work history", "employment"],
    "skills": ["skills", "technical skills", "technologies", "tech stack", "core competencies"],
}

ACTION_VERBS = [
    "architected", "automated", "built", "created", "decreased", "deployed",
    "designed", "developed", "engineered", "enhanced", "executed", "implemented",
    "improved", "increased", "integrated", "launched", "led", "migrated",
    "optimized", "reduced", "refactored", "researched", "scaled", "shipped",
    "streamlined", "tested", "trained",
]

EMAIL_RE = r"[\w.+-]+@[\w-]+\.[\w.]+"
PHONE_RE = r"(?:\+?\d{1,3}[\s-]?)?\b(?:\d{10}|[6-9]\d{4}[\s-]?\d{5}|\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})\b"
METRIC_RE = r"\b\d+(?:\.\d+)?(?:\s*%|\+|x|k|m|ms|s|hrs?)\b|\$\s*\d+(?:,\d{3})*"


def has_term(term: str, text_lower: str) -> bool:
    escaped = re.escape(term.lower())
    return re.search(rf"(?<![\w+]){escaped}(?![\w+#])", text_lower) is not None


@app.get("/health")
def health():
    return {
        "status": "ok",
        "version": "2.0.0",
        "skillsTracked": len(ALL_SKILLS),
    }


@app.post("/analyze-resume")
async def analyze_resume(file: UploadFile):
    data = await file.read()
    if len(data) > 3_000_000:
        raise HTTPException(400, "File is over 3 MB")
    try:
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            page_count = len(pdf.pages)
            text = "\n".join(page.extract_text() or "" for page in pdf.pages[:5])
    except Exception:
        raise HTTPException(400, "Not a readable PDF")

    if not text.strip():
        raise HTTPException(400, "No selectable text found. Scanned image PDFs are not supported.")

    low = text.lower()
    words = re.findall(r"\b\w+\b", text)
    word_count = len(words)

    skills_by_category: dict[str, list[str]] = {}
    matched_skills: list[str] = []
    for cat, terms in SKILL_TAXONOMY.items():
        found = [t for t in terms if has_term(t, low)]
        if found:
            skills_by_category[cat] = found
            matched_skills.extend(found)

    missing_sections = [
        sec for sec, aliases in SECTION_SYNONYMS.items()
        if not any(re.search(rf"\b{re.escape(alias)}\b", low) for alias in aliases)
    ]

    has_email = bool(re.search(EMAIL_RE, text))
    has_phone = bool(re.search(PHONE_RE, text))
    has_github = "github.com" in low or "github" in low
    has_linkedin = "linkedin.com" in low or "linkedin" in low

    action_verbs_found = [v for v in ACTION_VERBS if re.search(rf"\b{v}\b", low)]
    metrics_found = re.findall(METRIC_RE, low)

    # 4-pillar scoring (total 100)
    section_score = round(((len(SECTION_SYNONYMS) - len(missing_sections)) / len(SECTION_SYNONYMS)) * 30)
    skill_score = min(25, round((min(len(matched_skills), 10) / 10) * 25))
    verb_pts = min(10, len(action_verbs_found) * 2)
    metric_pts = min(10, len(metrics_found) * 2)
    length_pts = 5 if 220 <= word_count <= 900 else 3 if 120 <= word_count < 220 or 900 < word_count <= 1300 else 1
    impact_score = min(25, verb_pts + metric_pts + length_pts)

    completeness_score = (
        (6 if has_email else 0)
        + (5 if has_phone else 0)
        + (5 if has_github else 0)
        + (4 if has_linkedin else 0)
    )

    total_score = min(100, section_score + skill_score + impact_score + completeness_score)

    safe_text = re.sub(PHONE_RE, "[phone]", re.sub(EMAIL_RE, "[email]", text))

    return {
        "skills": matched_skills,
        "skillsByCategory": skills_by_category,
        "missing": missing_sections,
        "score": total_score,
        "breakdown": {
            "sections": section_score,
            "skills": skill_score,
            "impact": impact_score,
            "completeness": completeness_score,
        },
        "signals": {
            "hasEmail": has_email,
            "hasPhone": has_phone,
            "hasGithub": has_github,
            "hasLinkedin": has_linkedin,
            "wordCount": word_count,
            "pageCount": page_count,
            "actionVerbsCount": len(action_verbs_found),
            "actionVerbs": action_verbs_found[:8],
            "metricsCount": len(metrics_found),
        },
        "text": safe_text[:6000],
    }


# Calibrated academic risk model trained on synthetic academic cohort with interaction terms
def _build_features(arr: np.ndarray) -> np.ndarray:
    att = arr[:, 0]
    cgpa = arr[:, 1]
    marks = arr[:, 2]
    att_deficit = np.maximum(0.0, 75.0 - att)
    cgpa_deficit = np.maximum(0.0, 6.5 - cgpa)
    marks_deficit = np.maximum(0.0, 55.0 - marks)
    compounded = (att_deficit * marks_deficit) / 100.0
    return np.column_stack([att, cgpa, marks, att_deficit, cgpa_deficit, marks_deficit, compounded])


_rng = np.random.default_rng(42)
_raw_X = np.column_stack([
    _rng.uniform(35, 100, 3500),
    _rng.uniform(3.5, 10, 3500),
    _rng.uniform(20, 100, 3500),
])
_weakness = (
    0.06 * (75 - _raw_X[:, 0])
    + 0.14 * np.maximum(0.0, 75.0 - _raw_X[:, 0])
    + 1.0 * (6.5 - _raw_X[:, 1])
    + 0.06 * (55 - _raw_X[:, 2])
    + 0.015 * np.maximum(0, 75 - _raw_X[:, 0]) * np.maximum(0, 60 - _raw_X[:, 2]) / 10.0
)
_y = (_weakness + _rng.normal(0, 0.75, 3500) > 0).astype(int)
_risk_model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=500)).fit(_build_features(_raw_X), _y)


class Record(BaseModel):
    attendance: float
    cgpa: float
    marks: float


@app.post("/predict")
def predict(records: list[Record]):
    if not records:
        return []
    raw = np.array([[r.attendance, r.cgpa, r.marks] for r in records], dtype=float)
    probs = _risk_model.predict_proba(_build_features(raw))[:, 1]

    results = []
    for r, p in zip(records, probs):
        reasons: list[str] = []
        recommendations: list[str] = []

        if r.attendance < 75:
            gap = round(75 - r.attendance, 1)
            reasons.append(f"Attendance is {r.attendance:.0f}% ({gap}% below 75% requirement)")
            recommendations.append("Prioritize consecutive class attendance to clear the 75% exam eligibility bar.")
        elif r.attendance < 80:
            recommendations.append("Attendance is close to 75%; maintain buffer to avoid exam detention risk.")

        if r.cgpa < 6.5:
            gap = round(6.5 - r.cgpa, 2)
            reasons.append(f"CGPA is {r.cgpa:.2f} ({gap} below 6.5 safe zone)")
            recommendations.append("Target high-credit core subjects and office hours to lift semester GPA.")
        elif r.cgpa < 7.0:
            recommendations.append("CGPA is steady but lifting above 7.5 unlocks more placement shortlists.")

        if r.marks < 55:
            gap = round(55 - r.marks, 1)
            reasons.append(f"Internal marks at {r.marks:.0f}/100 ({gap} below 55 benchmark)")
            recommendations.append("Focus on upcoming quizzes, lab evaluations, and concept revision in Study Hub.")

        if not recommendations:
            recommendations.append("Strong academic standing—channel focus into verified skill quizzes and mock interviews.")

        # Normalized factor pressure shares
        att_pressure = max(1.0, (85.0 - r.attendance) * 1.4)
        cgpa_pressure = max(1.0, (8.0 - r.cgpa) * 18.0)
        marks_pressure = max(1.0, (75.0 - r.marks) * 1.1)
        total_p = att_pressure + cgpa_pressure + marks_pressure

        results.append({
            "risk": round(float(p) * 100),
            "level": "High" if p >= 0.6 else "Medium" if p >= 0.3 else "Low",
            "reasons": reasons,
            "recommendations": recommendations,
            "drivers": {
                "attendance": round((att_pressure / total_p) * 100),
                "cgpa": round((cgpa_pressure / total_p) * 100),
                "marks": round((marks_pressure / total_p) * 100),
            },
        })
    return results
