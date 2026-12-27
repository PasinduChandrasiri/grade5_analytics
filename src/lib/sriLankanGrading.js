/**
 * Sri Lankan National Examination Grading Engines
 * Separate, strictly additive grading utilities for:
 *   1. Sri Lankan GCE Ordinary Level (O/L Classes / Grades 9–11)
 *   2. Sri Lankan G.C.E. Advanced Level (A/L Classes / Grades 12–13)
 *
 * Numeric marks are rounded cleanly with Math.round(marks) before matching
 * so decimal marks never fall between grade boundaries.
 *
 * Special raw values "AB" (Absent) and "X" (Withheld/Undecided) are recognized
 * gracefully without disrupting numeric calculations.
 */

export const OL_GRADES = [
  {
    code: "A",
    grade: "A",
    displayLabel: "A",
    meaning: "Distinction",
    rangeLabel: "75–100",
    min: 75,
    max: 100,
    note: "Strongest mastery",
    isPass: true,
    isCredit: true,
    isDistinction: true,
    color: "#10B981", // Emerald
    badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  },
  {
    code: "B",
    grade: "B",
    displayLabel: "B",
    meaning: "Very Good Pass",
    rangeLabel: "65–74",
    min: 65,
    max: 74,
    note: "Solid, consistent pass",
    isPass: true,
    isCredit: true,
    isDistinction: false,
    color: "#06B6D4", // Cyan
    badgeBg: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
  },
  {
    code: "C",
    grade: "C",
    displayLabel: "C",
    meaning: "Credit Pass",
    rangeLabel: "50–64",
    min: 50,
    max: 64,
    note: "Above a basic pass; commonly referenced for stream/entry cutoffs",
    isPass: true,
    isCredit: true,
    isDistinction: false,
    color: "#6366F1", // Indigo
    badgeBg: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
  },
  {
    code: "S",
    grade: "S",
    displayLabel: "S",
    meaning: "Ordinary (Simple) Pass",
    rangeLabel: "35–49",
    min: 35,
    max: 49,
    note: "Minimum passing grade for a subject",
    isPass: true,
    isCredit: false,
    isDistinction: false,
    color: "#F59E0B", // Amber
    badgeBg: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  },
  {
    code: "W",
    grade: "W / F",
    displayLabel: "W / F",
    meaning: "Weak / Fail",
    rangeLabel: "0–34",
    min: 0,
    max: 34,
    note: "Printed as W or F on results; AB / X may appear for absent or withheld/undecided cases",
    isPass: false,
    isCredit: false,
    isDistinction: false,
    color: "#EF4444", // Rose/Red
    badgeBg: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  },
];

export const AL_GRADES = [
  {
    code: "A",
    grade: "A",
    displayLabel: "A",
    meaning: "Distinction Pass",
    rangeLabel: "75–100",
    min: 75,
    max: 100,
    isPass: true,
    isCredit: true,
    isDistinction: true,
    color: "#10B981", // Emerald
    badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  },
  {
    code: "B",
    grade: "B",
    displayLabel: "B",
    meaning: "Very Good Pass",
    rangeLabel: "65–74",
    min: 65,
    max: 74,
    isPass: true,
    isCredit: true,
    isDistinction: false,
    color: "#06B6D4", // Cyan
    badgeBg: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
  },
  {
    code: "C",
    grade: "C",
    displayLabel: "C",
    meaning: "Credit Pass",
    rangeLabel: "50–64",
    min: 50,
    max: 64,
    isPass: true,
    isCredit: true,
    isDistinction: false,
    color: "#6366F1", // Indigo
    badgeBg: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
  },
  {
    code: "S",
    grade: "S",
    displayLabel: "S",
    meaning: "Ordinary Pass",
    rangeLabel: "35–49",
    min: 35,
    max: 49,
    isPass: true,
    isCredit: false,
    isDistinction: false,
    color: "#F59E0B", // Amber
    badgeBg: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  },
  {
    code: "F",
    grade: "F (or W)",
    displayLabel: "F (or W)",
    meaning: "Fail / Weak",
    rangeLabel: "0–34",
    min: 0,
    max: 34,
    isPass: false,
    isCredit: false,
    isDistinction: false,
    color: "#EF4444", // Rose/Red
    badgeBg: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  },
];

/**
 * Detect special non-numeric exam result codes ("AB" or "X") in raw CSV mark cells.
 */
