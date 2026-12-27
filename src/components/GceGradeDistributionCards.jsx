"use client";

import React, { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Award, GraduationCap, Download, Loader2 } from "lucide-react";
import { exportGceGradeDistributionPdf } from "@/lib/pdfExport";

const GceTooltip = ({ active, payload, examLabel }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="rounded-lg bg-slate-900 border border-slate-700 p-3 shadow-xl text-xs space-y-1 z-50">
        <div className="flex items-center gap-2 font-bold text-slate-100">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: data.color }}
          />
          <span>
            {examLabel} Grade {data.displayLabel} — {data.meaning}
          </span>
        </div>
        <p className="text-slate-400">
          Marks Range: <strong className="text-slate-200">{data.rangeLabel}%</strong>
        </p>
        <p className="text-slate-400">
          Count:{" "}
          <strong className="text-cyan-400">
            {data.count} record{data.count !== 1 ? "s" : ""}
          </strong>
        </p>
        <p className="text-slate-400">
          Proportion: <strong className="text-emerald-400">{data.percentage}%</strong>
        </p>
      </div>
    );
  }
  return null;
};

const CustomBarLabel = ({ x, y, width, value }) => {
  if (!value) return null;
  return (
    <text
      x={x + width / 2}
      y={y - 6}
      fill="#94a3b8"
      textAnchor="middle"
      fontSize={11}
      fontWeight="600"
    >
      {value}
    </text>
  );
};

