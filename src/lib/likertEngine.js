import {
  parseSpecialExamStatus,
  resolveExamCategory,
  getGceGradeForRecord,
  aggregateOLMetrics,
  aggregateALMetrics,
  evaluateStudentExamResult,
} from "./sriLankanGrading.js";

/**
 * Likert Scale Engine for Universal Subject Performance Evaluation
 * 
 * Likert Scale Mapping (based on Marks_Percentage):
 * 81 – 100% = 5 (Excellent)
 * 61 – 80%  = 4 (Good)
 * 41 – 60%  = 3 (Satisfactory)
 * 21 – 40%  = 2 (Poor)
 * 0  – 20%  = 1 (Very Poor)
 * 
 * Grading Scale (based on Mean Likert Score):
 * 4.50 – 5.00 = A+
 * 4.00 – 4.49 = A
 * 3.50 – 3.99 = B
 * 3.00 – 3.49 = C
 * 2.50 – 2.99 = D
 * Below 2.50  = E
 */

export const LIKERT_LEVELS = [
  {
    score: 5,
    label: "Excellent",
    shortLabel: "Excellent",
    rangeLabel: "81–100%",
    range: [81, 100],
    color: "#10B981", // Emerald
    badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  },
  {
    score: 4,
    label: "Good",
    shortLabel: "Good",
    rangeLabel: "61–80%",
    range: [61, 80],
    color: "#06B6D4", // Cyan
    badgeBg: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
  },
  {
    score: 3,
    label: "Satisfactory",
    shortLabel: "Satisfactory",
    rangeLabel: "41–60%",
    range: [41, 60],
    color: "#6366F1", // Indigo
    badgeBg: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
  },
  {
    score: 2,
    label: "Poor",
    shortLabel: "Poor",
    rangeLabel: "21–40%",
    range: [21, 40],
    color: "#F59E0B", // Amber
    badgeBg: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  },
  {
    score: 1,
    label: "Very Poor",
    shortLabel: "Very Poor",
    rangeLabel: "0–20%",
    range: [0, 20],
    color: "#EF4444", // Rose/Red
    badgeBg: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  },
];

/**
 * Maps percentage marks (0-100) to corresponding 5-Point Likert details.
 */
export function getLikertDetail(percentage) {
  const val = Math.max(0, Math.min(100, Number(percentage) || 0));
  if (val >= 81) return LIKERT_LEVELS[0];
  if (val >= 61) return LIKERT_LEVELS[1];
  if (val >= 41) return LIKERT_LEVELS[2];
  if (val >= 21) return LIKERT_LEVELS[3];
  return LIKERT_LEVELS[4];
}

/**
 * Maps Mean Likert Score (1.00 - 5.00) to strict Letter Grade.
 * 4.50 – 5.00 = A+
 * 4.00 – 4.49 = A
 * 3.50 – 3.99 = B
 * 3.00 – 3.49 = C
 * 2.50 – 2.99 = D
 * Below 2.50  = E
 */
export function getSchoolGrade(meanLikert) {
  const val = Number(meanLikert) || 0;
  if (val >= 4.50) return "A+";
  if (val >= 4.00) return "A";
  if (val >= 3.50) return "B";
  if (val >= 3.00) return "C";
  if (val >= 2.50) return "D";
  return "E";
}

/**
 * Class Performance Interpretation text based on Mean Likert Score.
 */
export function getClassInterpretation(meanLikert) {
  const val = Number(meanLikert) || 0;
  if (val >= 4.50) return "Excellent";
  if (val >= 4.00) return "Very Good";
  if (val >= 3.50) return "Good";
  if (val >= 3.00) return "Satisfactory";
  if (val >= 2.50) return "Poor";
  return "Very Poor";
}

/**
 * Normalize Class_Category values cleanly.
 * Maps "O/L Classes", "O/L", "OL" -> "O/L Classes"
 * Maps "A/L Classes", "A/L", "AL" -> "A/L Classes"
 * Defaults missing/empty values to "Unspecified" while preserving custom strings.
 */
