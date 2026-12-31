"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch, Role, User } from "../lib/api";

interface AuthGuardProps {
  allowedRole?: Role;
  children: (user: User) => React.ReactNode;
}

export default function AuthGuard({ allowedRole, children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<{ user: User | null }>("/api/auth/session")
      .then(({ user }) => {
        if (!active) return;
        if (!user) {
          router.replace("/login");
          return;
        }
        if (user.mustChangePassword && pathname !== "/change-password") {
          router.replace("/change-password");
          return;
        }
        if (allowedRole && user.role !== allowedRole) {
          router.replace(user.role === "admin" ? "/admin" : "/employee");
          return;
        }
        setUser(user);
        setChecking(false);
      })
      .catch(() => {
        if (active) router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [allowedRole, pathname, router]);

  if (checking || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 animate-fade-up">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-indigo-500/25 animate-pulse">
            LT
          </div>
          <p className="text-sm font-medium text-slate-500">Securing your workspace...</p>
        </div>
      </div>
    );
  }

  return <>{children(user)}</>;
}