export function parseSpecialExamStatus(rawValue) {
  if (rawValue === null || rawValue === undefined) return null;
  const cleaned = String(rawValue).trim().toUpperCase();
  if (cleaned === "AB" || cleaned === "ABSENT") {
    return { code: "AB", label: "Absent" };
  }
  if (cleaned === "X" || cleaned === "WITHHELD" || cleaned === "UNDECIDED") {
    return { code: "X", label: "Withheld / Undecided" };
  }
  return null;
}

function getSpecialGradeDetail(specialCode) {
  const isAbsent = specialCode === "AB";
  return {
    code: specialCode,
    grade: specialCode,
    displayLabel: specialCode,
    meaning: isAbsent ? "Absent" : "Withheld / Undecided",
    rangeLabel: "N/A",
    isPass: false,
    isCredit: false,
    isDistinction: false,
    isSpecial: true,
    color: "#94A3B8",
    badgeBg: "bg-slate-700/40 text-slate-300 border-slate-600/50",
  };
}

/**
 * Determine whether a record belongs to O/L Classes or A/L Classes.
 * Uses Class_Category first, falling back to Grade (9–11 => O/L, 12–13 => A/L).
 */
export function resolveExamCategory(record) {
  if (!record) return null;
  const cat = String(record.classCategory || "").trim();
  if (cat === "O/L Classes") return "O/L Classes";
  if (cat === "A/L Classes") return "A/L Classes";

  const gradeStr = String(record.grade || "").trim();
  const match = gradeStr.match(/\b(9|10|11|12|13)\b/);
  if (match) {
    const num = Number(match[1]);
    if (num >= 9 && num <= 11) return "O/L Classes";
    if (num >= 12 && num <= 13) return "A/L Classes";
  }

  return null;
}

/**
 * Evaluate a single mark (0–100) or special status on the Sri Lankan GCE O/L scale.
 */
export function getOLGradeDetail(marks, specialStatus = null) {
  if (specialStatus === "AB" || specialStatus === "X") {
    return getSpecialGradeDetail(specialStatus);
  }
  const rounded = Math.max(0, Math.min(100, Math.round(Number(marks) || 0)));
  if (rounded >= 75) return OL_GRADES[0];
  if (rounded >= 65) return OL_GRADES[1];
  if (rounded >= 50) return OL_GRADES[2];
  if (rounded >= 35) return OL_GRADES[3];
  return OL_GRADES[4];
}

/**
 * Evaluate a single mark (0–100) or special status on the Sri Lankan G.C.E. A/L scale.
 */
export function getALGradeDetail(marks, specialStatus = null) {
  if (specialStatus === "AB" || specialStatus === "X") {
    return getSpecialGradeDetail(specialStatus);
  }
  const rounded = Math.max(0, Math.min(100, Math.round(Number(marks) || 0)));
  if (rounded >= 75) return AL_GRADES[0];
  if (rounded >= 65) return AL_GRADES[1];
  if (rounded >= 50) return AL_GRADES[2];
  if (rounded >= 35) return AL_GRADES[3];
  return AL_GRADES[4];
}

/**
 * Evaluate a record with its matching GCE O/L or G.C.E. A/L grading scale.
 */
export function getGceGradeForRecord(record) {
  const category = resolveExamCategory(record);
  const special = record?.examStatus || null;
  if (category === "O/L Classes") {
    return { examCategory: category, shortTitle: "O/L", ...getOLGradeDetail(record.marks, special) };
  }
  if (category === "A/L Classes") {
    return { examCategory: category, shortTitle: "A/L", ...getALGradeDetail(record.marks, special) };
  }
  return null;
}

function formatCompactCounts(counts, failLetter) {
  const parts = [
    `${counts.A}A`,
    `${counts.B}B`,
    `${counts.C}C`,
    `${counts.S}S`,
    `${counts[failLetter]}${failLetter}`,
  ];
  return parts.join(" • ");
}

/**
 * Compute GCE O/L-specific cohort metrics for records belonging to O/L Classes.
 * Returns null if there are no O/L records.
 */