export function normalizeClassCategory(rawValue) {
  if (rawValue === null || rawValue === undefined) return "Unspecified";
  const cleaned = String(rawValue).trim();
  if (!cleaned) return "Unspecified";

  const key = cleaned.toLowerCase().replace(/\s+/g, " ");
  if (key === "o/l classes" || key === "o/l" || key === "ol" || key === "o-l" || key === "o/l class") {
    return "O/L Classes";
  }
  if (key === "a/l classes" || key === "a/l" || key === "al" || key === "a-l" || key === "a/l class") {
    return "A/L Classes";
  }
  return cleaned;
}

/**
 * Clean & map raw CSV rows into standardized student evaluation records.
 * Expected headers: Student_ID, Marks_Percentage, School_Name, Zone_Name, Grade, Class, Subject, Class_Category
 */
export function parseAndCleanCsvData(rawRows) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return { records: [], errors: ["CSV file appears to be empty."] };
  }

  const records = [];
  const errors = [];

  rawRows.forEach((row, idx) => {
    if (!row || typeof row !== "object") return;

    const keys = Object.keys(row);

    // Find keys flexibly (case-insensitive)
    const idKey = keys.find(k => /student[_\s]?id|id|roll[_\s]?no|index/i.test(k.trim())) || keys[0];
    const marksKey = keys.find(k => /marks[_\s]?percentage|marks|score|percentage|percent|math[s]?/i.test(k.trim())) || keys[1];
    const schoolKey = keys.find(k => /school[_\s]?name|school|institution|center/i.test(k.trim())) || keys[2];
    const zoneKey = keys.find(k => /zone[_\s]?name|zone|education[_\s]?zone/i.test(k.trim()));
    const classCategoryKey = keys.find(k =>
      /^(class[_\s]?category|exam[_\s]?level|level[_\s]?category|category|level)$/i.test(k.trim())
    );
    const gradeKey = keys.find(k => /^(grade|grade[_\s]?level|standard)$/i.test(k.trim()));
    const classKey = keys.find(k => /^(class|class[_\s]?name|section|division)$/i.test(k.trim()));
    const subjectKey = keys.find(k => /^(subject|subject[_\s]?name|course|discipline)$/i.test(k.trim()));

    const rawId = row[idKey];
    const rawMarks = row[marksKey];
    const rawSchool = row[schoolKey];
    const rawZone = zoneKey ? row[zoneKey] : null;
    const rawClassCategory = classCategoryKey ? row[classCategoryKey] : null;
    const rawGrade = gradeKey ? row[gradeKey] : null;
    const rawClass = classKey ? row[classKey] : null;
    const rawSubject = subjectKey ? row[subjectKey] : null;

    if (!rawId && (rawMarks === undefined || rawMarks === null || rawMarks === "")) {
      return;
    }

    const rawMarksStr = String(rawMarks ?? "").replace(/%/g, "").trim();
    const specialStatusObj = parseSpecialExamStatus(rawMarksStr);

    let numMarks = null;
    let likertObj = null;

    if (!specialStatusObj) {
      numMarks = parseFloat(rawMarksStr);
      if (isNaN(numMarks)) {
        errors.push(`Row ${idx + 2}: Invalid marks percentage "${rawMarks}" for Student ID "${rawId || 'Unknown'}".`);
        return;
      }
      numMarks = Math.max(0, Math.min(100, numMarks));
      likertObj = getLikertDetail(numMarks);
    }

    const studentId = String(rawId || `STD-${String(records.length + 1).padStart(3, "0")}`).trim();
    const schoolName = String(rawSchool || "Default School").trim();
    const zoneName = String(rawZone || "Central Zone").trim();
    const classCategory = normalizeClassCategory(rawClassCategory);
    const gradeVal = String(rawGrade || "Grade 10").trim();
    const classVal = String(rawClass || "Class A").trim();
    const subjectVal = String(rawSubject || "General").trim();
    const examCategory = resolveExamCategory({ classCategory, grade: gradeVal });

    records.push({
      id: studentId,
      marks: specialStatusObj ? null : Math.round(numMarks * 100) / 100,
      examStatus: specialStatusObj ? specialStatusObj.code : null,
      examStatusLabel: specialStatusObj ? specialStatusObj.label : null,
      isSpecialExamStatus: Boolean(specialStatusObj),
      school: schoolName,
      zoneName: zoneName || "Central Zone",
      classCategory,
      examCategory,
      grade: gradeVal,
      class: classVal,
      classVal: classVal,
      subject: subjectVal,
      likertScore: likertObj ? likertObj.score : null,
      likertLabel: likertObj ? likertObj.label : specialStatusObj.label,
      color: likertObj ? likertObj.color : "#94A3B8",
      badgeBg: likertObj
        ? likertObj.badgeBg
        : "bg-slate-700/40 text-slate-300 border-slate-600/50",
    });
  });

  return { records, errors };
}

