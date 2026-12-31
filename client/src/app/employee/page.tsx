"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Play,
  Square,
  Timer,
} from "lucide-react";
import AuthGuard from "../../components/AuthGuard";
import DailyHoursChart from "../../components/DailyHoursChart";
import Navbar from "../../components/Navbar";
import {
  apiFetch,
  AttendanceSession,
  currentMonth,
  formatTime,
  MonthReport,
  User,
} from "../../lib/api";

function sessionDuration(checkIn: string, checkOut: string | null): string {
  if (!checkOut) return "In progress";
  const ms = Math.max(0, new Date(checkOut).getTime() - new Date(checkIn).getTime());
  const mins = Math.floor(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function EmployeeDashboard({ user }: { user: User }) {
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [checkedIn, setCheckedIn] = useState(false);
  const [month, setMonth] = useState(currentMonth);
  const [history, setHistory] = useState<MonthReport | null>(null);
  const [loadingToday, setLoadingToday] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [nowText, setNowText] = useState("");

  useEffect(() => {
    const updateClock = () =>
      setNowText(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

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
        type === "check-in" ? "Shift started — checked in." : "Shift ended — checked out."
      );
      await Promise.all([loadToday(), loadHistory(month)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 animate-scale-in">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2 animate-scale-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Hero Shift Card */}
      <section className="relative overflow-hidden rounded-2xl bg-slate-950 text-white p-6 sm:p-8 shadow-xl shadow-slate-900/10 animate-fade-up">
        <div className="absolute inset-0 bg-grid-pattern opacity-60" />
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-indigo-600/25 blur-3xl animate-float-slow" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium">
              {checkedIn ? (
                <>
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
                  </span>
                  <span className="text-emerald-300">On Shift Now</span>
                </>
              ) : (
                <>
                  <span className="h-2 w-2 rounded-full bg-slate-400" />
                  <span className="text-slate-300">Off Shift</span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Hello, {user.fullName.split(" ")[0]}
            </h1>
            <p className="text-sm text-slate-300 flex items-center gap-2">
              <Clock className="h-4 w-4 text-indigo-400" />
              <span>Local time:</span>
              <span className="font-mono font-semibold text-white">{nowText || "—"}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => handleAction("check-in")}
              disabled={loadingToday || actionLoading || checkedIn}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm shadow-lg shadow-emerald-500/25 hover:bg-emerald-400 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-35 disabled:hover:translate-y-0 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Check In</span>
            </button>

            <button
              onClick={() => handleAction("check-out")}
              disabled={loadingToday || actionLoading || !checkedIn}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-rose-500 text-white font-semibold text-sm shadow-lg shadow-rose-500/25 hover:bg-rose-400 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-35 disabled:hover:translate-y-0 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <Square className="h-4 w-4 fill-current" />
              <span>Check Out</span>
            </button>
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-up-delay-1">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Today&apos;s Sessions</span>
            <LogIn className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{sessions.length}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Days Worked ({month})</span>
            <Calendar className="h-4 w-4 text-violet-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">
            {history ? history.days.length : "—"}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-indigo-200/70 p-5 shadow-2xs bg-gradient-to-br from-white to-indigo-50/40">
          <div className="flex items-center justify-between text-indigo-700 text-xs font-semibold uppercase tracking-wider">
            <span>Monthly Total</span>
            <Timer className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-indigo-900 mt-2">
            {history ? `${history.totalHours.toFixed(2)} hrs` : "—"}
          </p>
        </div>
      </section>

      {/* Today's Sessions Timeline */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 animate-fade-up-delay-1">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Today&apos;s Activity</h2>
            <p className="text-xs text-slate-500">
              Multiple check-in / check-out sessions on the same day are tracked separately
            </p>
          </div>
        </div>

        {loadingToday ? (
          <p className="text-sm text-slate-500 py-4">Loading today&apos;s sessions...</p>
        ) : sessions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
            No sessions recorded today yet. Click <strong>Check In</strong> above to start.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {sessions.map((s, idx) => (
              <div
                key={s._id ?? idx}
                className="flex items-center justify-between rounded-xl bg-slate-50/80 border border-slate-200/80 p-4 hover:border-indigo-200 transition"
              >
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Session {idx + 1}
                  </span>
                  <div className="flex items-center gap-2 text-sm font-mono font-medium text-slate-900">
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <LogIn className="h-3.5 w-3.5" />
                      {formatTime(s.checkIn)}
                    </span>
                    <span className="text-slate-400">&rarr;</span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        s.checkOut ? "text-slate-700" : "text-amber-600 font-sans font-semibold"
                      }`}
                    >
                      {s.checkOut && <LogOut className="h-3.5 w-3.5 text-rose-500" />}
                      {formatTime(s.checkOut)}
                    </span>
                  </div>
                </div>
                <span className="rounded-full bg-white border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {sessionDuration(s.checkIn, s.checkOut)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Monthly Attendance History */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 animate-fade-up-delay-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Monthly History</h2>
            <p className="text-xs text-slate-500">
              Daily sessions and total hours worked for {month}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="emp-month" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Month
            </label>
            <input
              id="emp-month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {!history || history.days.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
            No attendance records found for {month}.
          </div>
        ) : (
          <div className="space-y-5">
            <DailyHoursChart days={history.days} />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4 font-semibold">Date</th>
                  <th className="py-3 pr-4 font-semibold">Sessions</th>
                  <th className="py-3 font-semibold text-right">Total Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.days.map((day) => {
                  const pct = Math.min(100, Math.round((day.totalHours / 8) * 100));
                  return (
                    <tr key={day.date} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                        {day.date}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          {day.sessions.map((s, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center rounded-lg bg-slate-100 border border-slate-200/70 px-2.5 py-1 font-mono text-xs text-slate-700"
                            >
                              {formatTime(s.checkIn)} – {formatTime(s.checkOut)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span className="font-bold text-slate-900">
                            {day.totalHours.toFixed(2)} hrs
                          </span>
                          <div className="w-20 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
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
          <EmployeeDashboard user={user} />
        </div>
      )}
    </AuthGuard>
  );
}