export function aggregateOLMetrics(records) {
  if (!records || records.length === 0) return null;
  const olRecords = records.filter((r) => resolveExamCategory(r) === "O/L Classes");
  if (olRecords.length === 0) return null;

  const counts = { A: 0, B: 0, C: 0, S: 0, W: 0 };
  const specialCounts = { AB: 0, X: 0 };
  let evaluatedCount = 0;

  olRecords.forEach((r) => {
    const detail = getOLGradeDetail(r.marks, r.examStatus || null);
    if (detail.isSpecial) {
      specialCounts[detail.code] = (specialCounts[detail.code] || 0) + 1;
      return;
    }
    evaluatedCount += 1;
    counts[detail.code] = (counts[detail.code] || 0) + 1;
  });

  const denom = evaluatedCount > 0 ? evaluatedCount : 1;
  const distribution = OL_GRADES.map((g) => {
    const count = counts[g.code] || 0;
    const pct = evaluatedCount > 0 ? (count / denom) * 100 : 0;
    return {
      code: g.code,
      grade: g.grade,
      displayLabel: g.displayLabel,
      meaning: g.meaning,
      rangeLabel: g.rangeLabel,
      note: g.note,
      count,
      percentage: Math.round(pct * 10) / 10,
      color: g.color,
      badgeBg: g.badgeBg,
    };
  });

  const subjectPassCount = counts.A + counts.B + counts.C + counts.S;
  const creditPlusCount = counts.A + counts.B + counts.C;
  const distinctionCount = counts.A;

  return {
    examType: "OL",
    title: "GCE O/L",
    categoryLabel: "O/L Classes",
    totalRecords: olRecords.length,
    evaluatedCount,
    specialCounts,
    counts,
    distribution,
    subjectPassCount,
    subjectPassRate: evaluatedCount > 0 ? Math.round((subjectPassCount / denom) * 1000) / 10 : 0,
    creditPlusCount,
    creditPlusRate: evaluatedCount > 0 ? Math.round((creditPlusCount / denom) * 1000) / 10 : 0,
    distinctionCount,
    distinctionRate: evaluatedCount > 0 ? Math.round((distinctionCount / denom) * 1000) / 10 : 0,
    compactCounts: formatCompactCounts(counts, "W"),
  };
}

/**
 * Compute G.C.E. A/L-specific cohort metrics for records belonging to A/L Classes.
 * Returns null if there are no A/L records.
 */
export function aggregateALMetrics(records) {
  if (!records || records.length === 0) return null;
  const alRecords = records.filter((r) => resolveExamCategory(r) === "A/L Classes");
  if (alRecords.length === 0) return null;

  const counts = { A: 0, B: 0, C: 0, S: 0, F: 0 };
  const specialCounts = { AB: 0, X: 0 };
  let evaluatedCount = 0;

  const studentMap = new Map();

  alRecords.forEach((r) => {
    const detail = getALGradeDetail(r.marks, r.examStatus || null);
    if (detail.isSpecial) {
      specialCounts[detail.code] = (specialCounts[detail.code] || 0) + 1;
    } else {
      evaluatedCount += 1;
      counts[detail.code] = (counts[detail.code] || 0) + 1;
    }

    const sKey = `${r.id}|||${r.school}`;
    if (!studentMap.has(sKey)) {
      studentMap.set(sKey, { total: 0, passed: 0, special: 0 });
    }
    const entry = studentMap.get(sKey);
    entry.total += 1;
    if (detail.isSpecial) {
      entry.special += 1;
    } else if (detail.isPass) {
      entry.passed += 1;
    }
  });

  const denom = evaluatedCount > 0 ? evaluatedCount : 1;
  const distribution = AL_GRADES.map((g) => {
    const count = counts[g.code] || 0;
    const pct = evaluatedCount > 0 ? (count / denom) * 100 : 0;
    return {
      code: g.code,
      grade: g.grade,
      displayLabel: g.displayLabel,
      meaning: g.meaning,
      rangeLabel: g.rangeLabel,
      count,
      percentage: Math.round(pct * 10) / 10,
      color: g.color,
      badgeBg: g.badgeBg,
    };
  });

  const subjectPassCount = counts.A + counts.B + counts.C + counts.S;
  const creditPlusCount = counts.A + counts.B + counts.C;
  const distinctionCount = counts.A;

  const studentGroups = Array.from(studentMap.values());
  const totalStudents = studentGroups.length;
  const allSubjectsPassedStudents = studentGroups.filter(
    (st) => st.total > 0 && st.passed === st.total
  ).length;
  const allSubjectsPassRate =
    totalStudents > 0 ? Math.round((allSubjectsPassedStudents / totalStudents) * 1000) / 10 : 0;

  return {
    examType: "AL",
    title: "G.C.E. A/L",
    categoryLabel: "A/L Classes",
    totalRecords: alRecords.length,
    evaluatedCount,
    specialCounts,
    counts,
    distribution,
    subjectPassCount,
    subjectPassRate: evaluatedCount > 0 ? Math.round((subjectPassCount / denom) * 1000) / 10 : 0,
    creditPlusCount,
    creditPlusRate: evaluatedCount > 0 ? Math.round((creditPlusCount / denom) * 1000) / 10 : 0,
    distinctionCount,
    distinctionRate: evaluatedCount > 0 ? Math.round((distinctionCount / denom) * 1000) / 10 : 0,
    totalStudents,
    allSubjectsPassedStudents,
    allSubjectsPassRate,
    compactCounts: formatCompactCounts(counts, "F"),
  };
}

