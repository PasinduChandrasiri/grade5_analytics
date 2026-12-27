"use client";

import React, { useState, useMemo } from "react";
import { Download, FileBarChart, FileText, BarChart3, MapPin, Users, GraduationCap, Loader2, AlertCircle } from "lucide-react";
import {
  generateSchoolComparisonCsv,
  aggregateEvaluationData,
  buildStudentGroups,
  buildIndividualStudentReport,
} from "@/lib/likertEngine";
import { downloadCsvFile } from "@/lib/sampleData";
import {
  exportLikertDistributionPdf,
  exportSchoolComparisonPdf,
  exportStudentRegisterPdf,
  exportIndividualStudentPdf,
} from "@/lib/pdfExport";

export default function ExportControls({
  records,
  stats,
  fileName,
  filterContext = {},
  selectedStudentKey = "",
  onSelectStudentKey,
}) {
  const [exportingType, setExportingType] = useState(null);
  const [exportNotice, setExportNotice] = useState(null);

  const groupedStudents = useMemo(() => {
    const groups = buildStudentGroups(records || []);
    return groups.sort(
      (a, b) => b.totalSubjects - a.totalSubjects || a.id.localeCompare(b.id)
    );
  }, [records]);

  const selectedStudent = useMemo(() => {
    if (!selectedStudentKey) return null;
    return groupedStudents.find((s) => s.key === selectedStudentKey) || null;
  }, [groupedStudents, selectedStudentKey]);

  const studentReportData = useMemo(
    () => buildIndividualStudentReport(selectedStudent, records || []),
    [selectedStudent, records]
  );

  if (!records || records.length === 0) return null;

  const currentStats = stats || aggregateEvaluationData(records);

  const activeFilters = [];
  if (filterContext.classCategory && filterContext.classCategory !== "all") activeFilters.push(`Category: ${filterContext.classCategory}`);
  if (filterContext.subject && filterContext.subject !== "all") activeFilters.push(`Subject: ${filterContext.subject}`);
  if (filterContext.grade && filterContext.grade !== "all") activeFilters.push(`Grade: ${filterContext.grade}`);
  if (filterContext.classVal && filterContext.classVal !== "all") activeFilters.push(`Class: ${filterContext.classVal}`);
  const filterSummary = activeFilters.length > 0 ? activeFilters.join(" | ") : "All Evaluated Students";

  // 1. Likert Distribution PDF
  const handleDownloadLikertPdf = async () => {
    try {
      setExportingType("likert-pdf");
      await exportLikertDistributionPdf({
        distribution: currentStats?.distribution,
        stats: currentStats,
        fileName,
        chartElementId: "likert-distribution-chart-container",
        filterContext,
      });
    } catch (err) {
      console.error("Failed to export Likert Distribution PDF:", err);
    } finally {
      setExportingType(null);
    }
  };

  // 2. Zone & School Comparison PDF
  const handleDownloadSchoolPdf = async () => {
    try {
      setExportingType("school-pdf");
      await exportSchoolComparisonPdf({
        schoolBreakdown: currentStats?.schoolBreakdown,
        zoneBreakdown: currentStats?.zoneBreakdown,
        stats: currentStats,
        fileName,
        chartElementId: "school-comparison-chart-container",
        filterContext,
      });
    } catch (err) {
      console.error("Failed to export School Comparison PDF:", err);
    } finally {
      setExportingType(null);
    }
  };

  // 3. Student Evaluation Register PDF
  const handleDownloadRegisterPdf = async () => {
    try {
      setExportingType("register-pdf");
      await exportStudentRegisterPdf({
        records,
        fileName,
        stats: currentStats,
        filterSummary,
        filterContext,
      });
    } catch (err) {
      console.error("Failed to export Student Register PDF:", err);
    } finally {
      setExportingType(null);
    }
  };

  // 4. Individual Student Performance Report PDF
  const handleDownloadStudentPdf = async () => {
    if (!studentReportData) {
      setExportNotice("Select a student in Part 4 to download the Individual Student Report PDF.");
      document.getElementById("individual-student-report-section")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    try {
      setExportNotice(null);
      setExportingType("student-pdf");
      await exportIndividualStudentPdf({
        studentProfile: studentReportData.studentProfile,
        summary: studentReportData.summary,
        subjectRows: studentReportData.subjectRows,
        examSummary: studentReportData.examSummary,
        olExamSummary: studentReportData.olExamSummary,
        alExamSummary: studentReportData.alExamSummary,
        fileName,
        chartElementId: "individual-student-chart-container",
      });
    } catch (err) {
      console.error("Failed to export Individual Student PDF:", err);
    } finally {
      setExportingType(null);
    }
  };

  // 5. Download All 4 PDFs sequentially
  const handleDownloadAllPdfs = async () => {
    try {
      setExportNotice(null);
      setExportingType("all-pdfs");
      await exportLikertDistributionPdf({
        distribution: currentStats?.distribution,
        stats: currentStats,
        fileName,
        chartElementId: "likert-distribution-chart-container",
        filterContext,
      });
      await new Promise((resolve) => setTimeout(resolve, 600));
      await exportSchoolComparisonPdf({
        schoolBreakdown: currentStats?.schoolBreakdown,
        zoneBreakdown: currentStats?.zoneBreakdown,
        stats: currentStats,
        fileName,
        chartElementId: "school-comparison-chart-container",
        filterContext,
      });
      await new Promise((resolve) => setTimeout(resolve, 600));
      await exportStudentRegisterPdf({
        records,
        fileName,
        stats: currentStats,
        filterSummary,
        filterContext,
      });
      if (studentReportData) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        await exportIndividualStudentPdf({
          studentProfile: studentReportData.studentProfile,
          summary: studentReportData.summary,
          subjectRows: studentReportData.subjectRows,
          examSummary: studentReportData.examSummary,
          olExamSummary: studentReportData.olExamSummary,
          alExamSummary: studentReportData.alExamSummary,
          fileName,
          chartElementId: "individual-student-chart-container",
        });
      } else {
        setExportNotice("Downloaded 3 cohort PDFs. Select a student in Part 4 below to also export the Individual Student Report PDF.");
      }
    } catch (err) {
      console.error("Failed to batch export all PDFs:", err);
    } finally {
      setExportingType(null);
    }
  };

  const handleDownloadSchoolReport = () => {
    const csvContent = generateSchoolComparisonCsv(records, filterContext);
    const safeSubj = (filterContext.subject || "All_Subjects").replace(/\s+/g, "_");
    const safeGrade = (filterContext.grade || "All_Grades").replace(/\s+/g, "_");
    downloadCsvFile(csvContent, `${safeSubj}_${safeGrade}_School_Comparison.csv`);
  };

  const handleDownloadHtmlReport = () => {
    if (!currentStats) return;

    const subjectStr = filterContext.subject && filterContext.subject !== "all" ? filterContext.subject : "Universal Subjects";
    const gradeStr = filterContext.grade && filterContext.grade !== "all" ? ` - ${filterContext.grade}` : "";

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subjectStr} Likert Performance Report${gradeStr}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #090D16; color: #f8fafc; padding: 1.5rem; }
    h1 { color: #38bdf8; text-align: center; font-size: 1.5rem; }
    .card { background: #0f172a; border: 1px solid #334155; border-radius: 12px; padding: 1rem; margin-bottom: 1.5rem; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.75rem; margin-bottom: 1.5rem; }
    .kpi-box { background: #1e293b; padding: 0.75rem; border-radius: 8px; text-align: center; }
    .kpi-val { font-size: 1.4rem; font-weight: bold; color: #38bdf8; }
    table { width: 100%; border-collapse: collapse; margin-top: 0.5rem; font-size: 0.85rem; }
    th, td { padding: 0.5rem 0.75rem; text-align: left; border-bottom: 1px solid #334155; }
    th { background: #020617; color: #94a3b8; }
    .bar-container { background: #1e293b; border-radius: 4px; overflow: hidden; height: 14px; width: 100%; display: flex; }
    .bar-fill { height: 100%; background: linear-gradient(to right, #06b6d4, #10b981); }
  </style>
</head>
<body>
  <h1>Universal Educational Performance Report: ${subjectStr}${gradeStr}</h1>
  
  <div class="kpi-grid">
    <div class="kpi-box"><div class="kpi-val">${currentStats.meanLikert.toFixed(2)}</div><div>Overall Likert Mean</div></div>
    <div class="kpi-box"><div class="kpi-val">${currentStats.meanMarks.toFixed(1)}%</div><div>Mean Marks</div></div>
    <div class="kpi-box"><div class="kpi-val">${currentStats.interpretation}</div><div>Class Interpretation</div></div>
    <div class="kpi-box"><div class="kpi-val">${currentStats.grade}</div><div>Assigned Grade</div></div>
  </div>

  <div class="card">
    <h2>Likert Category Distribution</h2>
    <div style="overflow-x:auto;">
      <table>
        <thead>
          <tr><th>Likert Score</th><th>Label</th><th>Range</th><th>Count</th><th>Percentage</th><th>Bar Graph</th></tr>
        </thead>
        <tbody>
          ${currentStats.distribution.map(d => `
            <tr>
              <td><strong>Score ${d.score}</strong></td>
              <td>${d.label}</td>
              <td>${d.rangeLabel}</td>
              <td>${d.count}</td>
              <td>${d.percentage}%</td>
              <td style="width:35%;">
                <div class="bar-container">
                  <div class="bar-fill" style="width:${d.percentage}%; background:${d.color};"></div>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  </div>

  ${currentStats.schoolBreakdown && currentStats.schoolBreakdown.length > 0 ? `
  <div class="card">
    <h2>School Comparison Report</h2>
    <div style="overflow-x:auto;">
      <table>
        <thead>
          <tr><th>Rank</th><th>School Name</th><th>Zone</th><th>Likert Mean</th><th>Grade</th><th>Pass Rate</th><th>Likert Bar Graph</th></tr>
        </thead>
        <tbody>
          ${currentStats.schoolBreakdown.map((s, idx) => `
            <tr>
              <td>#${idx + 1}</td>
              <td><strong>${s.schoolName}</strong></td>
              <td>${s.zoneName}</td>
              <td>${s.meanLikert.toFixed(2)}</td>
              <td>Grade ${s.grade.letter}</td>
              <td>${s.passRate.toFixed(1)}%</td>
              <td style="width:30%;">
                <div class="bar-container">
                  <div class="bar-fill" style="width:${(s.meanLikert / 5) * 100}%;"></div>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  </div>
  ` : ''}

</body>
</html>`;

    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "School_Comparison_Visual_Report.html");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-6 shadow-xl space-y-5">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-400 shrink-0" />
            Report Export Center
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Download all 4 evaluation sections separately as professional, publication-ready PDF reports.
          </p>
        </div>

        <button
          id="download-all-pdfs-btn"
          onClick={handleDownloadAllPdfs}
          disabled={exportingType !== null}
          className="flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-all hover:scale-[1.02] active:scale-100 disabled:opacity-50 shrink-0"
        >
          {exportingType === "all-pdfs" ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{studentReportData ? "Generating All 4 PDFs..." : "Generating PDFs..."}</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>Download All 4 Reports (PDF)</span>
            </>
          )}
        </button>
      </div>

      {exportNotice && (
        <div role="status" className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* 4 Separate PDF Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        
        {/* Part 1: Likert Score Frequency Distribution */}
        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 flex flex-col justify-between hover:border-slate-700 transition-all space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <BarChart3 className="w-4 h-4" />
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                Part 1
              </span>
            </div>
            <h4 className="text-sm font-bold text-slate-100">
              Likert Score Frequency Distribution
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              5-point category breakdown, cohort frequencies, percentages, and visual distribution chart.
            </p>
          </div>

          <button
            id="download-likert-pdf-card-btn"
            onClick={handleDownloadLikertPdf}
            disabled={exportingType !== null}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-cyan-300 hover:text-cyan-200 transition-all disabled:opacity-50"
          >
            {exportingType === "likert-pdf" ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>Download Likert PDF</span>
              </>
            )}
          </button>
        </div>

        {/* Part 2: Education Zone & School Comparison */}
        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 flex flex-col justify-between hover:border-slate-700 transition-all space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <MapPin className="w-4 h-4" />
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                Part 2
              </span>
            </div>
            <h4 className="text-sm font-bold text-slate-100">
              Zone & School Comparison
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Education zone benchmarks, comparative school bar chart, rankings, and variance indicators.
            </p>
          </div>

          <button
            id="download-school-pdf-card-btn"
            onClick={handleDownloadSchoolPdf}
            disabled={exportingType !== null}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-indigo-500/50 text-indigo-300 hover:text-indigo-200 transition-all disabled:opacity-50"
          >
            {exportingType === "school-pdf" ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-indigo-400" />
                <span>Download Comparison PDF</span>
              </>
            )}
          </button>
        </div>

        {/* Part 3: Student Evaluation Register */}
        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 flex flex-col justify-between hover:border-slate-700 transition-all space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Users className="w-4 h-4" />
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                Part 3
              </span>
            </div>
            <h4 className="text-sm font-bold text-slate-100">
              Student Evaluation Register
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Multi-page student roster with IDs, schools, marks percentage, Likert score, and performance rating.
            </p>
          </div>

          <button
            id="download-register-pdf-card-btn"
            onClick={handleDownloadRegisterPdf}
            disabled={exportingType !== null}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-emerald-500/50 text-emerald-300 hover:text-emerald-200 transition-all disabled:opacity-50"
          >
            {exportingType === "register-pdf" ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Download Register PDF</span>
              </>
            )}
          </button>
        </div>

        {/* Part 4: Individual Student Performance Report */}
        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 flex flex-col justify-between hover:border-slate-700 transition-all space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <GraduationCap className="w-4 h-4" />
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                Part 4
              </span>
            </div>
            <h4 className="text-sm font-bold text-slate-100">
              Individual Student Report
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Multi-subject profile, Likert tiers, pass rate, and school &amp; cohort benchmark comparison.
            </p>
            {onSelectStudentKey && (
              <select
                id="export-center-student-select"
                value={selectedStudent ? selectedStudent.key : ""}
                onChange={(e) => {
                  onSelectStudentKey(e.target.value);
                  setExportNotice(null);
                }}
                aria-label="Select student for Part 4 PDF export"
                className="w-full py-1.5 px-2 text-[11px] font-medium rounded-lg bg-slate-900 border border-slate-700 text-amber-200 focus:outline-none focus:border-amber-500 transition-colors"
              >
                <option value="">Select student...</option>
                {groupedStudents.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.optionLabel}
                  </option>
                ))}
              </select>
            )}
          </div>

          <button
            id="download-student-pdf-card-btn"
            onClick={handleDownloadStudentPdf}
            disabled={exportingType !== null || !studentReportData}
            title={
              studentReportData
                ? `Download PDF report for ${studentReportData.studentProfile.id}`
                : "Select a student first to download their PDF report"
            }
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-500/50 text-amber-300 hover:text-amber-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {exportingType === "student-pdf" ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>Download Student PDF</span>
              </>
            )}
          </button>
        </div>

      </div>

      {/* Legacy CSV and HTML Exports */}
      <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <span className="text-[11px]">Additional Data Formats:</span>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            id="download-school-comparison-report"
            onClick={handleDownloadSchoolReport}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-slate-100 transition-all"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>School CSV</span>
          </button>
          <button
            onClick={handleDownloadHtmlReport}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-slate-100 transition-all"
          >
            <FileBarChart className="w-3.5 h-3.5 text-slate-400" />
            <span>Interactive HTML</span>
          </button>
        </div>
      </div>

    </div>
  );
}
