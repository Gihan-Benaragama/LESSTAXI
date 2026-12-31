"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, KeyRound, ShieldAlert } from "lucide-react";
import AuthGuard from "../../components/AuthGuard";
import Navbar from "../../components/Navbar";
import { apiFetch, User } from "../../lib/api";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const rules = [
    { label: "At least 8 characters", ok: newPassword.length >= 8 },
    { label: "Contains a letter", ok: /[A-Za-z]/.test(newPassword) },
    { label: "Contains a number", ok: /\d/.test(newPassword) },
    { label: "Passwords match", ok: newPassword.length > 0 && newPassword === confirmPassword },
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const { user } = await apiFetch<{ user: User }>("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      router.replace(user.role === "admin" ? "/admin" : "/employee");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthGuard>
      {(user) => (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar user={user} />
          <main className="flex-1 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200/80 p-6 sm:p-8 animate-fade-up">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900">Change Password</h1>
                  <p className="text-xs text-slate-500">Secure your LessTaxi HR account</p>
                </div>
              </div>

              {user.mustChangePassword && (
                <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    First-login security check: please replace your temporary password before
                    accessing your dashboard.
                  </span>
                </div>
              )}

              {error && (
                <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 animate-scale-in">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="currentPassword" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Current / Temporary Password
                  </label>
                  <input
                    id="currentPassword"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>

                <div>
                  <label htmlFor="newPassword" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    New Password
                  </label>
                  <input
                    id="newPassword"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1.5">
                  {rules.map((r) => (
                    <div
                      key={r.label}
                      className={`flex items-center gap-2 text-xs transition-colors ${
                        r.ok ? "text-emerald-700 font-medium" : "text-slate-500"
                      }`}
                    >
                      {r.ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-slate-300" />
                      )}
                      <span>{r.label}</span>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold py-2.5 text-sm shadow-md shadow-indigo-500/25 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                >
                  {loading ? "Updating Password..." : "Update & Continue"}
                </button>
              </form>
            </div>
          </main>
        </div>
      )}
    </AuthGuard>
  );
}
