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
    apiFetch<{ user: User }>("/api/auth/me")
      .then(({ user }) => {
        if (!active) return;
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
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-500">Verifying session...</p>
        </div>
      </div>
    );
  }

  return <>{children(user)}</>;
}
