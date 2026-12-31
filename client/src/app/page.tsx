"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, User } from "../lib/api";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    apiFetch<{ user: User | null }>("/api/auth/session")
      .then(({ user }) => {
        if (!user) {
          router.replace("/login");
        } else if (user.mustChangePassword) {
          router.replace("/change-password");
        } else {
          router.replace(user.role === "admin" ? "/admin" : "/employee");
        }
      })
      .catch(() => {
        router.replace("/login");
      });
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="h-8 w-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
    </div>
  );
}
