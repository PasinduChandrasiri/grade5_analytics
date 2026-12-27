import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";

/**
 * Format current timestamp for reports
 */
function getReportTimestamp() {
  const now = new Date();
  return now.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Draw a standardized, elegant executive header on a PDF page
 */
function drawReportHeader(doc, { title, subtitle, fileName, stats, totalRecords }) {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Top accent bar
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, "F");

  doc.setFillColor(6, 182, 212); // cyan-500 line
  doc.rect(0, 27, pageWidth, 1.5, "F");

  // System Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(6, 182, 212);
  doc.text("UNIVERSAL EDUCATIONAL PERFORMANCE EVALUATOR", 14, 9);

  // Report Section Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(title, 14, 18);

  // Subtitle / Scope
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(subtitle || "Official Performance Evaluation Report", 14, 24);

  // Metadata block (right aligned)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(203, 213, 225); // slate-300
  const dateStr = `Generated: ${getReportTimestamp()}`;
  const fileStr = `Dataset: ${fileName || "Evaluation_Data.csv"}`;
  const countStr = `Total Students: ${totalRecords ?? stats?.sampleSize ?? "N/A"}`;
  
  doc.text(dateStr, pageWidth - 14, 9, { align: "right" });
  doc.text(fileStr, pageWidth - 14, 15, { align: "right" });
  doc.text(countStr, pageWidth - 14, 21, { align: "right" });
}

/**
 * Add running page numbers and confidentiality footer on every page
 */
function addPageFooters(doc) {
  const pageCount = doc.internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.5);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(
      "Universal Educational Performance Evaluator • Confidential Educational Record",
      14,
      pageHeight - 7
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 7, { align: "right" });
  }
}

/**
 * Helper to capture a DOM element as PNG data URL
 */
async function captureElementImage(elementId) {
  if (typeof window === "undefined" || !elementId) return null;
  const element = document.getElementById(elementId);
  if (!element) return null;

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#090d16",
    });
    return canvas.toDataURL("image/png");
  } catch (err) {
    console.warn("Failed to capture chart canvas image:", err);
    return null;
  }
}

/**
 * ────────────────────────────────────────────────────────────
 * PART 1: EXPORT LIKERT SCORE FREQUENCY DISTRIBUTION AS PDF
 * ────────────────────────────────────────────────────────────
 */
