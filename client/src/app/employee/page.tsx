"use client";

import { useCallback, useEffect, useState } from "react";
import AuthGuard from "../../components/AuthGuard";
import Navbar from "../../components/Navbar";
import {
  apiFetch,
  AttendanceSession,
  currentMonth,
  formatTime,
  MonthReport,
} from "../../lib/api";

function EmployeeDashboard() {
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [checkedIn, setCheckedIn] = useState(false);
  const [month, setMonth] = useState(currentMonth);
  const [history, setHistory] = useState<MonthReport | null>(null);
  const [loadingToday, setLoadingToday] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadToday = useCallback(async () => {
    setLoadingToday(true);
    try {
      const data = await apiFetch<{
        sessions: AttendanceSession[];
        checkedIn: boolean;
      }>("/api/attendance/today");
      setSessions(data.sessions);
      setCheckedIn(data.checkedIn);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load today's attendance");
    } finally {
      setLoadingToday(false);
    }
  }, []);

  const loadHistory = useCallback(async (selectedMonth: string) => {
    try {
      const data = await apiFetch<MonthReport>(
        `/api/attendance/history?month=${encodeURIComponent(selectedMonth)}`
      );
      setHistory(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load attendance history");
    }
  }, []);

  useEffect(() => {
    loadToday();
  }, [loadToday]);

  useEffect(() => {
    loadHistory(month);
  }, [month, loadHistory]);

  async function handleAction(type: "check-in" | "check-out") {
    setError("");
    setNotice("");
    setActionLoading(true);
    try {
      await apiFetch(`/api/attendance/${type}`, { method: "POST" });
      setNotice(
        type === "check-in" ? "Checked in successfully." : "Checked out successfully."
      );
      await Promise.all([loadToday(), loadHistory(month)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      {/* Today's Check-In / Check-Out Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-bold text-slate-900">Today&apos;s Attendance</h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  checkedIn
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {checkedIn ? "Checked In" : "Not Checked In"}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Record your work sessions. Multiple sessions per day are supported.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handleAction("check-in")}
              disabled={loadingToday || actionLoading || checkedIn}
              className="px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              Check In
            </button>
            <button
              onClick={() => handleAction("check-out")}
              disabled={loadingToday || actionLoading || !checkedIn}
              className="px-4 py-2.5 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              Check Out
            </button>
          </div>
        </div>

        <div className="mt-5 border-t border-slate-100 pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Today&apos;s Sessions
          </h2>
          {loadingToday ? (
            <p className="text-sm text-slate-500">Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="text-sm text-slate-500">No sessions recorded today.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {sessions.map((s, idx) => (
                <div
                  key={s._id ?? idx}
                  className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <span className="font-medium text-slate-700">Session {idx + 1}</span>
                  <span className="text-slate-600 font-mono text-xs">
                    {formatTime(s.checkIn)} — {formatTime(s.checkOut)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Monthly Attendance History */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Attendance History</h2>
            <p className="text-sm text-slate-500">
              Daily sessions and total hours for the selected month
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="emp-month" className="text-sm font-medium text-slate-700">
              Month:
            </label>
            <input
              id="emp-month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="mb-4 rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3 flex items-center justify-between">
          <span className="text-sm font-medium text-indigo-900">
            Total Hours ({month})
          </span>
          <span className="text-lg font-bold text-indigo-700">
            {history ? `${history.totalHours.toFixed(2)} hrs` : "—"}
          </span>
        </div>

        {!history || history.days.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            No attendance records found for {month}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Sessions</th>
                  <th className="py-2.5 font-medium text-right">Total Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.days.map((day) => (
                  <tr key={day.date}>
                    <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      {day.date}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-1.5">
                        {day.sessions.map((s, i) => (
                          <span
                            key={i}
                            className="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700"
                          >
                            {formatTime(s.checkIn)} – {formatTime(s.checkOut)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                      {day.totalHours.toFixed(2)} hrs
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default function EmployeePage() {
  return (
    <AuthGuard allowedRole="employee">
      {(user) => (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar user={user} />
          <EmployeeDashboard />
        </div>
      )}
    </AuthGuard>
  );
}
