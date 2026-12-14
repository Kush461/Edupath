export type RoleTrack = {
  name: string;
  category: string;
  description: string;
  skills: string[];
  bonusSkills: string[];
  projectIdea: string;
  interviewFocus: string;
};

export type ResumeBreakdown = {
  sections: number;
  skills: number;
  impact: number;
  completeness: number;
};

export type ResumeSignals = {
  hasEmail: boolean;
  hasPhone: boolean;
  hasGithub: boolean;
  hasLinkedin: boolean;
  wordCount: number;
  pageCount: number;
  actionVerbsCount: number;
  actionVerbs?: string[];
  metricsCount: number;
};

export type ResumeAnalysis = {
  score: number;
  skills: string[];
  skillsByCategory?: Record<string, string[]>;
  missing: string[];
  breakdown?: ResumeBreakdown;
  signals?: ResumeSignals;
  suggestions: string;
  text?: string;
  analyzedAt?: string;
};

export type LearningStep = {
  skill: string;
  tasks: string[];
  completedTasks?: number[];
};

export type LearningPath = {
  role: string;
  why: string;
  steps: LearningStep[];
  updatedAt?: string;
};

export type BuilderDraft = {
  phone?: string;
  linkedin?: string;
  github?: string;
  education?: string;
  projects?: string;
  experience?: string;
  template?: "modern" | "classic" | "minimal";
};

export type StudyTask = {
  id: string;
  title: string;
  subject: string;
  type: "Assignment" | "Exam" | "Project" | "Skill Prep";
  priority: "High" | "Medium" | "Low";
  dueDate: string;
  done: boolean;
  createdAt: string;
};

export type UserProfile = {
  _id?: string;
  email: string;
  name: string;
  role: "student" | "faculty";
  institute?: string;
  enrolled?: boolean;
  course?: string;
  skills?: string;
  goal?: string;
  github?: string;
  linkedin?: string;
  attendance?: number;
  cgpa?: number;
  marks?: number;
  verifiedSkills?: string[];
  showcaseSkills?: string[];
  resume?: ResumeAnalysis;
  builder?: BuilderDraft;
  path?: LearningPath;
  studyTasks?: StudyTask[];
  focusMinutes?: number;
  focusSessions?: number;
};

export type RiskPrediction = {
  name?: string;
  email?: string;
  risk: number;
  level: "High" | "Medium" | "Low";
  reasons: string[];
  recommendations?: string[];
  drivers?: {
    attendance: number;
    cgpa: number;
    marks: number;
  };
};
