"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Eye, EyeOff, Lock, Mail, ShieldCheck, Users } from "lucide-react";
import { apiFetch, User } from "../../lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ user: User | null }>("/api/auth/session")
      .then(({ user }) => {
        if (!user) return;
        if (user.mustChangePassword) router.replace("/change-password");
        else router.replace(user.role === "admin" ? "/admin" : "/employee");
      })
      .catch(() => {});
  }, [router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { user } = await apiFetch<{ user: User }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (user.mustChangePassword) {
        router.replace("/change-password");
      } else {
        router.replace(user.role === "admin" ? "/admin" : "/employee");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left Branded Panel */}
      <section className="hidden lg:flex relative overflow-hidden bg-slate-950 text-white p-12 flex-col justify-between">
        <div className="absolute inset-0 bg-grid-pattern opacity-70" />
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl animate-float-slow" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl animate-float-slow" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center font-bold shadow-lg shadow-indigo-500/30">
            LT
          </div>
          <span className="text-lg font-bold tracking-tight">LessTaxi HR</span>
        </div>

        <div className="relative z-10 max-w-md space-y-6 animate-fade-up">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium text-indigo-200">
            Workforce &amp; Attendance Portal
          </span>
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            Simple, transparent time tracking for modern teams.
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Manage employee profiles, issue secure temporary credentials, and review verified
            multi-session attendance logs in real time.
          </p>

          <div className="grid gap-3 pt-2">
            {[
              { icon: Clock, title: "Server-Verified Shifts", desc: "Accurate check-in & check-out with multi-session support." },
              { icon: Users, title: "Employee Directory", desc: "Centralized profiles, role access, and monthly hour reports." },
              { icon: ShieldCheck, title: "Role-Protected Access", desc: "HTTP-only JWT sessions with forced first-login password updates." },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-xs"
              >
                <item.icon className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          LessTaxi HR Management
        </p>
      </section>

      {/* Right Sign-In Panel */}
      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md animate-fade-up">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-bold flex items-center justify-center shadow-md shadow-indigo-500/25">
              LT
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">LessTaxi HR</h2>
              <p className="text-xs text-slate-500">Workforce &amp; Attendance Portal</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200/80 p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h2>
              <p className="text-sm text-slate-500 mt-1">
                Sign in with your LessTaxi email and password
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 animate-scale-in">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@lesstaxi.com"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-10 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold py-2.5 text-sm shadow-md shadow-indigo-500/25 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
              >
                <span>{loading ? "Signing in..." : "Sign In"}</span>
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
