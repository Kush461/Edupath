export const INDIA_NITS = [
  "NIT Jamshedpur",
  "NIT Trichy (Tiruchirappalli)",
  "NIT Surathkal (Karnataka)",
  "NIT Warangal",
  "NIT Rourkela",
  "MNNIT Allahabad (Prayagraj)",
  "MNIT Jaipur",
  "VNIT Nagpur",
  "MANIT Bhopal",
  "SVNIT Surat",
  "NIT Calicut",
  "NIT Kurukshetra",
  "NIT Durgapur",
  "NIT Silchar",
  "NIT Hamirpur",
  "NIT Jalandhar",
  "NIT Raipur",
  "NIT Patna",
  "NIT Agartala",
  "NIT Meghalaya",
  "NIT Nagaland",
  "NIT Manipur",
  "NIT Mizoram",
  "NIT Arunachal Pradesh",
  "NIT Sikkim",
  "NIT Uttarakhand",
  "NIT Delhi",
  "NIT Puducherry",
  "NIT Goa",
  "NIT Andhra Pradesh",
  "NIT Srinagar",
] as const;

export const INDIA_IITS = [
  "IIT Kharagpur",
  "IIT Bombay",
  "IIT Madras",
  "IIT Kanpur",
  "IIT Delhi",
  "IIT Guwahati",
  "IIT Roorkee",
  "IIT Ropar",
  "IIT Bhubaneswar",
  "IIT Gandhinagar",
  "IIT Hyderabad",
  "IIT Jodhpur",
  "IIT Patna",
  "IIT Indore",
  "IIT Mandi",
  "IIT (BHU) Varanasi",
  "IIT Palakkad",
  "IIT Tirupati",
  "IIT (ISM) Dhanbad",
  "IIT Bhilai",
  "IIT Goa",
  "IIT Jammu",
  "IIT Dharwad",
] as const;

export const INDIA_BITS = [
  "BITS Pilani",
  "BITS Pilani, Goa Campus",
  "BITS Pilani, Hyderabad Campus",
  "BIT Mesra",
] as const;

export const ALL_INDIA_COLLEGES: string[] = [
  ...INDIA_NITS,
  ...INDIA_IITS,
  ...INDIA_BITS,
];

export type ProgramDurationInfo = {
  years: number;
  semesters: number;
  label: string;
};

export const PROGRAM_OPTIONS = [
  { name: "B.Tech CSE", years: 4, semesters: 8 },
  { name: "B.Tech ECE", years: 4, semesters: 8 },
  { name: "B.Tech EE", years: 4, semesters: 8 },
  { name: "B.Tech ME", years: 4, semesters: 8 },
  { name: "B.Tech Civil", years: 4, semesters: 8 },
  { name: "B.Tech Chemical", years: 4, semesters: 8 },
  { name: "B.Tech Metallurgy & Materials", years: 4, semesters: 8 },
  { name: "B.Arch", years: 5, semesters: 10 },
  { name: "Dual Degree (B.Tech + M.Tech)", years: 5, semesters: 10 },
  { name: "BCA", years: 3, semesters: 6 },
  { name: "BBA", years: 3, semesters: 6 },
  { name: "B.Sc", years: 3, semesters: 6 },
  { name: "MCA", years: 2, semesters: 4 },
  { name: "M.Tech", years: 2, semesters: 4 },
  { name: "MBA", years: 2, semesters: 4 },
  { name: "M.Sc", years: 2, semesters: 4 },
] as const;

export function getProgramDuration(courseOrProgram?: string): ProgramDurationInfo {
  const low = (courseOrProgram ?? "").toLowerCase();
  if (
    low.includes("b.arch") ||
    low.includes("dual") ||
    low.includes("integrated") ||
    low.includes("5-yr")
  ) {
    return { years: 5, semesters: 10, label: "5 Years · 10 Semesters" };
  }
  if (
    low.includes("b.tech") ||
    low.includes("btech") ||
    low.includes("b.e.") ||
    low.includes("b.plan") ||
    low.includes("bachelor of technology")
  ) {
    return { years: 4, semesters: 8, label: "4 Years · 8 Semesters" };
  }
  if (
    low.includes("bca") ||
    low.includes("bba") ||
    low.includes("b.sc") ||
    low.includes("bsc") ||
    low.includes("b.com") ||
    low.includes("bcom")
  ) {
    return { years: 3, semesters: 6, label: "3 Years · 6 Semesters" };
  }
  if (
    low.includes("mca") ||
    low.includes("m.tech") ||
    low.includes("mtech") ||
    low.includes("mba") ||
    low.includes("m.sc") ||
    low.includes("msc")
  ) {
    return { years: 2, semesters: 4, label: "2 Years · 4 Semesters" };
  }
  return { years: 4, semesters: 8, label: "4 Years · 8 Semesters" };
}