/**
 * Calculate overall aggregated metrics for dashboard display.
 */
export function aggregateEvaluationData(records) {
  if (!records || records.length === 0) {
    return null;
  }

  // Strictly preserve Likert calculations on numeric records (skipping AB/X safely)
  const numericRecords = records.filter((r) => !r.isSpecialExamStatus && r.marks !== null && r.likertScore !== null);
  const olMetrics = aggregateOLMetrics(records);
  const alMetrics = aggregateALMetrics(records);

  const n = numericRecords.length;
  const totalMarks = numericRecords.reduce((acc, r) => acc + r.marks, 0);
  const meanMarks = n > 0 ? totalMarks / n : 0;

  const totalLikert = numericRecords.reduce((acc, r) => acc + r.likertScore, 0);
  const meanLikert = n > 0 ? totalLikert / n : 0;

  const grade = getSchoolGrade(meanLikert);
  const interpretation = getClassInterpretation(meanLikert);

  // Frequency count for the 5 Likert categories
  const freqMap = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  numericRecords.forEach(r => {
    freqMap[r.likertScore] = (freqMap[r.likertScore] || 0) + 1;
  });

  const distribution = LIKERT_LEVELS.map(level => {
    const count = freqMap[level.score] || 0;
    const percentage = n > 0 ? (count / n) * 100 : 0;
    return {
      score: level.score,
      label: level.label,
      rangeLabel: level.rangeLabel,
      count,
      percentage: Math.round(percentage * 10) / 10,
      color: level.color,
    };
  });

  const marksList = numericRecords.map(r => r.marks);
  const minMark = marksList.length > 0 ? Math.min(...marksList) : 0;
  const maxMark = marksList.length > 0 ? Math.max(...marksList) : 0;

  // School breakdown
  const schoolsMap = {};
  records.forEach((r) => {
    const key = r.school;
    if (!schoolsMap[key]) {
      schoolsMap[key] = { schoolName: r.school, zoneName: r.zoneName || "Central Zone", list: [] };
    }
    schoolsMap[key].list.push(r);
  });

  const schoolBreakdown = Object.values(schoolsMap).map((sObj) => {
    const list = sObj.list;
    const numList = list.filter((r) => !r.isSpecialExamStatus && r.marks !== null && r.likertScore !== null);
    const sampleSize = numList.length;
    const totalL = numList.reduce((acc, r) => acc + r.likertScore, 0);
    const mLikert = sampleSize > 0 ? totalL / sampleSize : 0;
    const totalM = numList.reduce((acc, r) => acc + r.marks, 0);
    const mMarks = sampleSize > 0 ? totalM / sampleSize : 0;
    const passCount = numList.filter(r => r.marks >= 40).length;
    const passRate = sampleSize > 0 ? (passCount / sampleSize) * 100 : 0;
    const gradeLetter = getSchoolGrade(mLikert);

    const gradeBadgeColor = {
      "A+": "text-emerald-300 bg-emerald-500/15 border-emerald-500/40",
      "A":  "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
      "B":  "text-cyan-400    bg-cyan-500/10    border-cyan-500/30",
      "C":  "text-indigo-400  bg-indigo-500/10  border-indigo-500/30",
      "D":  "text-amber-400   bg-amber-500/10   border-amber-500/30",
      "E":  "text-rose-400    bg-rose-500/10    border-rose-500/30",
    }[gradeLetter] || "text-slate-300 bg-slate-700/30 border-slate-600/30";

    return {
      schoolName: sObj.schoolName,
      zoneName: sObj.zoneName,
      sampleSize,
      meanLikert: Math.round(mLikert * 100) / 100,
      meanMarks: Math.round(mMarks * 100) / 100,
      passRate: Math.round(passRate * 10) / 10,
      grade: { letter: gradeLetter, color: gradeBadgeColor },
      olMetrics: aggregateOLMetrics(list),
      alMetrics: aggregateALMetrics(list),
    };
  });

  // Zone breakdown
  const zonesMap = {};
  records.forEach((r) => {
    const zName = r.zoneName || "Central Zone";
    if (!zonesMap[zName]) {
      zonesMap[zName] = [];
    }
    zonesMap[zName].push(r);
  });

  const zoneBreakdown = Object.keys(zonesMap).map((zName) => {
    const list = zonesMap[zName];
    const numList = list.filter((r) => !r.isSpecialExamStatus && r.marks !== null && r.likertScore !== null);
    const sampleSize = numList.length;
    const totalL = numList.reduce((acc, r) => acc + r.likertScore, 0);
    const mLikert = sampleSize > 0 ? totalL / sampleSize : 0;
    const passCount = numList.filter(r => r.marks >= 40).length;
    const passRate = sampleSize > 0 ? (passCount / sampleSize) * 100 : 0;
    const gradeLetter = getSchoolGrade(mLikert);

    const zoneSchools = schoolBreakdown.filter(s => s.zoneName === zName);
    const topSchool = zoneSchools.length > 0
      ? [...zoneSchools].sort((a, b) => b.meanLikert - a.meanLikert)[0]
      : null;

    const gradeBadgeColor = {
      "A+": "text-emerald-300 bg-emerald-500/15 border-emerald-500/40",
      "A":  "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
      "B":  "text-cyan-400    bg-cyan-500/10    border-cyan-500/30",
      "C":  "text-indigo-400  bg-indigo-500/10  border-indigo-500/30",
      "D":  "text-amber-400   bg-amber-500/10   border-amber-500/30",
      "E":  "text-rose-400    bg-rose-500/10    border-rose-500/30",
    }[gradeLetter] || "text-slate-300 bg-slate-700/30 border-slate-600/30";

    return {
      zoneName: zName,
      schoolCount: zoneSchools.length,
      sampleSize,
      meanLikert: Math.round(mLikert * 100) / 100,
      passRate: Math.round(passRate * 10) / 10,
      grade: { letter: gradeLetter, color: gradeBadgeColor },
      topSchool,
      olMetrics: aggregateOLMetrics(list),
      alMetrics: aggregateALMetrics(list),
    };
  });

  // Calculate zone variance per school
  schoolBreakdown.forEach((s) => {
    const zObj = zoneBreakdown.find(z => z.zoneName === s.zoneName);
    const zMean = zObj ? zObj.meanLikert : meanLikert;
    s.zoneDiffLikert = Math.round((s.meanLikert - zMean) * 100) / 100;
  });

  schoolBreakdown.sort((a, b) => b.meanLikert - a.meanLikert);

  return {
    sampleSize: n,
    meanLikert: Math.round(meanLikert * 100) / 100,
    meanMarks: Math.round(meanMarks * 100) / 100,
    minMark: Math.round(minMark * 100) / 100,
    maxMark: Math.round(maxMark * 100) / 100,
    grade,
    interpretation,
    distribution,
    schoolBreakdown,
    zoneBreakdown,
    olMetrics,
    alMetrics,
  };
}

