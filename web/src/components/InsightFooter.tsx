import React from "react";

interface InsightFooterProps {
  what: string;
  soWhat: string;
  nowWhat: string;
}

export function InsightFooter({ what, soWhat, nowWhat }: InsightFooterProps) {
  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:text-sm space-y-1.5">
      <div className="flex gap-2">
        <span className="shrink-0 rounded bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-800">
          What
        </span>
        <p className="text-slate-800">{what}</p>
      </div>
      <div className="flex gap-2">
        <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
          So What
        </span>
        <p className="text-slate-800">{soWhat}</p>
      </div>
      <div className="flex gap-2">
        <span className="shrink-0 rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
          Now What
        </span>
        <p className="text-slate-800 font-medium">{nowWhat}</p>
      </div>
    </div>
  );
}