export function inferCompletedSemesters(course?: string, cgpa?: number): number {
  const { semesters } = getProgramDuration(course);
  const low = (course ?? "").toLowerCase();
  const yearMatch = low.match(/\b([1-5])(?:st|nd|rd|th)?\s*year\b/);
  if (yearMatch) {
    const yr = Number(yearMatch[1]);
    if (yr === 1 && (!cgpa || cgpa <= 0)) return 0;
    return Math.min(semesters - 1, Math.max(0, (yr - 1) * 2));
  }
  if (!cgpa || cgpa <= 0) return 0;
  return Math.min(semesters - 1, Math.floor(semesters / 2));
}

export type AdmissionCycleInfo = {
  sessionYear: number;
  sessionStartLabel: string;
  cycleLabel: string;
  windowLabel: string;
  datesSummary: string;
  isOpen: boolean;
  statusText: string;
};

export function getAdmissionCycle(now: Date = new Date()): AdmissionCycleInfo {
  const y = now.getFullYear();
  const m = now.getMonth();

  if (m === 11) {
    const sessionYear = y + 1;
    const nextShort = String(sessionYear + 1).slice(-2);
    return {
      sessionYear,
      sessionStartLabel: `July ${sessionYear}`,
      cycleLabel: `${sessionYear}–${nextShort} Academic Intake`,
      windowLabel: `1 Dec ${y} – 31 May ${sessionYear}`,
      datesSummary: `Enrollment Open: 1 Dec ${y} – 31 May ${sessionYear} · Session Starts: July ${sessionYear}`,
      isOpen: true,
      statusText: `Enrollment Open (Closes 31 May ${sessionYear})`,
    };
  }

  if (m >= 0 && m <= 4) {
    const sessionYear = y;
    const nextShort = String(sessionYear + 1).slice(-2);
    return {
      sessionYear,
      sessionStartLabel: `July ${sessionYear}`,
      cycleLabel: `${sessionYear}–${nextShort} Academic Intake`,
      windowLabel: `1 Dec ${y - 1} – 31 May ${sessionYear}`,
      datesSummary: `Enrollment Open: 1 Dec ${y - 1} – 31 May ${sessionYear} · Session Starts: July ${sessionYear}`,
      isOpen: true,
      statusText: `Enrollment Open (Closes 31 May ${sessionYear})`,
    };
  }

  const nextSessionYear = y + 1;
  const nextShort = String(nextSessionYear + 1).slice(-2);
  return {
    sessionYear: nextSessionYear,
    sessionStartLabel: `July ${nextSessionYear}`,
    cycleLabel: `${nextSessionYear}–${nextShort} Academic Intake`,
    windowLabel: `1 Dec ${y} – 31 May ${nextSessionYear}`,
    datesSummary: `Next Enrollment Window: 1 Dec ${y} – 31 May ${nextSessionYear} · Session Starts: July ${nextSessionYear}`,
    isOpen: false,
    statusText: `Opens 1 Dec ${y} for July ${nextSessionYear}`,
  };
}

export type ExamType =
  | "JEE Main"
  | "JEE Advanced"
  | "BITSAT"
  | "NIMCET"
  | "GATE"
  | "12th Board";

export type CourseCutoff = {
  name: string;
  exam: ExamType;
  metric: "rank" | "score" | "percent";
  cutoff: number;
  maxScore?: number;
  min12th: number;
  displayRule: string;
};

type NitProfile = {
  cse: number;
  ece: number;
  ee?: number;
  me: number;
  civil?: number;
  chem?: number;
  meta?: number;
  prod?: number;
  arch?: number;
  nimcet?: number;
};