/**
 * Evaluate a single student's GCE O/L or G.C.E. A/L result summary.
 */
export function evaluateStudentExamResult(studentRecords, examCategory) {
  if (!studentRecords || studentRecords.length === 0) return null;

  const resolved = examCategory || resolveExamCategory(studentRecords[0]);
  if (resolved !== "O/L Classes" && resolved !== "A/L Classes") return null;

  const isOL = resolved === "O/L Classes";
  const failKey = isOL ? "W" : "F";
  const counts = isOL
    ? { A: 0, B: 0, C: 0, S: 0, W: 0 }
    : { A: 0, B: 0, C: 0, S: 0, F: 0 };
  const specialCounts = { AB: 0, X: 0 };

  let passedCount = 0;
  let creditCount = 0;
  let distinctionCount = 0;
  let evaluatedCount = 0;

  studentRecords.forEach((r) => {
    const detail = isOL
      ? getOLGradeDetail(r.marks, r.examStatus || null)
      : getALGradeDetail(r.marks, r.examStatus || null);

    if (detail.isSpecial) {
      specialCounts[detail.code] = (specialCounts[detail.code] || 0) + 1;
      return;
    }

    evaluatedCount += 1;
    counts[detail.code] = (counts[detail.code] || 0) + 1;
    if (detail.isPass) passedCount += 1;
    if (detail.isCredit) creditCount += 1;
    if (detail.isDistinction) distinctionCount += 1;
  });

  const nonZeroParts = [];
  if (counts.A > 0) nonZeroParts.push(`${counts.A}A`);
  if (counts.B > 0) nonZeroParts.push(`${counts.B}B`);
  if (counts.C > 0) nonZeroParts.push(`${counts.C}C`);
  if (counts.S > 0) nonZeroParts.push(`${counts.S}S`);
  if (counts[failKey] > 0) nonZeroParts.push(`${counts[failKey]}${isOL ? "W/F" : "F"}`);
  if (specialCounts.AB > 0) nonZeroParts.push(`${specialCounts.AB}AB`);
  if (specialCounts.X > 0) nonZeroParts.push(`${specialCounts.X}X`);

  const summaryString = nonZeroParts.length > 0 ? nonZeroParts.join(" • ") : "No grades";
  const allSubjectsPassed = studentRecords.length > 0 && passedCount === studentRecords.length;
  const threeSubjectPassStatus = !isOL
    ? passedCount >= 3
      ? "Passed (3/3+ Subjects)"
      : evaluatedCount >= 3
        ? `Incomplete (${passedCount}/${evaluatedCount} Passed)`
        : allSubjectsPassed
          ? `All Evaluated Passed (${passedCount}/${studentRecords.length})`
          : `Failed (${passedCount}/${studentRecords.length} Passed)`
    : null;

  return {
    examType: isOL ? "OL" : "AL",
    examCategory: resolved,
    summaryLabel: isOL ? "GCE O/L Result Summary" : "G.C.E. A/L Result Summary",
    gradeColumnHeader: isOL ? "GCE O/L Grade" : "G.C.E. A/L Grade",
    counts,
    specialCounts,
    summaryString,
    compactCounts: formatCompactCounts(counts, failKey),
    totalSubjects: studentRecords.length,
    evaluatedCount,
    passedCount,
    creditCount,
    distinctionCount,
    passRate: evaluatedCount > 0 ? Math.round((passedCount / evaluatedCount) * 1000) / 10 : 0,
    allSubjectsPassed,
    threeSubjectPassStatus,
  };
}