/**
 * Generate School Comparison Report CSV String.
 * Aggregates based on records and optional filterContext.
 */
export function generateSchoolComparisonCsv(records, filterContext = {}) {
  if (!records || records.length === 0) return "";

  // Group records by School_Name
  const schoolsMap = {};
  records.forEach((r) => {
    if (!schoolsMap[r.school]) {
      schoolsMap[r.school] = {
        schoolName: r.school,
        zoneName: r.zoneName || "Central Zone",
        list: [],
      };
    }
    schoolsMap[r.school].list.push(r);
  });

  // Calculate stats per school
  const schoolStats = Object.values(schoolsMap).map((sObj) => {
    const list = sObj.list;
    const sampleSize = list.length;
    const totalLikert = list.reduce((acc, r) => acc + r.likertScore, 0);
    const meanLikert = totalLikert / sampleSize;
    const roundedMean = Math.round(meanLikert * 100) / 100;
    const totalMarks = list.reduce((acc, r) => acc + r.marks, 0);
    const meanMarks = Math.round((totalMarks / sampleSize) * 100) / 100;
    const passCount = list.filter((r) => r.marks >= 40).length;
    const passRate = Math.round((passCount / sampleSize) * 1000) / 10;
    const grade = getSchoolGrade(roundedMean);

    // Count per Likert level
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    list.forEach((r) => {
      counts[r.likertScore] = (counts[r.likertScore] || 0) + 1;
    });

    return {
      schoolName: sObj.schoolName,
      zoneName: sObj.zoneName,
      sampleSize,
      mean: roundedMean,
      meanMarks,
      passRate,
      grade,
      counts,
    };
  });

  // Sort by Mean score descending
  schoolStats.sort((a, b) => b.mean - a.mean);

  // Context metadata comments if filtered
  let csv = "";
  if (filterContext.classCategory || filterContext.subject || filterContext.grade || filterContext.classVal) {
    const catTxt = filterContext.classCategory && filterContext.classCategory !== "all" ? filterContext.classCategory : "All Categories";
    const sTxt = filterContext.subject && filterContext.subject !== "all" ? filterContext.subject : "All Subjects";
    const gTxt = filterContext.grade && filterContext.grade !== "all" ? filterContext.grade : "All Grades";
    const cTxt = filterContext.classVal && filterContext.classVal !== "all" ? filterContext.classVal : "All Classes";
    csv += `# Filter Scope: Class Category: ${catTxt} | Subject: ${sTxt} | Grade: ${gTxt} | Class: ${cTxt}\n`;
  }

  csv += "School,Education Zone,Sample Size,Likert Mean,Mean Marks (%),Grade,Rank,Pass Rate (%),Excellent (5),Good (4),Satisfactory (3),Poor (2),Very Poor (1)\n";
  schoolStats.forEach((item, index) => {
    const rank = index + 1;
    const escapedSchool = item.schoolName.includes(",") ? `"${item.schoolName}"` : item.schoolName;
    const escapedZone = item.zoneName.includes(",") ? `"${item.zoneName}"` : item.zoneName;
    csv += `${escapedSchool},${escapedZone},${item.sampleSize},${item.mean.toFixed(2)},${item.meanMarks.toFixed(1)}%,${item.grade},${rank},${item.passRate.toFixed(1)}%,${item.counts[5]},${item.counts[4]},${item.counts[3]},${item.counts[2]},${item.counts[1]}\n`;
  });

  return csv;
}