const JEE_MAIN_CLOSING_2025: Record<string, NitProfile> = {
  "NIT Trichy (Tiruchirappalli)": {
    cse: 2410, ece: 5380, ee: 7450, me: 10900, civil: 22809, chem: 13111, meta: 19641, prod: 18400, arch: 690, nimcet: 55,
  },
  "NIT Surathkal (Karnataka)": {
    cse: 4290, ece: 4800, ee: 8900, me: 13500, civil: 25400, chem: 16200, meta: 23800, nimcet: 112,
  },
  "NIT Warangal": {
    cse: 3480, ece: 7560, ee: 9800, me: 15200, civil: 27900, chem: 17400, meta: 25600, nimcet: 215,
  },
  "NIT Rourkela": {
    cse: 3431, ece: 5785, ee: 9100, me: 14800, civil: 26800, chem: 16800, meta: 24200, arch: 880,
  },
  "MNNIT Allahabad (Prayagraj)": {
    cse: 4594, ece: 8532, ee: 11200, me: 18400, civil: 29800, chem: 21200, prod: 27500, nimcet: 250,
  },
  "MNIT Jaipur": {
    cse: 5601, ece: 9667, ee: 12900, me: 19200, civil: 30400, chem: 22600, meta: 29100, arch: 1120,
  },
  "VNIT Nagpur": {
    cse: 6359, ece: 10545, ee: 14100, me: 21500, civil: 32500, chem: 24900, meta: 31400, arch: 1340,
  },
  "NIT Calicut": {
    cse: 5250, ece: 9800, ee: 13400, me: 20100, civil: 31200, chem: 23100, prod: 29400, arch: 1050,
  },
  "NIT Kurukshetra": {
    cse: 7037, ece: 12163, ee: 16200, me: 23400, civil: 33900, prod: 32100, nimcet: 385,
  },
  "NIT Delhi": {
    cse: 8200, ece: 14500, ee: 17800, me: 25400, civil: 35200, nimcet: 520,
  },
  "SVNIT Surat": {
    cse: 8450, ece: 13600, ee: 17400, me: 26900, civil: 36100, chem: 25800,
  },
  "NIT Jamshedpur": {
    cse: 8902, ece: 12868, ee: 17650, me: 26500, civil: 36989, meta: 54200, prod: 42500, nimcet: 444,
  },
  "MANIT Bhopal": {
    cse: 9249, ece: 14205, ee: 18900, me: 27800, civil: 37600, chem: 28900, meta: 41200, arch: 1580, nimcet: 490,
  },
  "NIT Durgapur": {
    cse: 9836, ece: 13888, ee: 19400, me: 28100, civil: 38900, chem: 29400, meta: 43800,
  },
  "NIT Jalandhar": {
    cse: 11800, ece: 17400, ee: 22600, me: 31900, civil: 41200, chem: 33400,
  },
  "NIT Silchar": {
    cse: 12665, ece: 18068, ee: 23900, me: 33200, civil: 42800,
  },
  "NIT Raipur": {
    cse: 13200, ece: 19100, ee: 24800, me: 34800, civil: 44500, chem: 36200, meta: 47800, arch: 1950, nimcet: 620,
  },
  "NIT Hamirpur": {
    cse: 13400, ece: 19500, ee: 25400, me: 35600, civil: 45100, chem: 37100, arch: 1890,
  },
  "NIT Goa": {
    cse: 13800, ece: 19900, ee: 24600, me: 34100, civil: 43900,
  },
  "NIT Patna": {
    cse: 14996, ece: 20558, ee: 26800, me: 37500, civil: 46200, arch: 2150, nimcet: 590,
  },
  "NIT Puducherry": {
    cse: 17200, ece: 23800, ee: 29400, me: 39800, civil: 48600,
  },
  "NIT Uttarakhand": {
    cse: 19400, ece: 26200, ee: 31800, me: 42100, civil: 50400,
  },
  "NIT Andhra Pradesh": {
    cse: 21500, ece: 27400, ee: 33200, me: 43800, civil: 51900, chem: 45600, meta: 54900,
  },
  "NIT Meghalaya": {
    cse: 22900, ece: 29800, ee: 35400, me: 45200, civil: 53100,
  },
  "NIT Agartala": {
    cse: 24527, ece: 28758, ee: 34900, me: 44500, civil: 52800, chem: 46900, prod: 55400, nimcet: 790,
  },
  "NIT Srinagar": {
    cse: 26800, ece: 34200, ee: 39600, me: 49500, civil: 56800, chem: 51200, meta: 59400,
  },
  "NIT Sikkim": {
    cse: 27400, ece: 35100, ee: 40800, me: 49800, civil: 57200,
  },
  "NIT Manipur": {
    cse: 29500, ece: 37600, ee: 43200, me: 52400, civil: 58900,
  },
  "NIT Arunachal Pradesh": {
    cse: 30100, ece: 38200, ee: 43900, me: 52900, civil: 59400,
  },
  "NIT Mizoram": {
    cse: 30800, ece: 38900, ee: 44500, me: 53600, civil: 60100,
  },
  "NIT Nagaland": {
    cse: 31200, ece: 39400, ee: 45100, me: 54100, civil: 60800,
  },
  "BIT Mesra": {
    cse: 18500, ece: 27400, ee: 33900, me: 41200, civil: 49800, chem: 46200, prod: 53400, arch: 2300,
  },
};

