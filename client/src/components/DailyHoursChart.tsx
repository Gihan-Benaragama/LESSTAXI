"use client";

import { DayReport } from "../lib/api";

export default function DailyHoursChart({ days }: { days: DayReport[] }) {
  if (days.length === 0) return null;

  const maxHours = Math.max(8, ...days.map((d) => d.totalHours));

  return (
    <div className="rounded-xl bg-slate-50/80 border border-slate-200/80 p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Daily Hours Overview
        </p>
        <span className="text-[11px] text-slate-500">
          Dashed line = 8h target
        </span>
      </div>

      <div className="relative h-40 flex items-end gap-2 pt-4">
        {/* 8h reference line */}
        <div
          className="absolute inset-x-0 border-t border-dashed border-indigo-300/80 pointer-events-none"
          style={{ bottom: `${(8 / maxHours) * 100}%` }}
        />

        {days.map((d) => {
          const heightPct = Math.max(4, Math.round((d.totalHours / maxHours) * 100));
          const shortDay = d.date.slice(8, 10);
          return (
            <div
              key={d.date}
              className="group relative flex-1 min-w-[18px] h-full flex flex-col justify-end items-center"
            >
              <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-2 z-10 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow-md">
                {d.date}: {d.totalHours.toFixed(2)}h
              </div>

              <div
                className="w-full max-w-[34px] rounded-t-md bg-gradient-to-t from-indigo-600 to-violet-500 group-hover:from-indigo-500 group-hover:to-violet-400 transition-all duration-500"
                style={{ height: `${heightPct}%` }}
              />
              <span className="mt-1.5 text-[10px] font-mono text-slate-500">
                {shortDay}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