function SingleExamDistributionCard({
  examType,
  metrics,
  fileName,
  filterContext,
  chartElementId,
}) {
  const [isExporting, setIsExporting] = useState(false);

  const isOL = examType === "OL";
  const heading = isOL
    ? "GCE O/L Letter Grade Distribution"
    : "G.C.E. A/L Letter Grade Distribution";
  const categoryBadge = isOL ? "O/L Classes" : "A/L Classes";
  const examLabel = isOL ? "GCE O/L" : "G.C.E. A/L";
  const accentClasses = isOL
    ? {
        icon: "text-amber-400",
        badge: "bg-amber-950/80 border-amber-800/60 text-amber-300",
        btnHover: "hover:border-amber-500/50 text-amber-300 hover:text-amber-200",
        btnIcon: "text-amber-400",
      }
    : {
        icon: "text-cyan-400",
        badge: "bg-cyan-950/80 border-cyan-800/60 text-cyan-300",
        btnHover: "hover:border-cyan-500/50 text-cyan-300 hover:text-cyan-200",
        btnIcon: "text-cyan-400",
      };

  const handleExportPdf = async () => {
    if (!metrics) return;
    try {
      setIsExporting(true);
      await exportGceGradeDistributionPdf({
        examType,
        metrics,
        fileName,
        chartElementId,
        filterContext,
      });
    } catch (error) {
      console.error(`Failed to export ${examLabel} Grade Distribution PDF:`, error);
    } finally {
      setIsExporting(false);
    }
  };

  if (!metrics) {
    return (
      <section className="rounded-2xl bg-slate-900/60 border border-dashed border-slate-800 p-5 text-center space-y-1.5">
        <div className="flex items-center justify-center gap-2 text-slate-400">
          {isOL ? (
            <Award className={`w-4 h-4 ${accentClasses.icon}`} />
          ) : (
            <GraduationCap className={`w-4 h-4 ${accentClasses.icon}`} />
          )}
          <h3 className="text-sm font-bold text-slate-300">{heading}</h3>
        </div>
        <p className="text-xs text-slate-500">
          No {categoryBadge} records in the current filter scope.
        </p>
      </section>
    );
  }

  const specialTotal = (metrics.specialCounts?.AB || 0) + (metrics.specialCounts?.X || 0);

  return (
    <section
      id={isOL ? "gce-ol-distribution-section" : "gce-al-distribution-section"}
      aria-labelledby={isOL ? "gce-ol-dist-heading" : "gce-al-dist-heading"}
      className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-6 shadow-xl space-y-4 flex flex-col justify-between"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {isOL ? (
              <Award className={`w-5 h-5 ${accentClasses.icon} shrink-0`} />
            ) : (
              <GraduationCap className={`w-5 h-5 ${accentClasses.icon} shrink-0`} />
            )}
            <h3
              id={isOL ? "gce-ol-dist-heading" : "gce-al-dist-heading"}
              className="text-base font-bold text-slate-100"
            >
              {heading}
            </h3>
            <span
              className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${accentClasses.badge}`}
            >
              {categoryBadge}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-mono">
              {metrics.evaluatedCount} record{metrics.evaluatedCount !== 1 ? "s" : ""}
            </span>
            {specialTotal > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-slate-800/80 border border-slate-600/60 text-slate-300 text-[10px] font-mono">
                {metrics.specialCounts.AB ? `${metrics.specialCounts.AB} AB` : ""}
                {metrics.specialCounts.AB && metrics.specialCounts.X ? " • " : ""}
                {metrics.specialCounts.X ? `${metrics.specialCounts.X} X` : ""}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">
            Sri Lankan {examLabel} subject-grade distribution computed strictly on {categoryBadge} records (alongside Likert metrics).
          </p>
        </div>

        <button
          id={isOL ? "export-gce-ol-pdf-btn" : "export-gce-al-pdf-btn"}
          onClick={handleExportPdf}
          disabled={isExporting}
          className={`flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 shadow-sm transition-all disabled:opacity-50 shrink-0 ${accentClasses.btnHover}`}
          title={`Download ${heading} as PDF`}
          aria-label={`Download ${heading} as PDF`}
        >
          {isExporting ? (
            <>
              <Loader2 className={`w-3.5 h-3.5 animate-spin ${accentClasses.btnIcon}`} />
              <span>Generating PDF...</span>
            </>
          ) : (
            <>
              <Download className={`w-3.5 h-3.5 ${accentClasses.btnIcon}`} />
              <span>Download PDF</span>
            </>
          )}
        </button>
      </div>

      {/* KPI Pills */}
      <div className={`grid grid-cols-2 ${isOL ? "sm:grid-cols-3" : "sm:grid-cols-4"} gap-2`}>
        <div className="rounded-xl bg-slate-950/80 border border-amber-500/25 px-3 py-2">
          <span className="text-[10px] font-semibold text-amber-300 uppercase tracking-wider block">
            {isOL ? "O/L Pass (≥35%)" : "A/L Pass (≥35%)"}
          </span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-base font-black text-slate-100 font-mono">
              {metrics.subjectPassRate.toFixed(1)}%
            </span>
            <span className="text-[10px] text-slate-500">
              ({metrics.subjectPassCount}/{metrics.evaluatedCount})
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-slate-950/80 border border-indigo-500/25 px-3 py-2">
          <span className="text-[10px] font-semibold text-indigo-300 uppercase tracking-wider block">
            Credit+ (≥50%)
          </span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-base font-black text-slate-100 font-mono">
              {metrics.creditPlusRate.toFixed(1)}%
            </span>
            <span className="text-[10px] text-slate-500">
              ({metrics.creditPlusCount}/{metrics.evaluatedCount})
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-slate-950/80 border border-emerald-500/25 px-3 py-2">
          <span className="text-[10px] font-semibold text-emerald-300 uppercase tracking-wider block">
            Distinction (≥75%)
          </span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-base font-black text-slate-100 font-mono">
              {metrics.distinctionRate.toFixed(1)}%
            </span>
            <span className="text-[10px] text-slate-500">
              ({metrics.distinctionCount}/{metrics.evaluatedCount})
            </span>
          </div>
        </div>

        {!isOL && (
          <div className="rounded-xl bg-slate-950/80 border border-cyan-500/25 px-3 py-2">
            <span className="text-[10px] font-semibold text-cyan-300 uppercase tracking-wider block">
              All-Subj Pass
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-base font-black text-slate-100 font-mono">
                {metrics.allSubjectsPassRate.toFixed(1)}%
              </span>
              <span className="text-[10px] text-slate-500">
                ({metrics.allSubjectsPassedStudents}/{metrics.totalStudents})
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bar Chart Container */}
      <div
        id={chartElementId}
        className="h-52 sm:h-60 w-full p-2 bg-slate-950/40 rounded-xl"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={metrics.distribution}
            margin={{ top: 22, right: 8, left: -22, bottom: 6 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="displayLabel"
              stroke="#94a3b8"
              tick={{ fill: "#cbd5e1", fontSize: 11, fontWeight: 700 }}
              tickLine={false}
              interval={0}
            />
            <YAxis
              stroke="#94a3b8"
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={<GceTooltip examLabel={examLabel} />}
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
            />
            <Bar
              dataKey="count"
              radius={[8, 8, 0, 0]}
              maxBarSize={52}
              label={<CustomBarLabel />}
            >
              {metrics.distribution.map((entry) => (
                <Cell key={entry.code} fill={entry.color} fillOpacity={0.85} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Grade Legend Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-800">
        {metrics.distribution.map((item) => (
          <div
            key={item.code}
            className="rounded-xl bg-slate-950/60 border border-slate-800/80 p-2.5 hover:border-slate-700 transition-all"
          >
            <div className="flex items-center justify-between gap-1 mb-1">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-[10px] font-mono text-slate-500">
                {item.rangeLabel}%
              </span>
            </div>
            <div className="text-xs font-black text-slate-100 truncate">
              {item.displayLabel}
            </div>
            <div className="text-[10px] text-slate-400 truncate" title={item.meaning}>
              {item.meaning}
            </div>
            <div className="mt-1.5 pt-1.5 border-t border-slate-900 flex items-baseline justify-between">
              <span className="text-sm font-black text-slate-100">{item.count}</span>
              <span className="text-[11px] font-semibold text-slate-400">
                {item.percentage}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Renders separate GCE O/L and G.C.E. A/L Letter Grade Distribution cards.
 * Never merges O/L and A/L grades into a single chart.
 */
export default function GceGradeDistributionCards({
  olMetrics,
  alMetrics,
  fileName,
  filterContext = {},
}) {
  const selectedCategory = filterContext.classCategory || "all";

  const showOL =
    selectedCategory === "O/L Classes" ||
    (selectedCategory === "all" && Boolean(olMetrics));
  const showAL =
    selectedCategory === "A/L Classes" ||
    (selectedCategory === "all" && Boolean(alMetrics));

  if (!showOL && !showAL) return null;

  const bothVisible = showOL && showAL;

  return (
    <div
      className={`grid grid-cols-1 ${
        bothVisible ? "xl:grid-cols-2" : ""
      } gap-5`}
    >
      {showOL && (
        <SingleExamDistributionCard
          examType="OL"
          metrics={olMetrics}
          fileName={fileName}
          filterContext={filterContext}
          chartElementId="gce-ol-distribution-chart-container"
        />
      )}
      {showAL && (
        <SingleExamDistributionCard
          examType="AL"
          metrics={alMetrics}
          fileName={fileName}
          filterContext={filterContext}
          chartElementId="gce-al-distribution-chart-container"
        />
      )}
    </div>
  );
}