type IitProfile = {
  cse: number;
  ai?: number;
  ece?: number;
  ee: number;
  me: number;
  chem?: number;
  civil?: number;
  meta?: number;
  aero?: number;
  arch?: number;
};

const JEE_ADV_CLOSING_2025: Record<string, IitProfile> = {
  "IIT Bombay": {
    cse: 66, ai: 112, ee: 464, me: 1685, chem: 2464, civil: 4250, meta: 4345, aero: 2361,
  },
  "IIT Delhi": {
    cse: 116, ai: 355, ee: 580, me: 1790, chem: 2580, civil: 4480, meta: 4620,
  },
  "IIT Madras": {
    cse: 171, ai: 410, ee: 769, me: 2450, chem: 3420, civil: 5620, meta: 5890, aero: 3250,
  },
  "IIT Kanpur": {
    cse: 271, ai: 980, ee: 1112, me: 2840, chem: 4280, civil: 6161, meta: 6337, aero: 3805,
  },
  "IIT Kharagpur": {
    cse: 466, ai: 890, ece: 1320, ee: 1898, me: 3520, chem: 4860, civil: 7120, meta: 7450, aero: 4980, arch: 19800,
  },
  "IIT Roorkee": {
    cse: 592, ai: 685, ece: 1440, ee: 2091, me: 3890, chem: 5120, civil: 7340, meta: 7850, arch: 20400,
  },
  "IIT Hyderabad": {
    cse: 673, ai: 860, ee: 1781, me: 4320, chem: 5940, civil: 8420, meta: 8890,
  },
  "IIT Guwahati": {
    cse: 792, ai: 1080, ece: 1740, ee: 2480, me: 4780, chem: 6120, civil: 8560,
  },
  "IIT (BHU) Varanasi": {
    cse: 1489, ai: 2150, ece: 2890, ee: 3537, me: 6410, chem: 8120, civil: 10250, meta: 10940, arch: 22100,
  },
  "IIT Indore": {
    cse: 1620, ai: 2380, ee: 3980, me: 7250, chem: 8940, civil: 11200, meta: 11650,
  },
  "IIT Gandhinagar": {
    cse: 1890, ai: 2450, ee: 4210, me: 7680, chem: 9420, civil: 11500, meta: 11980,
  },
  "IIT Ropar": {
    cse: 2340, ai: 2980, ee: 5120, me: 8940, chem: 10650, civil: 12800, meta: 13250,
  },
  "IIT Patna": {
    cse: 2985, ai: 3750, ece: 5732, ee: 6873, me: 9850, chem: 11850, civil: 13900, meta: 14400,
  },
  "IIT Mandi": {
    cse: 3180, ai: 3920, ee: 6350, me: 10400, civil: 14200,
  },
  "IIT Jodhpur": {
    cse: 3320, ai: 4180, ee: 6740, me: 10900, chem: 12650, civil: 14600, meta: 15100,
  },
  "IIT Bhubaneswar": {
    cse: 3490, ece: 5890, ee: 6890, me: 11200, civil: 14800, meta: 15300,
  },
  "IIT (ISM) Dhanbad": {
    cse: 3585, ai: 4520, ece: 6180, ee: 7603, me: 11850, chem: 13100, civil: 15100, meta: 15650,
  },
  "IIT Tirupati": {
    cse: 4820, ee: 8950, me: 13200, chem: 14950, civil: 16200,
  },
  "IIT Palakkad": {
    cse: 5490, ai: 6420, ee: 9850, me: 14100, civil: 16600,
  },
  "IIT Goa": {
    cse: 6242, ai: 7150, ee: 10095, me: 14600,
  },
  "IIT Jammu": {
    cse: 6651, ee: 11399, me: 15200, chem: 16100, civil: 16900, meta: 17150,
  },
  "IIT Dharwad": {
    cse: 7208, ai: 8290, ee: 11150, me: 15600, chem: 16450, civil: 17200,
  },
  "IIT Bhilai": {
    cse: 7382, ai: 8450, ee: 11592, me: 15800,
  },
};

