"use client";

import React from "react";
import { Award, GraduationCap } from "lucide-react";
import { OL_GRADES, AL_GRADES } from "@/lib/sriLankanGrading";

/**
 * Side-by-side reference panels for Sri Lankan GCE Ordinary Level (O/L)
 * and G.C.E. Advanced Level (A/L) grading scales.
 * Displayed directly below the Universal 5-Point Likert Performance Scale Reference.
 */
export default function ExamScaleReferenceCards({ className = "" }) {
  return (
    <div className={`grid grid-cols-1 lg:grid-cols-2 gap-4 ${className}`}>
      {/* Sri Lankan GCE O/L Grading Scale Reference */}
      <section
        aria-labelledby="ol-scale-reference-heading"
        className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-4 h-4 text-amber-400 shrink-0" />
            <h3
              id="ol-scale-reference-heading"
              className="text-xs font-bold text-slate-200 uppercase tracking-wider truncate"
            >
              Sri Lankan GCE Ordinary Level (O/L) Grading Scale Reference
            </h3>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-amber-950/80 border border-amber-800/60 text-amber-300 text-[10px] font-semibold shrink-0">
            O/L Classes
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800/80">
          <table className="w-full text-left text-[11px] text-slate-300 min-w-[440px]">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-2 px-3">Grade</th>
                <th className="py-2 px-3">Meaning</th>
                <th className="py-2 px-3">Range</th>
                <th className="py-2 px-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {OL_GRADES.map((g) => (
                <tr key={g.code} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-2 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md font-black text-[11px] border ${g.badgeBg}`}
                    >
                      {g.displayLabel}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-semibold text-slate-200 whitespace-nowrap">
                    {g.meaning}
                  </td>
                  <td className="py-2 px-3 font-mono text-slate-300 whitespace-nowrap">
                    {g.rangeLabel}%
                  </td>
                  <td className="py-2 px-3 text-slate-400 leading-snug">
                    {g.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[10px] text-slate-500 leading-relaxed">
          Marks are rounded to the nearest whole number (<code className="text-slate-400">Math.round</code>) before matching. Subject pass cutoff is <strong className="text-amber-300">S (&ge;35%)</strong>; Credit pass cutoff is <strong className="text-indigo-300">C (&ge;50%)</strong>; Distinction is <strong className="text-emerald-300">A (&ge;75%)</strong>.
        </p>
      </section>

      {/* Sri Lankan G.C.E. A/L Grading Scale Reference */}
      <section
        aria-labelledby="al-scale-reference-heading"
        className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <GraduationCap className="w-4 h-4 text-cyan-400 shrink-0" />
            <h3
              id="al-scale-reference-heading"
              className="text-xs font-bold text-slate-200 uppercase tracking-wider truncate"
            >
              Sri Lankan G.C.E. Advanced Level (A/L) Grading Scale Reference
            </h3>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-800/60 text-cyan-300 text-[10px] font-semibold shrink-0">
            A/L Classes
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800/80">
          <table className="w-full text-left text-[11px] text-slate-300 min-w-[360px]">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-2 px-3">Grade</th>
                <th className="py-2 px-3">Typical Marks Range</th>
                <th className="py-2 px-3">Meaning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {AL_GRADES.map((g) => (
                <tr key={g.code} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-2 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md font-black text-[11px] border ${g.badgeBg}`}
                    >
                      {g.displayLabel}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-mono text-slate-300 whitespace-nowrap">
                    {g.rangeLabel}%
                  </td>
                  <td className="py-2 px-3 font-semibold text-slate-200">
                    {g.meaning}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[10px] text-slate-500 leading-relaxed">
          Evaluated strictly for <strong className="text-cyan-300">A/L Classes</strong> (Grades 12–13). <strong className="text-slate-300">All-Subjects Pass Rate</strong> measures the proportion of A/L students scoring <strong className="text-amber-300">S (&ge;35%)</strong> or higher in every evaluated A/L subject. Raw <code className="text-slate-400">AB</code> (Absent) and <code className="text-slate-400">X</code> (Withheld/Undecided) entries are handled safely.
        </p>
      </section>
    </div>
  );
}