const STUDENT_KEY_SEPARATOR = "|||";

function formatUniqueFieldValues(values, fallback = "—") {
  const unique = Array.from(new Set(values.map((v) => String(v || "").trim()).filter(Boolean)));
  return unique.length > 0 ? unique.join(", ") : fallback;
}

function getGradeBadgeClasses(gradeLetter) {
  return (
    {
      "A+": "text-emerald-300 bg-emerald-500/15 border-emerald-500/40",
      A: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
      B: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
      C: "text-indigo-400 bg-indigo-500/10 border-indigo-500/30",
      D: "text-amber-400 bg-amber-500/10 border-amber-500/30",
      E: "text-rose-400 bg-rose-500/10 border-rose-500/30",
    }[gradeLetter] || "text-slate-300 bg-slate-700/30 border-slate-600/30"
  );
}

/**
 * Group evaluation records strictly by (Student_ID, School_Name) so students
 * with identical names at different schools stay distinct.
 */
export function buildStudentGroups(records) {
  if (!records || records.length === 0) return [];

  const map = new Map();
  records.forEach((r) => {
    const key = `${r.id}${STUDENT_KEY_SEPARATOR}${r.school}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        id: r.id,
        schoolName: r.school,
        zoneName: r.zoneName || "Central Zone",
        records: [],
      });
    }
    map.get(key).records.push(r);
  });

  return Array.from(map.values()).map((group) => {
    const numRecords = group.records.filter((r) => !r.isSpecialExamStatus && r.marks !== null && r.likertScore !== null);
    const totalSubjects = group.records.length;
    const totalMarks = numRecords.reduce((acc, r) => acc + (Number(r.marks) || 0), 0);
    const averageMarks = numRecords.length > 0 ? totalMarks / numRecords.length : 0;
    const totalLikert = numRecords.reduce((acc, r) => acc + (Number(r.likertScore) || 0), 0);
    const meanLikert = numRecords.length > 0 ? totalLikert / numRecords.length : 0;

    const meaningfulCats = Array.from(
      new Set(
        group.records
          .map((r) => r.classCategory)
          .filter((c) => c && c !== "Unspecified")
      )
    );
    const classCategoryDisplay = meaningfulCats.length > 0 ? meaningfulCats.join(" / ") : "Unspecified";
    const hasCategory = meaningfulCats.length > 0;

    const subjectNames = Array.from(new Set(group.records.map((r) => r.subject || "General")));
    const subjectCountLabel = `${totalSubjects} Subject${totalSubjects !== 1 ? "s" : ""}`;
    const metaLabel = hasCategory
      ? `${classCategoryDisplay} • ${subjectCountLabel}`
      : subjectCountLabel;

    return {
      ...group,
      totalSubjects,
      averageMarks,
      meanLikert,
      classCategoryDisplay,
      hasCategory,
      subjectNames,
      optionLabel: `${group.id} — ${group.schoolName} (${metaLabel})`,
      grade: formatUniqueFieldValues(group.records.map((r) => r.grade)),
      className: formatUniqueFieldValues(group.records.map((r) => r.class || r.classVal)),
      zoneName: formatUniqueFieldValues(group.records.map((r) => r.zoneName || "Central Zone")),
    };
  });
}

/**
 * Build consolidated report data and school/cohort benchmark comparisons
 * for a single grouped student entry.
 */
export function buildIndividualStudentReport(selectedStudent, records) {
  if (!selectedStudent || !records || records.length === 0) return null;

  const cohortBySubject = new Map();
  const schoolBySubject = new Map();

  records.forEach((r) => {
    if (r.isSpecialExamStatus || r.marks === null) return;
    const subj = r.subject || "General";
    const cEntry = cohortBySubject.get(subj) || { sum: 0, count: 0 };
    cEntry.sum += Number(r.marks) || 0;
    cEntry.count += 1;
    cohortBySubject.set(subj, cEntry);

    const sKey = `${r.school}${STUDENT_KEY_SEPARATOR}${subj}`;
    const sEntry = schoolBySubject.get(sKey) || { sum: 0, count: 0 };
    sEntry.sum += Number(r.marks) || 0;
    sEntry.count += 1;
    schoolBySubject.set(sKey, sEntry);
  });

  const subjectRows = selectedStudent.records.map((r, idx) => {
    const subject = r.subject || "General";
    const isSpecial = Boolean(r.isSpecialExamStatus || r.marks === null);
    const marks = isSpecial ? null : Number(r.marks) || 0;
    const cohortEntry = cohortBySubject.get(subject);
    const schoolEntry = schoolBySubject.get(
      `${selectedStudent.schoolName}${STUDENT_KEY_SEPARATOR}${subject}`
    );

    const cohortMean = cohortEntry && cohortEntry.count > 0 ? cohortEntry.sum / cohortEntry.count : (marks ?? 0);
    const schoolMean = schoolEntry && schoolEntry.count > 0 ? schoolEntry.sum / schoolEntry.count : (marks ?? 0);
    const diffFromSchool = isSpecial ? null : marks - schoolMean;
    const diffFromCohort = isSpecial ? null : marks - cohortMean;
    const passed = isSpecial ? false : marks >= 40;
    const gceGrade = getGceGradeForRecord(r);

    return {
      rowKey: `${r.id}-${subject}-${idx}`,
      subject,
      classCategory: r.classCategory || "Unspecified",
      examCategory: r.examCategory || resolveExamCategory(r),
      grade: r.grade || "Grade 10",
      className: r.class || r.classVal || "Class A",
      marks: isSpecial ? null : Math.round(marks * 100) / 100,
      examStatus: r.examStatus || null,
      isSpecialExamStatus: isSpecial,
      likertScore: r.likertScore,
      likertLabel: r.likertLabel,
      color: r.color,
      badgeBg: r.badgeBg,
      passed,
      gceGrade,
      schoolMean: Math.round(schoolMean * 10) / 10,
      cohortMean: Math.round(cohortMean * 10) / 10,
      diffFromSchool: diffFromSchool === null ? null : Math.round(diffFromSchool * 10) / 10,
      diffFromCohort: diffFromCohort === null ? null : Math.round(diffFromCohort * 10) / 10,
    };
  });

  subjectRows.sort((a, b) => a.subject.localeCompare(b.subject));

  const numericRows = subjectRows.filter((r) => !r.isSpecialExamStatus && r.marks !== null);
  const totalSubjects = subjectRows.length;
  const averageMarks =
    numericRows.length > 0
      ? numericRows.reduce((acc, r) => acc + r.marks, 0) / numericRows.length
      : 0;
  const meanLikert =
    numericRows.length > 0
      ? numericRows.reduce((acc, r) => acc + r.likertScore, 0) / numericRows.length
      : 0;
  const passedCount = numericRows.filter((r) => r.passed).length;
  const passRate = numericRows.length > 0 ? (passedCount / numericRows.length) * 100 : 0;
  const grade = getSchoolGrade(meanLikert);
  const overallTier = getClassInterpretation(meanLikert);
  const avgLikertDetail = getLikertDetail(averageMarks);

  const olRecords = selectedStudent.records.filter((r) => resolveExamCategory(r) === "O/L Classes");
  const alRecords = selectedStudent.records.filter((r) => resolveExamCategory(r) === "A/L Classes");
  const olExamSummary = olRecords.length > 0 ? evaluateStudentExamResult(olRecords, "O/L Classes") : null;
  const alExamSummary = alRecords.length > 0 ? evaluateStudentExamResult(alRecords, "A/L Classes") : null;
  const primaryExamSummary =
    olExamSummary && !alExamSummary
      ? olExamSummary
      : alExamSummary && !olExamSummary
        ? alExamSummary
        : olExamSummary || alExamSummary || null;

  const chartData = numericRows.map((row) => ({
    subject: row.subject,
    studentMarks: row.marks,
    schoolMean: row.schoolMean,
    cohortMean: row.cohortMean,
  }));

  return {
    studentProfile: {
      id: selectedStudent.id,
      schoolName: selectedStudent.schoolName,
      zoneName: selectedStudent.zoneName,
      classCategory: selectedStudent.classCategoryDisplay,
      hasCategory: selectedStudent.hasCategory,
      grade: selectedStudent.grade,
      className: selectedStudent.className,
    },
    summary: {
      totalSubjects,
      averageMarks: Math.round(averageMarks * 10) / 10,
      meanLikert: Math.round(meanLikert * 100) / 100,
      passedCount,
      passRate: Math.round(passRate * 10) / 10,
      grade,
      gradeBadge: getGradeBadgeClasses(grade),
      overallTier,
      tierBadgeBg: avgLikertDetail.badgeBg,
      tierColor: avgLikertDetail.color,
    },
    examSummary: primaryExamSummary,
    olExamSummary,
    alExamSummary,
    subjectRows,
    chartData,
  };
}