type BitsProfile = {
  cse: number;
  mnc: number;
  ece: number;
  eee: number;
  eni: number;
  me: number;
  chem: number;
  civil?: number;
  eco: number;
  math: number;
  phy: number;
};

const BITSAT_CUTOFFS_2025: Record<string, BitsProfile> = {
  "BITS Pilani": {
    cse: 304, mnc: 296, ece: 289, eee: 260, eni: 250, me: 235, chem: 210, civil: 204, eco: 251, math: 229, phy: 223,
  },
  "BITS Pilani, Goa Campus": {
    cse: 274, mnc: 268, ece: 266, eee: 243, eni: 234, me: 223, chem: 206, eco: 237, math: 216, phy: 212,
  },
  "BITS Pilani, Hyderabad Campus": {
    cse: 270, mnc: 264, ece: 260, eee: 239, eni: 232, me: 214, chem: 205, civil: 200, eco: 231, math: 212, phy: 209,
  },
};

export function getDefaultCoursesText(institute: string): string {
  if (institute in JEE_ADV_CLOSING_2025) {
    const r = JEE_ADV_CLOSING_2025[institute];
    const lines: string[] = [
      `B.Tech CSE | JEE Advanced Rank <= ${r.cse} | Min 12th: 75%`,
    ];
    if (r.ai) lines.push(`B.Tech AI & DS / MnC | JEE Advanced Rank <= ${r.ai} | Min 12th: 75%`);
    if (r.ece) lines.push(`B.Tech ECE | JEE Advanced Rank <= ${r.ece} | Min 12th: 75%`);
    lines.push(`B.Tech EE | JEE Advanced Rank <= ${r.ee} | Min 12th: 75%`);
    lines.push(`B.Tech Mechanical | JEE Advanced Rank <= ${r.me} | Min 12th: 75%`);
    if (r.aero) lines.push(`B.Tech Aerospace | JEE Advanced Rank <= ${r.aero} | Min 12th: 75%`);
    if (r.chem) lines.push(`B.Tech Chemical | JEE Advanced Rank <= ${r.chem} | Min 12th: 75%`);
    if (r.civil) lines.push(`B.Tech Civil | JEE Advanced Rank <= ${r.civil} | Min 12th: 75%`);
    if (r.meta) lines.push(`B.Tech Metallurgy & Materials | JEE Advanced Rank <= ${r.meta} | Min 12th: 75%`);
    if (r.arch) lines.push(`B.Arch | JEE Advanced Rank <= ${r.arch} | Min 12th: 75%`);
    lines.push(`M.Tech | GATE Score >= 650/1000 | Min 12th: 60%`);
    return lines.join("\n");
  }

  if (institute in BITSAT_CUTOFFS_2025) {
    const b = BITSAT_CUTOFFS_2025[institute];
    const lines: string[] = [
      `B.E. CSE | BITSAT Score >= ${b.cse}/390 | Min 12th: 75%`,
      `B.E. Mathematics & Computing | BITSAT Score >= ${b.mnc}/390 | Min 12th: 75%`,
      `B.E. ECE | BITSAT Score >= ${b.ece}/390 | Min 12th: 75%`,
      `B.E. EEE | BITSAT Score >= ${b.eee}/390 | Min 12th: 75%`,
      `B.E. ENI | BITSAT Score >= ${b.eni}/390 | Min 12th: 75%`,
      `B.E. Mechanical | BITSAT Score >= ${b.me}/390 | Min 12th: 75%`,
      `B.E. Chemical | BITSAT Score >= ${b.chem}/390 | Min 12th: 75%`,
    ];
    if (b.civil) lines.push(`B.E. Civil | BITSAT Score >= ${b.civil}/390 | Min 12th: 75%`);
    lines.push(`M.Sc. Economics (5-Yr Dual) | BITSAT Score >= ${b.eco}/390 | Min 12th: 75%`);
    lines.push(`M.Sc. Mathematics (5-Yr Dual) | BITSAT Score >= ${b.math}/390 | Min 12th: 75%`);
    lines.push(`M.Sc. Physics (5-Yr Dual) | BITSAT Score >= ${b.phy}/390 | Min 12th: 75%`);
    lines.push(`M.Tech | GATE Score >= 550/1000 | Min 12th: 60%`);
    return lines.join("\n");
  }

  if (institute in JEE_MAIN_CLOSING_2025) {
    const n = JEE_MAIN_CLOSING_2025[institute];
    const lines: string[] = [
      `B.Tech CSE | JEE Main Rank <= ${n.cse} | Min 12th: 75%`,
      `B.Tech ECE | JEE Main Rank <= ${n.ece} | Min 12th: 75%`,
      `B.Tech EE / EEE | JEE Main Rank <= ${n.ee ?? Math.round((n.ece + n.me) / 2)} | Min 12th: 75%`,
      `B.Tech Mechanical | JEE Main Rank <= ${n.me} | Min 12th: 75%`,
    ];
    if (n.civil) lines.push(`B.Tech Civil | JEE Main Rank <= ${n.civil} | Min 12th: 75%`);
    if (n.chem) lines.push(`B.Tech Chemical | JEE Main Rank <= ${n.chem} | Min 12th: 75%`);
    if (n.meta) lines.push(`B.Tech Metallurgy & Materials | JEE Main Rank <= ${n.meta} | Min 12th: 75%`);
    if (n.prod) lines.push(`B.Tech Production & Industrial | JEE Main Rank <= ${n.prod} | Min 12th: 75%`);
    if (n.arch) lines.push(`B.Arch | JEE Main Rank <= ${n.arch} | Min 12th: 75%`);
    if (n.nimcet) lines.push(`MCA | NIMCET Rank <= ${n.nimcet} | Min 12th: 60%`);
    lines.push(`M.Tech | GATE Score >= 520/1000 | Min 12th: 60%`);
    return lines.join("\n");
  }

  return [
    `B.Tech CSE | JEE Main Rank <= 45000 | Min 12th: 65%`,
    `B.Tech ECE | JEE Main Rank <= 65000 | Min 12th: 65%`,
    `B.Tech Mechanical | JEE Main Rank <= 95000 | Min 12th: 65%`,
    `BCA | 12th Board >= 55% | Min 12th: 55%`,
    `MCA | NIMCET Rank <= 1800 | Min 12th: 55%`,
  ].join("\n");
}

