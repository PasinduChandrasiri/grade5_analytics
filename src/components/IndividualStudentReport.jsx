"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from "recharts";
import {
  GraduationCap,
  Download,
  Loader2,
  Search,
  X,
  Building2,
  MapPin,
  Layers,
  CheckCircle2,
  XCircle,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  BookOpen,
} from "lucide-react";
import {
  getLikertDetail,
  getSchoolGrade,
  getClassInterpretation,
} from "@/lib/likertEngine";
import { exportIndividualStudentPdf } from "@/lib/pdfExport";

const STUDENT_KEY_SEP = "|||";

function makeStudentKey(id, school) {
  return `${id}${STUDENT_KEY_SEP}${school}`;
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

function formatUniqueValues(values, fallback = "—") {
  const unique = Array.from(new Set(values.map((v) => String(v || "").trim()).filter(Boolean)));
  return unique.length > 0 ? unique.join(", ") : fallback;
}

const ComparisonTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg bg-slate-900 border border-slate-700 p-3 shadow-xl text-xs space-y-1.5 z-50">
        <div className="font-bold text-slate-100 border-b border-slate-800 pb-1">{label}</div>
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}:
            </span>
            <strong className="font-mono text-slate-100">
              {Number(entry.value).toFixed(1)}%
            </strong>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function IndividualStudentReport({ records, fileName }) {
  const [selectedSchool, setSelectedSchool] = useState("all");
  const [selectedStudentKey, setSelectedStudentKey] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [multiSubjectOnly, setMultiSubjectOnly] = useState(false);
  const [sortBy, setSortBy] = useState("subjects"); // "subjects" | "name" | "average"
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const hasClassCategory = useMemo(() => {
    if (!records) return false;
    return records.some((r) => r.classCategory && r.classCategory !== "Unspecified");
  }, [records]);

  const uniqueSchools = useMemo(() => {
    if (!records) return [];
    return Array.from(new Set(records.map((r) => r.school))).filter(Boolean).sort();
  }, [records]);

  // Precompute cohort & school subject means for fast benchmark comparisons
  const benchmarkMaps = useMemo(() => {
    const cohortBySubject = new Map();
    const schoolBySubject = new Map();

    (records || []).forEach((r) => {
      const subj = r.subject || "General";
      const cEntry = cohortBySubject.get(subj) || { sum: 0, count: 0 };
      cEntry.sum += Number(r.marks) || 0;
      cEntry.count += 1;
      cohortBySubject.set(subj, cEntry);

      const sKey = `${r.school}${STUDENT_KEY_SEP}${subj}`;
      const sEntry = schoolBySubject.get(sKey) || { sum: 0, count: 0 };
      sEntry.sum += Number(r.marks) || 0;
      sEntry.count += 1;
      schoolBySubject.set(sKey, sEntry);
    });

    return { cohortBySubject, schoolBySubject };
  }, [records]);

  // Group records strictly by (Student_ID, School_Name)
  const groupedStudents = useMemo(() => {
    if (!records || records.length === 0) return [];

    const map = new Map();
    records.forEach((r) => {
      const key = makeStudentKey(r.id, r.school);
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
      const totalSubjects = group.records.length;
      const totalMarks = group.records.reduce((acc, r) => acc + (Number(r.marks) || 0), 0);
      const averageMarks = totalSubjects > 0 ? totalMarks / totalSubjects : 0;
      const totalLikert = group.records.reduce((acc, r) => acc + (Number(r.likertScore) || 0), 0);
      const meanLikert = totalSubjects > 0 ? totalLikert / totalSubjects : 0;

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
        grade: formatUniqueValues(group.records.map((r) => r.grade)),
        className: formatUniqueValues(group.records.map((r) => r.class || r.classVal)),
        zoneName: formatUniqueValues(group.records.map((r) => r.zoneName || "Central Zone")),
      };
    });
  }, [records]);

  const multiSubjectCount = useMemo(
    () => groupedStudents.filter((s) => s.totalSubjects > 1).length,
    [groupedStudents]
  );

  // Filter & sort students for dropdown
  const filteredStudentOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return groupedStudents
      .filter((s) => {
        const matchSchool = selectedSchool === "all" || s.schoolName === selectedSchool;
        const matchMulti = !multiSubjectOnly || s.totalSubjects > 1;
        const matchSearch =
          !q ||
          s.id.toLowerCase().includes(q) ||
          s.schoolName.toLowerCase().includes(q) ||
          s.classCategoryDisplay.toLowerCase().includes(q) ||
          s.subjectNames.some((sub) => sub.toLowerCase().includes(q)) ||
          s.optionLabel.toLowerCase().includes(q);
        return matchSchool && matchMulti && matchSearch;
      })
      .sort((a, b) => {
        if (sortBy === "subjects") {
          if (b.totalSubjects !== a.totalSubjects) return b.totalSubjects - a.totalSubjects;
          return a.id.localeCompare(b.id);
        }
        if (sortBy === "average") {
          if (b.averageMarks !== a.averageMarks) return b.averageMarks - a.averageMarks;
          return a.id.localeCompare(b.id);
        }
        const byId = a.id.localeCompare(b.id);
        return byId !== 0 ? byId : a.schoolName.localeCompare(b.schoolName);
      });
  }, [groupedStudents, selectedSchool, multiSubjectOnly, searchQuery, sortBy]);

  // Derived active student (stays safe when filters change without needing useEffect setState)
  const selectedStudent = useMemo(() => {
    if (!selectedStudentKey) return null;
    const found = groupedStudents.find((s) => s.key === selectedStudentKey);
    if (!found) return null;
    if (selectedSchool !== "all" && found.schoolName !== selectedSchool) return null;
    return found;
  }, [groupedStudents, selectedStudentKey, selectedSchool]);

  // Quick pick multi-subject students for empty state
  const quickPickStudents = useMemo(() => {
    return groupedStudents
      .filter((s) => selectedSchool === "all" || s.schoolName === selectedSchool)
      .sort((a, b) => b.totalSubjects - a.totalSubjects || b.averageMarks - a.averageMarks)
      .slice(0, 5);
  }, [groupedStudents, selectedSchool]);

  // Detailed summary and subject breakdown rows for the selected student
  const reportData = useMemo(() => {
    if (!selectedStudent) return null;

    const subjectRows = selectedStudent.records.map((r, idx) => {
      const subject = r.subject || "General";
      const marks = Number(r.marks) || 0;
      const cohortEntry = benchmarkMaps.cohortBySubject.get(subject);
      const schoolEntry = benchmarkMaps.schoolBySubject.get(
        `${selectedStudent.schoolName}${STUDENT_KEY_SEP}${subject}`
      );

      const cohortMean = cohortEntry && cohortEntry.count > 0 ? cohortEntry.sum / cohortEntry.count : marks;
      const schoolMean = schoolEntry && schoolEntry.count > 0 ? schoolEntry.sum / schoolEntry.count : marks;
      const diffFromSchool = marks - schoolMean;
      const diffFromCohort = marks - cohortMean;
      const passed = marks >= 40;

      return {
        rowKey: `${r.id}-${subject}-${idx}`,
        subject,
        classCategory: r.classCategory || "Unspecified",
        grade: r.grade || "Grade 10",
        className: r.class || r.classVal || "Class A",
        marks: Math.round(marks * 100) / 100,
        likertScore: r.likertScore,
        likertLabel: r.likertLabel,
        color: r.color,
        badgeBg: r.badgeBg,
        passed,
        schoolMean: Math.round(schoolMean * 10) / 10,
        cohortMean: Math.round(cohortMean * 10) / 10,
        diffFromSchool: Math.round(diffFromSchool * 10) / 10,
        diffFromCohort: Math.round(diffFromCohort * 10) / 10,
      };
    });

    subjectRows.sort((a, b) => a.subject.localeCompare(b.subject));

    const totalSubjects = subjectRows.length;
    const averageMarks =
      totalSubjects > 0 ? subjectRows.reduce((acc, r) => acc + r.marks, 0) / totalSubjects : 0;
    const meanLikert =
      totalSubjects > 0 ? subjectRows.reduce((acc, r) => acc + r.likertScore, 0) / totalSubjects : 0;
    const passedCount = subjectRows.filter((r) => r.passed).length;
    const passRate = totalSubjects > 0 ? (passedCount / totalSubjects) * 100 : 0;
    const grade = getSchoolGrade(meanLikert);
    const overallTier = getClassInterpretation(meanLikert);
    const avgLikertDetail = getLikertDetail(averageMarks);

    const chartData = subjectRows.map((row) => ({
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
      subjectRows,
      chartData,
    };
  }, [selectedStudent, benchmarkMaps]);

  const handleSelectStudent = (student) => {
    setSelectedStudentKey(student.key);
    setSearchQuery("");
    setIsDropdownOpen(false);
  };

  const handleClearStudent = () => {
    setSelectedStudentKey("");
    setSearchQuery("");
  };

  const handleSchoolChange = (value) => {
    setSelectedSchool(value);
    if (value !== "all" && selectedStudent && selectedStudent.schoolName !== value) {
      setSelectedStudentKey("");
    }
  };

  const handleExportPdf = async () => {
    if (!reportData) return;
    try {
      setIsExporting(true);
      await exportIndividualStudentPdf({
        studentProfile: reportData.studentProfile,
        summary: reportData.summary,
        subjectRows: reportData.subjectRows,
        fileName,
        chartElementId: "individual-student-chart-container",
      });
    } catch (error) {
      console.error("Failed to export Individual Student PDF:", error);
    } finally {
      setIsExporting(false);
    }
  };

  if (!records || records.length === 0) return null;

  return (
    <section
      id="individual-student-report-section"
      aria-labelledby="individual-student-report-heading"
      className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-6 shadow-xl space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <GraduationCap className="w-5 h-5 text-cyan-400 shrink-0" />
            <h3
              id="individual-student-report-heading"
              className="text-base sm:text-lg font-bold text-slate-100"
            >
              Individual Student Performance Report
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-indigo-950/80 border border-indigo-800/60 text-indigo-300 text-[11px] font-semibold">
              {groupedStudents.length} Student{groupedStudents.length !== 1 ? "s" : ""}
            </span>
            {multiSubjectCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-800/60 text-emerald-300 text-[11px] font-semibold">
                {multiSubjectCount} Multi-Subject
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Select a student (grouped by ID and school) to preview their consolidated multi-subject marks, Likert tiers, benchmark comparison, and download an official PDF report.
          </p>
        </div>

        <button
          id="export-individual-student-pdf-btn"
          onClick={handleExportPdf}
          disabled={!reportData || isExporting}
          className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-950 hover:bg-slate-800 text-cyan-300 hover:text-cyan-200 border border-slate-800 hover:border-cyan-500/50 shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          title={
            reportData
              ? `Download PDF report for ${reportData.studentProfile.id}`
              : "Select a student first to download their PDF report"
          }
          aria-label="Download Individual Student Report as PDF"
        >
          {isExporting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
              <span>Generating PDF...</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Download PDF</span>
            </>
          )}
        </button>
      </div>

      {/* Selection Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
        {/* School Filter */}
        <div className="lg:col-span-3">
          <label
            htmlFor="student-report-school-select"
            className="block text-[11px] font-medium text-slate-400 mb-1"
          >
            School Filter
          </label>
          <select
            id="student-report-school-select"
            value={selectedSchool}
            onChange={(e) => handleSchoolChange(e.target.value)}
            aria-label="Filter student selector by school"
            className="w-full py-2 px-3 text-xs font-semibold rounded-lg bg-slate-950 border border-slate-800 text-cyan-300 focus:outline-none focus:border-cyan-500 transition-colors"
          >
            <option value="all">All Schools ({uniqueSchools.length})</option>
            {uniqueSchools.map((school) => (
              <option key={school} value={school}>
                {school}
              </option>
            ))}
          </select>
        </div>

        {/* Searchable Student Selector */}
        <div className="lg:col-span-5 relative" ref={dropdownRef}>
          <label
            htmlFor="student-report-search-input"
            className="block text-[11px] font-medium text-slate-400 mb-1"
          >
            Select Student (Student_ID)
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="student-report-search-input"
              type="text"
              value={isDropdownOpen ? searchQuery : selectedStudent ? selectedStudent.optionLabel : searchQuery}
              placeholder="Search & select student ID, name, or school..."
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsDropdownOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setIsDropdownOpen(false);
              }}
              role="combobox"
              aria-controls="student-report-listbox"
              aria-label="Search and select student for individual report"
              aria-expanded={isDropdownOpen}
              aria-haspopup="listbox"
              autoComplete="off"
              className="w-full pl-8 pr-14 py-2 text-xs font-semibold rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {(selectedStudent || searchQuery) && (
                <button
                  type="button"
                  onClick={handleClearStudent}
                  aria-label="Clear selected student"
                  className="p-0.5 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                aria-label="Toggle student dropdown list"
                className="p-0.5 rounded text-slate-400 hover:text-slate-200 transition-colors"
              >
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>
          </div>

          {isDropdownOpen && (
            <ul
              id="student-report-listbox"
              role="listbox"
              aria-label="Available students"
              className="absolute z-40 mt-1.5 w-full max-h-64 overflow-y-auto rounded-xl bg-slate-950 border border-slate-700 shadow-2xl divide-y divide-slate-800/80"
            >
              {filteredStudentOptions.length > 0 ? (
                filteredStudentOptions.map((student) => {
                  const isActive = selectedStudent?.key === student.key;
                  return (
                    <li key={student.key} role="option" aria-selected={isActive}>
                      <button
                        type="button"
                        onClick={() => handleSelectStudent(student)}
                        className={`w-full text-left px-3 py-2.5 text-xs transition-colors flex items-center justify-between gap-2 ${
                          isActive
                            ? "bg-cyan-950/60 text-cyan-200"
                            : "text-slate-200 hover:bg-slate-900"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{student.optionLabel}</div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">
                            {student.grade} &bull; {student.className} &bull; Avg:{" "}
                            <span className="font-mono text-cyan-300">
                              {student.averageMarks.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                            student.totalSubjects > 1
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                              : "bg-slate-800 text-slate-300 border-slate-700"
                          }`}
                        >
                          {student.totalSubjects} subj
                        </span>
                      </button>
                    </li>
                  );
                })
              ) : (
                <li className="px-3 py-4 text-center text-xs text-slate-500">
                  No students match your search criteria.
                </li>
              )}
            </ul>
          )}
        </div>

        {/* Sort Control */}
        <div className="lg:col-span-2">
          <label
            htmlFor="student-report-sort-select"
            className="block text-[11px] font-medium text-slate-400 mb-1"
          >
            Sort List
          </label>
          <select
            id="student-report-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort student list"
            className="w-full py-2 px-2.5 text-xs font-semibold rounded-lg bg-slate-950 border border-slate-800 text-indigo-300 focus:outline-none focus:border-indigo-500 transition-colors"
          >
            <option value="subjects">Most Subjects</option>
            <option value="name">Student ID (A–Z)</option>
            <option value="average">Highest Avg (%)</option>
          </select>
        </div>

        {/* Multi-Subject Toggle */}
        <div className="lg:col-span-2">
          <button
            type="button"
            id="toggle-multi-subject-only-btn"
            aria-pressed={multiSubjectOnly}
            onClick={() => setMultiSubjectOnly((prev) => !prev)}
            className={`w-full py-2 px-2.5 text-xs font-semibold rounded-lg border transition-all flex items-center justify-center gap-1.5 ${
              multiSubjectOnly
                ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300 shadow-sm shadow-emerald-950"
                : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Multi-Subject ({multiSubjectCount})</span>
          </button>
        </div>
      </div>

      {/* Empty State or Selected Student Report Preview */}
      {!reportData ? (
        <div className="rounded-xl bg-slate-950/60 border border-dashed border-slate-800 p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto">
            <GraduationCap className="w-6 h-6 text-cyan-400/80" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-slate-200">
              Select a Student to Preview Their Consolidated Report
            </h4>
            <p className="text-xs text-slate-400 max-w-lg mx-auto">
              Use the searchable student selector above to view subject-wise marks, 5-point Likert ratings, school and cohort benchmark comparisons, and export an individual PDF report.
            </p>
          </div>
          {quickPickStudents.length > 0 && (
            <div className="space-y-2 pt-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                Quick Select Students
              </span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {quickPickStudents.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => handleSelectStudent(s)}
                    className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-slate-200 hover:text-cyan-200 transition-all"
                  >
                    {s.optionLabel}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5 pt-1">
          {/* Student Profile Header */}
          <div className="rounded-xl bg-slate-950/90 border border-indigo-500/25 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5 text-cyan-300" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-base sm:text-lg font-extrabold text-slate-100 tracking-tight">
                    {reportData.studentProfile.id}
                  </h4>
                  {reportData.studentProfile.hasCategory && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-semibold">
                      {reportData.studentProfile.classCategory}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${reportData.summary.gradeBadge}`}
                  >
                    Grade {reportData.summary.grade}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <strong className="text-slate-200">{reportData.studentProfile.schoolName}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    {reportData.studentProfile.zoneName}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    {reportData.studentProfile.grade} &bull; {reportData.studentProfile.className}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${reportData.summary.tierBadgeBg}`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: reportData.summary.tierColor }}
                />
                {reportData.summary.overallTier}
              </span>
            </div>
          </div>

          {/* Overall Student KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Subjects Evaluated
              </span>
              <div className="text-xl font-black text-indigo-300 font-mono">
                {reportData.summary.totalSubjects}
              </div>
              <span className="text-[10px] text-slate-500 block">
                {reportData.summary.totalSubjects > 1 ? "Multi-subject record" : "Single subject record"}
              </span>
            </div>

            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Average Marks
              </span>
              <div className="text-xl font-black text-cyan-400 font-mono">
                {reportData.summary.averageMarks.toFixed(1)}%
              </div>
              <span className="text-[10px] text-slate-500 block">Across evaluated subjects</span>
            </div>

            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Likert Mean
              </span>
              <div className="text-xl font-black text-emerald-400 font-mono">
                {reportData.summary.meanLikert.toFixed(2)}{" "}
                <span className="text-xs font-normal text-slate-400">/ 5.00</span>
              </div>
              <span className="text-[10px] text-slate-500 block">
                Assigned Grade {reportData.summary.grade}
              </span>
            </div>

            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Performance Tier
              </span>
              <div className="pt-0.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${reportData.summary.tierBadgeBg}`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: reportData.summary.tierColor }}
                  />
                  {reportData.summary.overallTier}
                </span>
              </div>
              <span className="text-[10px] text-slate-500 block">Overall standing</span>
            </div>

            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Pass Rate (&ge;40%)
              </span>
              <div className="text-xl font-black text-amber-300 font-mono">
                {reportData.summary.passRate.toFixed(1)}%
              </div>
              <span className="text-[10px] text-slate-500 block">
                {reportData.summary.passedCount} of {reportData.summary.totalSubjects} passed
              </span>
            </div>
          </div>

          {/* Visual Benchmark Comparison Chart */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Subject Marks vs. School &amp; Cohort Benchmarks (%)
            </h4>
            <div
              id="individual-student-chart-container"
              className="h-56 sm:h-64 w-full p-2 bg-slate-950/40 rounded-xl border border-slate-800/80"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={reportData.chartData}
                  margin={{ top: 16, right: 12, left: -18, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="subject"
                    stroke="#94a3b8"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    domain={[0, 100]}
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    content={<ComparisonTooltip />}
                    cursor={{ fill: "rgba(255,255,255,0.03)" }}
                  />
                  <Legend wrapperStyle={{ paddingTop: "6px", fontSize: "11px" }} />
                  <ReferenceLine
                    y={40}
                    stroke="#ef4444"
                    strokeDasharray="4 4"
                    label={{
                      value: "Pass (40%)",
                      fill: "#f87171",
                      position: "insideTopRight",
                      fontSize: 10,
                    }}
                  />
                  <Bar
                    dataKey="studentMarks"
                    name={`${reportData.studentProfile.id} Marks (%)`}
                    fill="#06b6d4"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="schoolMean"
                    name="School Mean (%)"
                    fill="#10b981"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="cohortMean"
                    name="Cohort Mean (%)"
                    fill="#6366f1"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Subject-Wise Breakdown Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Subject-Wise Breakdown Table
            </h4>
            <div className="overflow-x-auto rounded-xl border border-slate-800 -mx-1 sm:mx-0">
              <table className="w-full text-left text-xs text-slate-300 min-w-[820px]">
                <thead className="bg-slate-950 text-slate-400 font-semibold uppercase tracking-wider text-[11px] border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3 sm:px-4">Subject</th>
                    {hasClassCategory && <th className="py-2.5 px-3 sm:px-4">Category</th>}
                    <th className="py-2.5 px-3 sm:px-4">Grade</th>
                    <th className="py-2.5 px-3 sm:px-4">Class</th>
                    <th className="py-2.5 px-3 sm:px-4">Marks (%)</th>
                    <th className="py-2.5 px-3 sm:px-4">Likert</th>
                    <th className="py-2.5 px-3 sm:px-4">Performance Tier</th>
                    <th className="py-2.5 px-3 sm:px-4">Status</th>
                    <th className="py-2.5 px-3 sm:px-4">vs School Mean</th>
                    <th className="py-2.5 px-3 sm:px-4">vs Cohort Mean</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {reportData.subjectRows.map((row) => {
                    const aboveSchool = row.diffFromSchool >= 0;
                    const aboveCohort = row.diffFromCohort >= 0;
                    return (
                      <tr key={row.rowKey} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-2.5 px-3 sm:px-4">
                          <span className="inline-block px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 font-semibold text-[11px]">
                            {row.subject}
                          </span>
                        </td>
                        {hasClassCategory && (
                          <td className="py-2.5 px-3 sm:px-4">
                            <span className="inline-block px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-medium text-[10px] whitespace-nowrap">
                              {row.classCategory}
                            </span>
                          </td>
                        )}
                        <td className="py-2.5 px-3 sm:px-4 text-slate-300 font-medium whitespace-nowrap">
                          {row.grade}
                        </td>
                        <td className="py-2.5 px-3 sm:px-4 text-slate-400 font-mono whitespace-nowrap">
                          {row.className}
                        </td>
                        <td className="py-2.5 px-3 sm:px-4 font-mono font-bold text-slate-100">
                          {row.marks.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 sm:px-4">
                          <span
                            className="inline-flex items-center justify-center w-6 h-6 rounded-lg font-black text-xs border"
                            style={{
                              backgroundColor: `${row.color}18`,
                              color: row.color,
                              borderColor: `${row.color}45`,
                            }}
                          >
                            {row.likertScore}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 sm:px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${row.badgeBg}`}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: row.color }}
                            />
                            {row.likertLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 sm:px-4">
                          {row.passed ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              Pass
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-400 font-semibold text-[11px]">
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              Fail
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 sm:px-4 font-mono whitespace-nowrap">
                          <div className="text-[11px] text-slate-400">
                            Avg: {row.schoolMean.toFixed(1)}%
                          </div>
                          <div
                            className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                              aboveSchool ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {aboveSchool ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : (
                              <TrendingDown className="w-3 h-3" />
                            )}
                            {aboveSchool
                              ? `+${row.diffFromSchool.toFixed(1)}%`
                              : `${row.diffFromSchool.toFixed(1)}%`}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 sm:px-4 font-mono whitespace-nowrap">
                          <div className="text-[11px] text-slate-400">
                            Avg: {row.cohortMean.toFixed(1)}%
                          </div>
                          <div
                            className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                              aboveCohort ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {aboveCohort ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : (
                              <TrendingDown className="w-3 h-3" />
                            )}
                            {aboveCohort
                              ? `+${row.diffFromCohort.toFixed(1)}%`
                              : `${row.diffFromCohort.toFixed(1)}%`}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