export async function exportLikertDistributionPdf({ distribution, stats, fileName, chartElementId, filterContext = {} }) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  const subjectTxt = filterContext.subject && filterContext.subject !== "all" ? filterContext.subject : null;
  const gradeTxt = filterContext.grade && filterContext.grade !== "all" ? filterContext.grade : null;
  const classTxt = filterContext.classVal && filterContext.classVal !== "all" ? filterContext.classVal : null;
  const categoryTxt = filterContext.classCategory && filterContext.classCategory !== "all" ? filterContext.classCategory : null;

  let reportTitle = "Likert Score Frequency Distribution Report";
  if (subjectTxt) {
    reportTitle = `${subjectTxt} Performance Report${gradeTxt ? ` - ${gradeTxt}` : ""}`;
  } else if (gradeTxt) {
    reportTitle = `Performance Distribution Report - ${gradeTxt}`;
  } else if (categoryTxt) {
    reportTitle = `Likert Score Frequency Distribution - ${categoryTxt}`;
  }

  const scopeParts = [subjectTxt || "All Subjects"];
  if (categoryTxt) scopeParts.push(categoryTxt);
  if (gradeTxt) scopeParts.push(gradeTxt);
  if (classTxt) scopeParts.push(classTxt);

  // Header
  drawReportHeader(doc, {
    title: reportTitle,
    subtitle: `5-Point Likert Performance Distribution • ${scopeParts.join(" • ")}`,
    fileName,
    stats,
    totalRecords: stats?.sampleSize,
  });

  let currentY = 35;

  // Executive KPI summary boxes
  if (stats) {
    const boxWidth = (pageWidth - 28 - 9) / 4;
    const boxHeight = 16;
    const kpis = [
      { label: "OVERALL MEAN LIKERT", value: stats.meanLikert.toFixed(2) + " / 5.00", color: [6, 182, 212] },
      { label: "MEAN PERCENTAGE", value: stats.meanMarks.toFixed(1) + "%", color: [16, 185, 129] },
      { label: "CLASS GRADE", value: `Grade ${stats.grade}`, color: [99, 102, 241] },
      { label: "EVALUATION", value: stats.interpretation, color: [245, 158, 11] },
    ];

    kpis.forEach((kpi, index) => {
      const x = 14 + index * (boxWidth + 3);
      // Box background
      doc.setFillColor(248, 250, 252); // slate-50
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.roundedRect(x, currentY, boxWidth, boxHeight, 2, 2, "FD");

      // Accent border line at left
      doc.setFillColor(...kpi.color);
      doc.rect(x, currentY, 1.5, boxHeight, "F");

      // Label
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.label, x + 3.5, currentY + 5);

      // Value
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(kpi.value, x + 3.5, currentY + 12);
    });

    currentY += boxHeight + 8;
  }

  // Visual Chart Capture
  if (chartElementId) {
    const chartImg = await captureElementImage(chartElementId);
    if (chartImg) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("Frequency Distribution Visualization", 14, currentY);
      currentY += 4;

      const imgWidth = pageWidth - 28;
      const imgHeight = 65; // Fixed height in mm
      doc.addImage(chartImg, "PNG", 14, currentY, imgWidth, imgHeight);
      currentY += imgHeight + 8;
    }
  }

  // Distribution Frequency Breakdown Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Likert Category Breakdown & Statistics", 14, currentY);
  currentY += 4;

  let cumulativeCount = 0;
  const tableData = (distribution || []).map((item) => {
    cumulativeCount += item.count;
    const cumPct = stats?.sampleSize ? ((cumulativeCount / stats.sampleSize) * 100).toFixed(1) : "-";
    return [
      `Score ${item.score}`,
      item.label,
      item.rangeLabel,
      String(item.count),
      `${item.percentage.toFixed(1)}%`,
      `${cumPct}%`,
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [["Likert Score", "Category Label", "Marks Range", "Student Count", "Cohort Proportion", "Cumulative %"]],
    body: tableData,
    theme: "striped",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      halign: "left",
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { fontStyle: "bold", width: 26 },
      1: { fontStyle: "bold", width: 32 },
      2: { width: 28 },
      3: { halign: "center", fontStyle: "bold", width: 26 },
      4: { halign: "center", fontStyle: "bold", width: 34 },
      5: { halign: "center", width: 34 },
    },
    styles: {
      cellPadding: 2.5,
      lineWidth: 0.2,
      lineColor: [226, 232, 240],
    },
    margin: { left: 14, right: 14 },
  });

  currentY = doc.lastAutoTable.finalY + 8;

  // Performance Interpretation Note box
  if (currentY < doc.internal.pageSize.getHeight() - 30) {
    doc.setFillColor(241, 245, 249); // slate-100
    doc.roundedRect(14, currentY, pageWidth - 28, 18, 2, 2, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text("Official Grading Reference Scale:", 18, currentY + 5.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    const gradingText =
      "Grade A+ (4.50-5.00: Excellent) | Grade A (4.00-4.49: Very Good) | Grade B (3.50-3.99: Good)\n" +
      "Grade C (3.00-3.49: Satisfactory) | Grade D (2.50-2.99: Poor) | Grade E (Below 2.50: Very Poor)";
    doc.text(gradingText, 18, currentY + 10.5);
  }

  // Page footers
  addPageFooters(doc);

  // Save
  const safeCat = filterContext.classCategory && filterContext.classCategory !== "all"
    ? `${filterContext.classCategory.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "")}_`
    : "";
  const safeSubj = (filterContext.subject || "All_Subjects").replace(/\s+/g, "_");
  const safeGrade = (filterContext.grade || "All_Grades").replace(/\s+/g, "_");
  doc.save(`${safeCat}${safeSubj}_${safeGrade}_Likert_Distribution.pdf`);
}

/**
 * ────────────────────────────────────────────────────────────
 * PART 2: EXPORT EDUCATION ZONE & SCHOOL COMPARISON AS PDF
 * ────────────────────────────────────────────────────────────
 */
export async function exportSchoolComparisonPdf({ schoolBreakdown, zoneBreakdown, stats, fileName, chartElementId, filterContext = {} }) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  const subjectTxt = filterContext.subject && filterContext.subject !== "all" ? filterContext.subject : null;
  const gradeTxt = filterContext.grade && filterContext.grade !== "all" ? filterContext.grade : null;
  const classTxt = filterContext.classVal && filterContext.classVal !== "all" ? filterContext.classVal : null;
  const categoryTxt = filterContext.classCategory && filterContext.classCategory !== "all" ? filterContext.classCategory : null;

  let reportTitle = "Education Zone & School Performance Comparison";
  if (subjectTxt) {
    reportTitle = `${subjectTxt} School Performance${gradeTxt ? ` - ${gradeTxt}` : ""}`;
  } else if (gradeTxt) {
    reportTitle = `School Performance Comparison - ${gradeTxt}`;
  } else if (categoryTxt) {
    reportTitle = `School Performance Comparison - ${categoryTxt}`;
  }

  const scopeParts = [subjectTxt || "All Subjects"];
  if (categoryTxt) scopeParts.push(categoryTxt);
  if (gradeTxt) scopeParts.push(gradeTxt);
  if (classTxt) scopeParts.push(classTxt);

  // Header
  drawReportHeader(doc, {
    title: reportTitle,
    subtitle: `Comparative Benchmarking of School & Zone Likert Mean Performance • ${scopeParts.join(" • ")}`,
    fileName,
    stats,
    totalRecords: stats?.sampleSize,
  });

  let currentY = 35;

  // Summary Metrics
  const totalSchools = schoolBreakdown?.length || 0;
  const totalZones = zoneBreakdown?.length || 0;
  const topSchool = schoolBreakdown && schoolBreakdown.length > 0 ? schoolBreakdown[0] : null;

  const boxWidth = (pageWidth - 28 - 9) / 4;
  const boxHeight = 16;
  const kpis = [
    { label: "TOTAL ZONES", value: `${totalZones} Zone${totalZones !== 1 ? "s" : ""}`, color: [99, 102, 241] },
    { label: "TOTAL SCHOOLS", value: `${totalSchools} School${totalSchools !== 1 ? "s" : ""}`, color: [6, 182, 212] },
    { label: "COHORT MEAN", value: stats ? `${stats.meanLikert.toFixed(2)} / 5.00` : "N/A", color: [16, 185, 129] },
    { label: "TOP PERFORMER", value: topSchool ? topSchool.schoolName : "N/A", color: [245, 158, 11] },
  ];

  kpis.forEach((kpi, index) => {
    const x = 14 + index * (boxWidth + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, currentY, boxWidth, boxHeight, 2, 2, "FD");

    doc.setFillColor(...kpi.color);
    doc.rect(x, currentY, 1.5, boxHeight, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 3.5, currentY + 5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    // Truncate long school name if needed
    const truncatedVal = doc.splitTextToSize(kpi.value, boxWidth - 5)[0];
    doc.text(truncatedVal, x + 3.5, currentY + 12);
  });

  currentY += boxHeight + 8;

  // Education Zone Breakdown Table
  if (zoneBreakdown && zoneBreakdown.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text("Education Zone Benchmarks", 14, currentY);
    currentY += 4;

    const zoneTableData = zoneBreakdown.map((z) => [
      z.zoneName,
      String(z.schoolCount),
      String(z.sampleSize),
      z.meanLikert.toFixed(2),
      `Grade ${z.grade.letter}`,
      `${z.passRate.toFixed(1)}%`,
      z.topSchool ? z.topSchool.schoolName : "N/A",
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [["Zone Name", "Schools", "Students", "Likert Mean", "Zone Grade", "Pass Rate", "Leading School"]],
      body: zoneTableData,
      theme: "striped",
      headStyles: {
        fillColor: [30, 41, 59], // slate-800
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.5,
      },
      bodyStyles: {
        fontSize: 7.5,
        textColor: [30, 41, 59],
      },
      columnStyles: {
        0: { fontStyle: "bold", width: 34 },
        1: { halign: "center", width: 18 },
        2: { halign: "center", width: 20 },
        3: { halign: "center", fontStyle: "bold", width: 24 },
        4: { halign: "center", fontStyle: "bold", width: 24 },
        5: { halign: "center", width: 22 },
        6: { width: 40 },
      },
      styles: {
        cellPadding: 2,
        lineWidth: 0.2,
        lineColor: [226, 232, 240],
      },
      margin: { left: 14, right: 14 },
    });

    currentY = doc.lastAutoTable.finalY + 8;
  }

  // Optional Visual Chart capture if present and space permits
  if (chartElementId) {
    const chartImg = await captureElementImage(chartElementId);
    if (chartImg) {
      if (currentY > 180) {
        doc.addPage();
        currentY = 20;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("School Performance vs Zone Benchmark Chart", 14, currentY);
      currentY += 4;

      const imgWidth = pageWidth - 28;
      const imgHeight = 55;
      doc.addImage(chartImg, "PNG", 14, currentY, imgWidth, imgHeight);
      currentY += imgHeight + 8;
    }
  }

  // Detailed School Comparison Rankings Table
  if (currentY > 210) {
    doc.addPage();
    currentY = 20;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Comprehensive School Performance Ranking Register", 14, currentY);
  currentY += 4;

  const schoolTableData = (schoolBreakdown || []).map((s, idx) => {
    const varianceStr = s.zoneDiffLikert >= 0 ? `+${s.zoneDiffLikert.toFixed(2)}` : `${s.zoneDiffLikert.toFixed(2)}`;
    return [
      `#${idx + 1}`,
      s.schoolName,
      s.zoneName,
      String(s.sampleSize),
      s.meanLikert.toFixed(2),
      `${s.meanMarks.toFixed(1)}%`,
      `Grade ${s.grade.letter}`,
      `${s.passRate.toFixed(1)}%`,
      varianceStr,
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [["Rank", "School Name", "Zone", "Students", "Likert Mean", "Mean Marks", "Grade", "Pass Rate", "vs Zone"]],
    body: schoolTableData,
    theme: "striped",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 7.5,
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { fontStyle: "bold", halign: "center", width: 14 },
      1: { fontStyle: "bold", width: 44 },
      2: { width: 30 },
      3: { halign: "center", width: 16 },
      4: { halign: "center", fontStyle: "bold", width: 20 },
      5: { halign: "center", width: 20 },
      6: { halign: "center", fontStyle: "bold", width: 16 },
      7: { halign: "center", width: 18 },
      8: { halign: "center", fontStyle: "bold", width: 18 },
    },
    styles: {
      cellPadding: 2,
      lineWidth: 0.2,
      lineColor: [226, 232, 240],
    },
    margin: { left: 14, right: 14 },
  });

  currentY = doc.lastAutoTable.finalY + 8;

  // Separate Sri Lankan GCE O/L School & Zone Summary Table (Strictly Additive)
  const olZones = (zoneBreakdown || []).filter((z) => z.olMetrics);
  const olSchools = (schoolBreakdown || []).filter((s) => s.olMetrics);
  if (olZones.length > 0 || olSchools.length > 0) {
    if (currentY > 215) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(180, 83, 9); // amber-700
    doc.text("Sri Lankan GCE O/L Breakdown (O/L Classes — Separate from Likert Metrics)", 14, currentY);
    currentY += 3.5;

    const olRows = [
      ...olZones.map((z) => [
        `Zone: ${z.zoneName}`,
        String(z.olMetrics.evaluatedCount),
        `${z.olMetrics.subjectPassRate.toFixed(1)}%`,
        `${z.olMetrics.creditPlusRate.toFixed(1)}%`,
        `${z.olMetrics.distinctionRate.toFixed(1)}%`,
        z.olMetrics.compactCounts,
      ]),
      ...olSchools.map((s) => [
        s.schoolName,
        String(s.olMetrics.evaluatedCount),
        `${s.olMetrics.subjectPassRate.toFixed(1)}%`,
        `${s.olMetrics.creditPlusRate.toFixed(1)}%`,
        `${s.olMetrics.distinctionRate.toFixed(1)}%`,
        s.olMetrics.compactCounts,
      ]),
    ];

    autoTable(doc, {
      startY: currentY,
      head: [["Zone / School", "O/L Records", "Pass (>=35%)", "Credit+ (>=50%)", "Distinction (>=75%)", "A / B / C / S / W"]],
      body: olRows,
      theme: "striped",
      headStyles: { fillColor: [180, 83, 9], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 7.2 },
      bodyStyles: { fontSize: 7.2, textColor: [30, 41, 59] },
      columnStyles: {
        0: { fontStyle: "bold", width: 52 },
        1: { halign: "center", width: 20 },
        2: { halign: "center", fontStyle: "bold", width: 22 },
        3: { halign: "center", width: 24 },
        4: { halign: "center", width: 26 },
        5: { halign: "center", width: 38 },
      },
      styles: { cellPadding: 2, lineWidth: 0.2, lineColor: [226, 232, 240] },
      margin: { left: 14, right: 14 },
    });

    currentY = doc.lastAutoTable.finalY + 8;
  }

  // Separate Sri Lankan G.C.E. A/L School & Zone Summary Table (Strictly Additive)
  const alZones = (zoneBreakdown || []).filter((z) => z.alMetrics);
  const alSchools = (schoolBreakdown || []).filter((s) => s.alMetrics);
  if (alZones.length > 0 || alSchools.length > 0) {
    if (currentY > 215) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(14, 116, 144); // cyan-700
    doc.text("Sri Lankan G.C.E. A/L Breakdown (A/L Classes — Separate from Likert Metrics)", 14, currentY);
    currentY += 3.5;

    const alRows = [
      ...alZones.map((z) => [
        `Zone: ${z.zoneName}`,
        String(z.alMetrics.evaluatedCount),
        `${z.alMetrics.subjectPassRate.toFixed(1)}%`,
        `${z.alMetrics.creditPlusRate.toFixed(1)}%`,
        `${z.alMetrics.allSubjectsPassRate.toFixed(1)}%`,
        z.alMetrics.compactCounts,
      ]),
      ...alSchools.map((s) => [
        s.schoolName,
        String(s.alMetrics.evaluatedCount),
        `${s.alMetrics.subjectPassRate.toFixed(1)}%`,
        `${s.alMetrics.creditPlusRate.toFixed(1)}%`,
        `${s.alMetrics.allSubjectsPassRate.toFixed(1)}%`,
        s.alMetrics.compactCounts,
      ]),
    ];

    autoTable(doc, {
      startY: currentY,
      head: [["Zone / School", "A/L Records", "Pass (>=35%)", "Credit+ (>=50%)", "All-Subj Pass", "A / B / C / S / F"]],
      body: alRows,
      theme: "striped",
      headStyles: { fillColor: [14, 116, 144], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 7.2 },
      bodyStyles: { fontSize: 7.2, textColor: [30, 41, 59] },
      columnStyles: {
        0: { fontStyle: "bold", width: 52 },
        1: { halign: "center", width: 20 },
        2: { halign: "center", fontStyle: "bold", width: 22 },
        3: { halign: "center", width: 24 },
        4: { halign: "center", width: 26 },
        5: { halign: "center", width: 38 },
      },
      styles: { cellPadding: 2, lineWidth: 0.2, lineColor: [226, 232, 240] },
      margin: { left: 14, right: 14 },
    });
  }

  // Page footers
  addPageFooters(doc);

  // Save
  const safeCat = filterContext.classCategory && filterContext.classCategory !== "all"
    ? `${filterContext.classCategory.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "")}_`
    : "";
  const safeSubj = (filterContext.subject || "All_Subjects").replace(/\s+/g, "_");
  const safeGrade = (filterContext.grade || "All_Grades").replace(/\s+/g, "_");
  doc.save(`${safeCat}${safeSubj}_${safeGrade}_School_Comparison.pdf`);
}

/**
 * ────────────────────────────────────────────────────────────
 * PART 3: EXPORT STUDENT EVALUATION REGISTER AS PDF
 * ────────────────────────────────────────────────────────────
 */
export async function exportStudentRegisterPdf({ records, fileName, stats, filterSummary, filterContext = {} }) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  const subjectTxt = filterContext.subject && filterContext.subject !== "all" ? filterContext.subject : null;
  const gradeTxt = filterContext.grade && filterContext.grade !== "all" ? filterContext.grade : null;
  const classTxt = filterContext.classVal && filterContext.classVal !== "all" ? filterContext.classVal : null;
  const categoryTxt = filterContext.classCategory && filterContext.classCategory !== "all" ? filterContext.classCategory : null;

  let reportTitle = "Student Evaluation Register";
  if (subjectTxt) {
    reportTitle = `${subjectTxt} Student Evaluation Register${gradeTxt ? ` - ${gradeTxt}` : ""}`;
  } else if (gradeTxt) {
    reportTitle = `Student Evaluation Register - ${gradeTxt}`;
  } else if (categoryTxt) {
    reportTitle = `Student Evaluation Register - ${categoryTxt}`;
  }

  const scopeParts = [subjectTxt || "All Subjects"];
  if (categoryTxt) scopeParts.push(categoryTxt);
  if (gradeTxt) scopeParts.push(gradeTxt);
  if (classTxt) scopeParts.push(classTxt);

  // Header
  drawReportHeader(doc, {
    title: reportTitle,
    subtitle: filterSummary ? `Filtered Register • ${filterSummary}` : `Official Student Performance Register • ${scopeParts.join(" • ")}`,
    fileName,
    stats,
    totalRecords: records?.length,
  });

  let currentY = 35;

  // Summary Metrics Banner
  const numericRegisterRecords = (records || []).filter((r) => !r.isSpecialExamStatus && r.marks !== null && r.likertScore !== null);
  const totalCount = numericRegisterRecords.length;
  const totalMarks = numericRegisterRecords.reduce((acc, r) => acc + (Number(r.marks) || 0), 0);
  const avgMarks = totalCount > 0 ? (totalMarks / totalCount).toFixed(1) : "0.0";
  const totalLikert = numericRegisterRecords.reduce((acc, r) => acc + (Number(r.likertScore) || 0), 0);
  const avgLikert = totalCount > 0 ? (totalLikert / totalCount).toFixed(2) : "0.00";
  const passCount = numericRegisterRecords.filter((r) => r.marks >= 40).length;
  const passRate = totalCount > 0 ? ((passCount / totalCount) * 100).toFixed(1) : "0.0";

  const boxWidth = (pageWidth - 28 - 9) / 4;
  const boxHeight = 15;
  const kpis = [
    { label: "STUDENTS IN REGISTER", value: `${totalCount} Record${totalCount !== 1 ? "s" : ""}`, color: [6, 182, 212] },
    { label: "AVERAGE MARKS", value: `${avgMarks}%`, color: [16, 185, 129] },
    { label: "AVERAGE LIKERT", value: `${avgLikert} / 5.00`, color: [99, 102, 241] },
    { label: "PASS RATE (>=40%)", value: `${passRate}% (${passCount})`, color: [245, 158, 11] },
  ];

  kpis.forEach((kpi, index) => {
    const x = 14 + index * (boxWidth + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, currentY, boxWidth, boxHeight, 2, 2, "FD");

    doc.setFillColor(...kpi.color);
    doc.rect(x, currentY, 1.5, boxHeight, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 3.5, currentY + 5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(kpi.value, x + 3.5, currentY + 11);
  });

  currentY += boxHeight + 8;

  // Complete Student Evaluation Register Table with Subject, Category, Grade, and Class
  const hasCategory = (records || []).some((r) => r.classCategory && r.classCategory !== "Unspecified");
  const tableData = (records || []).map((r, index) => {
    const base = [
      String(index + 1),
      r.id,
      r.school,
      r.subject || "General",
    ];
    if (hasCategory) base.push(r.classCategory || "Unspecified");
    base.push(
      r.grade || "Grade 10",
      r.class || r.classVal || "Class A",
      r.isSpecialExamStatus ? (r.examStatus || "N/A") : `${Number(r.marks).toFixed(1)}%`,
      r.isSpecialExamStatus ? "N/A" : `Score ${r.likertScore}`,
      r.likertLabel
    );
    return base;
  });

  const registerHead = hasCategory
    ? [["#", "Student ID", "School Name", "Subject", "Category", "Grade", "Class", "Marks (%)", "Likert", "Performance"]]
    : [["#", "Student ID", "School Name", "Subject", "Grade", "Class", "Marks (%)", "Likert", "Performance"]];

  const likertColIdx = hasCategory ? 8 : 7;

  autoTable(doc, {
    startY: currentY,
    head: registerHead,
    body: tableData,
    theme: "striped",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 6.8,
    },
    bodyStyles: {
      fontSize: 6.8,
      textColor: [30, 41, 59],
    },
    columnStyles: hasCategory
      ? {
          0: { halign: "center", width: 8, textColor: [100, 116, 139] },
          1: { fontStyle: "bold", width: 18 },
          2: { width: 32 },
          3: { width: 22, fontStyle: "bold" },
          4: { width: 20, halign: "center" },
          5: { halign: "center", width: 15 },
          6: { halign: "center", width: 14 },
          7: { halign: "center", fontStyle: "bold", width: 17 },
          8: { halign: "center", fontStyle: "bold", width: 17 },
          9: { halign: "center", fontStyle: "bold", width: 19 },
        }
      : {
          0: { halign: "center", width: 10, textColor: [100, 116, 139] },
          1: { fontStyle: "bold", width: 22 },
          2: { width: 38 },
          3: { width: 24, fontStyle: "bold" },
          4: { halign: "center", width: 18 },
          5: { halign: "center", width: 16 },
          6: { halign: "center", fontStyle: "bold", width: 18 },
          7: { halign: "center", fontStyle: "bold", width: 18 },
          8: { halign: "center", fontStyle: "bold", width: 18 },
        },
    styles: {
      cellPadding: 1.8,
      lineWidth: 0.2,
      lineColor: [226, 232, 240],
    },
    margin: { left: 14, right: 14 },
    didDrawCell: (data) => {
      // Colorize Likert Score text in table
      if (data.section === "body" && data.column.index === likertColIdx) {
        const text = String(data.cell.raw || "");
        if (text.includes("5")) doc.setTextColor(16, 185, 129);
        else if (text.includes("4")) doc.setTextColor(6, 182, 212);
        else if (text.includes("3")) doc.setTextColor(99, 102, 241);
        else if (text.includes("2")) doc.setTextColor(245, 158, 11);
        else if (text.includes("1")) doc.setTextColor(239, 68, 68);
      }
    },
  });

  // Page footers
  addPageFooters(doc);

  // Save
  const safeCat = filterContext.classCategory && filterContext.classCategory !== "all"
    ? `${filterContext.classCategory.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "")}_`
    : "";
  const safeSubj = (filterContext.subject || "All_Subjects").replace(/\s+/g, "_");
  const safeGrade = (filterContext.grade || "All_Grades").replace(/\s+/g, "_");
  doc.save(`${safeCat}${safeSubj}_${safeGrade}_Student_Evaluation_Register.pdf`);
}

/**
 * Sanitize a string for safe use in downloaded filenames
 */
function sanitizeFileNamePart(value) {
  return String(value || "Unknown")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "Unknown";
}

/**
 * ────────────────────────────────────────────────────────────
 * PART 4: EXPORT INDIVIDUAL STUDENT MULTI-SUBJECT REPORT AS PDF
 * ────────────────────────────────────────────────────────────
 */
export async function exportIndividualStudentPdf({
  studentProfile,
  summary,
  subjectRows,
  examSummary = null,
  olExamSummary = null,
  alExamSummary = null,
  fileName,
  chartElementId,
}) {
  if (!studentProfile || !summary || !subjectRows || subjectRows.length === 0) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const hasCategory = studentProfile.classCategory && studentProfile.classCategory !== "Unspecified";
  const categorySubtitle = hasCategory ? ` • ${studentProfile.classCategory}` : "";

  // Reuse standardized header
  drawReportHeader(doc, {
    title: `Individual Student Report — ${studentProfile.id}`,
    subtitle: `${studentProfile.schoolName} • ${studentProfile.zoneName}${categorySubtitle}`,
    fileName,
    totalRecords: summary.totalSubjects,
  });

  let currentY = 34;

  // Student Profile Details Card
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.roundedRect(14, currentY, pageWidth - 28, 22, 2, 2, "FD");
  doc.setFillColor(99, 102, 241); // indigo-500 left bar
  doc.rect(14, currentY, 1.8, 22, "F");

  const profileColX = [19, 80, 140];
  const profileItems = [
    [
      { label: "STUDENT ID", value: studentProfile.id },
      { label: "SCHOOL NAME", value: studentProfile.schoolName },
      { label: "EDUCATION ZONE", value: studentProfile.zoneName },
    ],
    [
      { label: "CLASS CATEGORY", value: studentProfile.classCategory || "Unspecified" },
      { label: "GRADE", value: studentProfile.grade },
      { label: "CLASS / SECTION", value: studentProfile.className },
    ],
  ];

  profileItems.forEach((row, rIdx) => {
    const baseY = currentY + 6 + rIdx * 9.5;
    row.forEach((item, cIdx) => {
      const x = profileColX[cIdx];
      const maxW = cIdx === 2 ? pageWidth - 14 - x - 2 : 57;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.2);
      doc.setTextColor(100, 116, 139);
      doc.text(item.label, x, baseY);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      const valText = doc.splitTextToSize(String(item.value || "-"), maxW)[0];
      doc.text(valText, x, baseY + 4.2);
    });
  });

  currentY += 27;

  // Overall Student KPI Summary Boxes
  const boxGap = 2.5;
  const kpiCount = 5;
  const boxWidth = (pageWidth - 28 - boxGap * (kpiCount - 1)) / kpiCount;
  const boxHeight = 16;

  const kpis = [
    { label: "SUBJECTS", value: `${summary.totalSubjects}`, color: [99, 102, 241] },
    { label: "AVG MARKS", value: `${summary.averageMarks.toFixed(1)}%`, color: [6, 182, 212] },
    { label: "LIKERT MEAN", value: `${summary.meanLikert.toFixed(2)} / 5`, color: [16, 185, 129] },
    { label: "PERF. TIER", value: `${summary.overallTier} (${summary.grade})`, color: [14, 165, 233] },
    { label: "PASS RATE", value: `${summary.passRate.toFixed(0)}% (${summary.passedCount}/${summary.totalSubjects})`, color: [245, 158, 11] },
  ];

  kpis.forEach((kpi, index) => {
    const x = 14 + index * (boxWidth + boxGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, currentY, boxWidth, boxHeight, 2, 2, "FD");

    doc.setFillColor(...kpi.color);
    doc.rect(x, currentY, 1.5, boxHeight, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 3, currentY + 5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    const valText = doc.splitTextToSize(kpi.value, boxWidth - 4.5)[0];
    doc.text(valText, x + 3, currentY + 11.5);
  });

  currentY += boxHeight + 5;

  // Separate Sri Lankan GCE O/L or G.C.E. A/L Result Summary Box (Alongside Likert KPIs)
  const examSummaries = [olExamSummary, alExamSummary].filter(Boolean);
  if (examSummaries.length === 0 && examSummary) examSummaries.push(examSummary);

  examSummaries.forEach((exam) => {
    const isOL = exam.examType === "OL";
    doc.setFillColor(isOL ? 255 : 236, isOL ? 251 : 254, isOL ? 235 : 255);
    doc.setDrawColor(isOL ? 252 : 165, isOL ? 211 : 243, isOL ? 77 : 252);
    doc.roundedRect(14, currentY, pageWidth - 28, 12, 2, 2, "FD");

    doc.setFillColor(isOL ? 245 : 6, isOL ? 158 : 182, isOL ? 11 : 212);
    doc.rect(14, currentY, 1.8, 12, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(isOL ? 180 : 14, isOL ? 83 : 116, isOL ? 9 : 144);
    doc.text(`${exam.summaryLabel}: ${exam.summaryString}`, 19, currentY + 5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.setTextColor(51, 65, 85);
    const detailLine = isOL
      ? `O/L Passed (>=35%): ${exam.passedCount}/${exam.totalSubjects}   |   Credit Passes (>=50%): ${exam.creditCount}   |   Distinctions (>=75%): ${exam.distinctionCount}`
      : `A/L Passed (>=35%): ${exam.passedCount}/${exam.totalSubjects}   |   Credit Passes (>=50%): ${exam.creditCount}   |   3-Subject Status: ${exam.threeSubjectPassStatus}`;
    doc.text(detailLine, 19, currentY + 9.5);

    currentY += 14.5;
  });

  currentY += 2;

  // Visual Chart Capture
  if (chartElementId) {
    const chartImg = await captureElementImage(chartElementId);
    if (chartImg) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("Subject Performance vs. School & Cohort Benchmark", 14, currentY);
      currentY += 3.5;

      const imgWidth = pageWidth - 28;
      const imgHeight = 56;
      doc.addImage(chartImg, "PNG", 14, currentY, imgWidth, imgHeight);
      currentY += imgHeight + 6;
    }
  }

  // Subject-by-Subject Breakdown Table
  if (currentY > 210) {
    doc.addPage();
    currentY = 20;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Subject-Wise Breakdown: Likert & Sri Lankan GCE Grading", 14, currentY);
  currentY += 3.5;

  const formatDiff = (val) => {
    if (val === null || val === undefined || isNaN(Number(val))) return "-";
    const num = Number(val);
    return `${num >= 0 ? "+" : ""}${num.toFixed(1)}%`;
  };

  const hasGce = subjectRows.some((r) => Boolean(r.gceGrade));
  const gceHeader =
    examSummaries.length === 1 ? examSummaries[0].gradeColumnHeader : "GCE Grade";

  const headRow = hasGce
    ? ["Subject", "Marks", "Likert", "Tier", gceHeader, "Meaning", "GCE >=35%", "School Avg", "Cohort Avg"]
    : ["Subject", "Grade", "Class", "Marks", "Likert", "Tier", "Status", "School Avg (Diff)", "Cohort Avg (Diff)"];

  const bodyRows = subjectRows.map((row) => {
    const marksText = row.isSpecialExamStatus ? (row.examStatus || "N/A") : `${row.marks.toFixed(1)}%`;
    const likertText = row.isSpecialExamStatus ? "N/A" : `${row.likertScore} / 5`;
    const schoolStr = row.isSpecialExamStatus
      ? `${row.schoolMean.toFixed(1)}%`
      : `${row.schoolMean.toFixed(1)}% (${formatDiff(row.diffFromSchool)})`;
    const cohortStr = row.isSpecialExamStatus
      ? `${row.cohortMean.toFixed(1)}%`
      : `${row.cohortMean.toFixed(1)}% (${formatDiff(row.diffFromCohort)})`;

    if (hasGce) {
      const gGrade = row.gceGrade ? row.gceGrade.grade : "-";
      const gMeaning = row.gceGrade ? row.gceGrade.meaning : "-";
      const gStatus = !row.gceGrade
        ? "-"
        : row.gceGrade.isSpecial
          ? row.gceGrade.code
          : row.gceGrade.isPass
            ? "Pass"
            : "Fail";
      return [
        row.subject,
        marksText,
        likertText,
        row.likertLabel,
        gGrade,
        gMeaning,
        gStatus,
        schoolStr,
        cohortStr,
      ];
    }

    const statusText = row.isSpecialExamStatus ? (row.examStatus || "N/A") : (row.passed ? "Pass" : "Fail");
    return [
      row.subject,
      row.grade,
      row.className,
      marksText,
      likertText,
      row.likertLabel,
      statusText,
      schoolStr,
      cohortStr,
    ];
  });

  const likertIdx = hasGce ? 2 : 4;
  const statusIdx = hasGce ? 6 : 6;

  autoTable(doc, {
    startY: currentY,
    head: [headRow],
    body: bodyRows,
    theme: "striped",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 6.4,
    },
    bodyStyles: {
      fontSize: 6.4,
      textColor: [30, 41, 59],
    },
    columnStyles: hasGce
      ? {
          0: { fontStyle: "bold", width: 25 },
          1: { halign: "center", fontStyle: "bold", width: 13 },
          2: { halign: "center", fontStyle: "bold", width: 12 },
          3: { halign: "center", width: 18 },
          4: { halign: "center", fontStyle: "bold", width: 15 },
          5: { halign: "center", width: 25 },
          6: { halign: "center", fontStyle: "bold", width: 14 },
          7: { halign: "center", width: 30 },
          8: { halign: "center", width: 30 },
        }
      : {
          0: { fontStyle: "bold", width: 28 },
          1: { halign: "center", width: 16 },
          2: { halign: "center", width: 15 },
          3: { halign: "center", fontStyle: "bold", width: 15 },
          4: { halign: "center", fontStyle: "bold", width: 15 },
          5: { halign: "center", fontStyle: "bold", width: 21 },
          6: { halign: "center", fontStyle: "bold", width: 14 },
          7: { halign: "center", width: 29 },
          8: { halign: "center", width: 29 },
        },
    styles: {
      cellPadding: 1.8,
      lineWidth: 0.2,
      lineColor: [226, 232, 240],
    },
    margin: { left: 14, right: 14 },
    didDrawCell: (data) => {
      if (data.section === "body" && data.column.index === likertIdx) {
        const text = String(data.cell.raw || "");
        if (text.startsWith("5")) doc.setTextColor(16, 185, 129);
        else if (text.startsWith("4")) doc.setTextColor(6, 182, 212);
        else if (text.startsWith("3")) doc.setTextColor(99, 102, 241);
        else if (text.startsWith("2")) doc.setTextColor(245, 158, 11);
        else if (text.startsWith("1")) doc.setTextColor(239, 68, 68);
      }
      if (data.section === "body" && data.column.index === statusIdx) {
        const text = String(data.cell.raw || "");
        if (text === "Pass") doc.setTextColor(16, 185, 129);
        else if (text === "Fail") doc.setTextColor(239, 68, 68);
      }
    },
  });

  currentY = doc.lastAutoTable.finalY + 7;

  // Performance Interpretation Reference Note box
  if (currentY < doc.internal.pageSize.getHeight() - 36) {
    doc.setFillColor(241, 245, 249); // slate-100
    doc.roundedRect(14, currentY, pageWidth - 28, 25, 2, 2, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    doc.setTextColor(15, 23, 42);
    doc.text("Likert & Sri Lankan GCE Grading Scale Reference:", 18, currentY + 5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.6);
    doc.setTextColor(71, 85, 105);
    const refText =
      "Likert Scale: 5=Excellent (81-100%) | 4=Good (61-80%) | 3=Satisfactory (41-60%) | 2=Poor (21-40%) | 1=Very Poor (0-20%) | Pass >=40%\n" +
      "GCE O/L & G.C.E. A/L: A=Distinction (75-100) | B=Very Good Pass (65-74) | C=Credit Pass (50-64) | S=Ordinary Pass (35-49) | W/F=Fail (0-34)\n" +
      "Special Codes: AB = Absent | X = Withheld / Undecided   |   Marks rounded via Math.round() before GCE letter-grade assignment.";
    doc.text(refText, 18, currentY + 10);
  }

  // Reuse footer
  addPageFooters(doc);

  // Save with exact required naming format
  const safeId = sanitizeFileNamePart(studentProfile.id);
  const safeSchool = sanitizeFileNamePart(studentProfile.schoolName);
  doc.save(`Student_Report_${safeId}_${safeSchool}.pdf`);
}

/**
 * ────────────────────────────────────────────────────────────
 * PART 5: EXPORT SEPARATE SRI LANKAN GCE O/L OR G.C.E. A/L
 *         LETTER GRADE DISTRIBUTION AS PDF
 * ────────────────────────────────────────────────────────────
 */
export async function exportGceGradeDistributionPdf({
  examType,
  metrics,
  fileName,
  chartElementId,
  filterContext = {},
}) {
  if (!metrics) return;

  const isOL = examType === "OL";
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const examName = isOL
    ? "Sri Lankan GCE Ordinary Level (O/L)"
    : "Sri Lankan G.C.E. Advanced Level (A/L)";
  const subjectTxt = filterContext.subject && filterContext.subject !== "all" ? filterContext.subject : "All Subjects";
  const gradeTxt = filterContext.grade && filterContext.grade !== "all" ? filterContext.grade : null;
  const scopeParts = [isOL ? "O/L Classes" : "A/L Classes", subjectTxt];
  if (gradeTxt) scopeParts.push(gradeTxt);

  drawReportHeader(doc, {
    title: isOL ? "GCE O/L Letter Grade Distribution" : "G.C.E. A/L Letter Grade Distribution",
    subtitle: `${examName} • ${scopeParts.join(" • ")}`,
    fileName,
    totalRecords: metrics.evaluatedCount,
  });

  let currentY = 35;

  // KPI Boxes
  const kpis = isOL
    ? [
        { label: "O/L SUBJECT PASS (>=35%)", value: `${metrics.subjectPassRate.toFixed(1)}% (${metrics.subjectPassCount})`, color: [245, 158, 11] },
        { label: "CREDIT & ABOVE (>=50%)", value: `${metrics.creditPlusRate.toFixed(1)}% (${metrics.creditPlusCount})`, color: [99, 102, 241] },
        { label: "DISTINCTION (>=75%)", value: `${metrics.distinctionRate.toFixed(1)}% (${metrics.distinctionCount})`, color: [16, 185, 129] },
        { label: "EVALUATED RECORDS", value: `${metrics.evaluatedCount}`, color: [6, 182, 212] },
      ]
    : [
        { label: "A/L SUBJECT PASS (>=35%)", value: `${metrics.subjectPassRate.toFixed(1)}% (${metrics.subjectPassCount})`, color: [245, 158, 11] },
        { label: "CREDIT & ABOVE (>=50%)", value: `${metrics.creditPlusRate.toFixed(1)}% (${metrics.creditPlusCount})`, color: [99, 102, 241] },
        { label: "DISTINCTION (>=75%)", value: `${metrics.distinctionRate.toFixed(1)}% (${metrics.distinctionCount})`, color: [16, 185, 129] },
        { label: "ALL-SUBJECTS PASS RATE", value: `${metrics.allSubjectsPassRate.toFixed(1)}% (${metrics.allSubjectsPassedStudents}/${metrics.totalStudents})`, color: [6, 182, 212] },
      ];

  const boxWidth = (pageWidth - 28 - 9) / 4;
  const boxHeight = 16;
  kpis.forEach((kpi, index) => {
    const x = 14 + index * (boxWidth + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, currentY, boxWidth, boxHeight, 2, 2, "FD");
    doc.setFillColor(...kpi.color);
    doc.rect(x, currentY, 1.5, boxHeight, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.2);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 3.2, currentY + 5);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.8);
    doc.setTextColor(15, 23, 42);
    const valText = doc.splitTextToSize(kpi.value, boxWidth - 4.5)[0];
    doc.text(valText, x + 3.2, currentY + 12);
  });

  currentY += boxHeight + 8;

  // Visual Chart Capture
  if (chartElementId) {
    const chartImg = await captureElementImage(chartElementId);
    if (chartImg) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`${isOL ? "GCE O/L" : "G.C.E. A/L"} Grade Distribution Chart`, 14, currentY);
      currentY += 4;
      const imgWidth = pageWidth - 28;
      const imgHeight = 62;
      doc.addImage(chartImg, "PNG", 14, currentY, imgWidth, imgHeight);
      currentY += imgHeight + 8;
    }
  }

  // Breakdown Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`${isOL ? "GCE O/L" : "G.C.E. A/L"} Letter Grade Breakdown`, 14, currentY);
  currentY += 4;

  let cumCount = 0;
  const rows = (metrics.distribution || []).map((item) => {
    cumCount += item.count;
    const cumPct = metrics.evaluatedCount > 0 ? ((cumCount / metrics.evaluatedCount) * 100).toFixed(1) : "0.0";
    return [
      item.displayLabel,
      item.meaning,
      `${item.rangeLabel}%`,
      String(item.count),
      `${item.percentage.toFixed(1)}%`,
      `${cumPct}%`,
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [["Grade", "Meaning", "Marks Range", "Count", "Proportion", "Cumulative %"]],
    body: rows,
    theme: "striped",
    headStyles: {
      fillColor: isOL ? [180, 83, 9] : [14, 116, 144],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
    },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    columnStyles: {
      0: { fontStyle: "bold", width: 24 },
      1: { fontStyle: "bold", width: 42 },
      2: { halign: "center", width: 28 },
      3: { halign: "center", fontStyle: "bold", width: 24 },
      4: { halign: "center", fontStyle: "bold", width: 32 },
      5: { halign: "center", width: 32 },
    },
    styles: { cellPadding: 2.5, lineWidth: 0.2, lineColor: [226, 232, 240] },
    margin: { left: 14, right: 14 },
  });

  currentY = doc.lastAutoTable.finalY + 8;

  const specialAB = metrics.specialCounts?.AB || 0;
  const specialX = metrics.specialCounts?.X || 0;
  if (specialAB > 0 || specialX > 0) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Note: Special non-numeric entries excluded from numeric denominators — AB (Absent): ${specialAB}, X (Withheld/Undecided): ${specialX}.`,
      14,
      currentY
    );
  }

  addPageFooters(doc);

  const safeSubj = (filterContext.subject || "All_Subjects").replace(/\s+/g, "_");
  doc.save(`${isOL ? "GCE_OL" : "GCE_AL"}_${safeSubj}_Grade_Distribution.pdf`);
}