export function parseCoursesText(coursesText: string): CourseCutoff[] {
  return String(coursesText ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line): CourseCutoff | null => {
      if (line.includes("|")) {
        const parts = line.split("|").map((p) => p.trim());
        const name = parts[0];
        const examPart = parts[1] ?? "";
        const twelfthPart = parts[2] ?? "";
        const min12thMatch = twelfthPart.match(/(\d+(?:\.\d+)?)\s*%/);
        const min12th = min12thMatch ? Number(min12thMatch[1]) : 75;

        const low = examPart.toLowerCase();
        const numMatch = examPart.match(/(\d+(?:\.\d+)?)/);
        const val = numMatch ? Number(numMatch[1]) : 0;

        if (low.includes("jee advanced")) {
          return {
            name,
            exam: "JEE Advanced",
            metric: "rank",
            cutoff: val,
            min12th,
            displayRule: `JEE Adv CRL <= ${val.toLocaleString()}`,
          };
        }
        if (low.includes("jee main")) {
          return {
            name,
            exam: "JEE Main",
            metric: "rank",
            cutoff: val,
            min12th,
            displayRule: `JEE Main CRL <= ${val.toLocaleString()}`,
          };
        }
        if (low.includes("bitsat")) {
          return {
            name,
            exam: "BITSAT",
            metric: "score",
            cutoff: val,
            maxScore: 390,
            min12th,
            displayRule: `BITSAT >= ${val}/390`,
          };
        }
        if (low.includes("nimcet")) {
          return {
            name,
            exam: "NIMCET",
            metric: "rank",
            cutoff: val,
            min12th,
            displayRule: `NIMCET Rank <= ${val.toLocaleString()}`,
          };
        }
        if (low.includes("gate")) {
          return {
            name,
            exam: "GATE",
            metric: "score",
            cutoff: val,
            maxScore: 1000,
            min12th,
            displayRule: `GATE >= ${val}/1000`,
          };
        }
        return {
          name,
          exam: "12th Board",
          metric: "percent",
          cutoff: val || min12th,
          min12th: val || min12th,
          displayRule: `12th Board >= ${val || min12th}%`,
        };
      }

      const [name, rawNum] = line.split(":").map((x) => x.trim());
      if (!name || !rawNum) return null;
      const pct = Number(rawNum);
      if (Number.isNaN(pct)) return null;
      return {
        name,
        exam: "12th Board",
        metric: "percent",
        cutoff: pct,
        min12th: pct,
        displayRule: `12th Board >= ${pct}%`,
      };
    })
    .filter((x): x is CourseCutoff => x !== null);
}
