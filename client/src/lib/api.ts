export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export type Role = "admin" | "employee";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
}

export interface Employee {
  _id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  hourlyRate?: number;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
}

export interface AttendanceSession {
  _id?: string;
  checkIn: string;
  checkOut: string | null;
  workDate?: string;
}

export interface DayReport {
  date: string;
  sessions: AttendanceSession[];
  totalHours: number;
}

export interface MonthReport {
  month: string;
  days: DayReport[];
  totalHours: number;
  hourlyRate?: number;
  estimatedSalary?: number;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatTime(iso: string | null): string {
  if (!iso) return "Active";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function currentMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}
