"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  KeyRound,
  Pencil,
  Plus,
  Printer,
  Search,
  UserCheck,
  UserMinus,
  Users,
  UserX,
  X,
} from "lucide-react";
import AuthGuard from "../../components/AuthGuard";
import DailyHoursChart from "../../components/DailyHoursChart";
import Navbar from "../../components/Navbar";
import {
  apiFetch,
  currentMonth,
  Employee,
  formatTime,
  MonthReport,
} from "../../lib/api";

interface EmployeeFormData {
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  hourlyRate: string;
}

const emptyForm: EmployeeFormData = {
  employeeId: "",
  fullName: "",
  email: "",
  phone: "",
  department: "",
  designation: "",
  hourlyRate: "0",
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
}

function AdminDashboard() {
  const [tab, setTab] = useState<"employees" | "reports">("employees");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState("");
  const [loadingEmps, setLoadingEmps] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [tempCreds, setTempCreds] = useState<{
    email: string;
    password: string;
    emailSent?: boolean;
  } | null>(null);

  const [modalMode, setModalMode] = useState<"add" | "edit" | "view" | null>(null);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeFormData>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [reportEmpId, setReportEmpId] = useState("");
  const [reportMonth, setReportMonth] = useState(currentMonth);
  const [report, setReport] = useState<MonthReport | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  const loadEmployees = useCallback(async (q: string) => {
    setLoadingEmps(true);
    setError("");
    try {
      const data = await apiFetch<{ employees: Employee[] }>(
        `/api/employees?search=${encodeURIComponent(q)}`
      );
      setEmployees(data.employees);
      setReportEmpId((prev) => prev || data.employees[0]?._id || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load employees");
    } finally {
      setLoadingEmps(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => loadEmployees(search), 200);
    return () => clearTimeout(t);
  }, [search, loadEmployees]);

  const loadReport = useCallback(async (empId: string, month: string) => {
    if (!empId) {
      setReport(null);
      return;
    }
    setLoadingReport(true);
    setError("");
    try {
      const data = await apiFetch<MonthReport>(
        `/api/employees/${empId}/report?month=${encodeURIComponent(month)}`
      );
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load report");
    } finally {
      setLoadingReport(false);
    }
  }, []);

  useEffect(() => {
    if (tab === "reports" && reportEmpId) {
      loadReport(reportEmpId, reportMonth);
    }
  }, [tab, reportEmpId, reportMonth, loadReport]);

  function openAdd() {
    setSelectedEmp(null);
    setForm(emptyForm);
    setError("");
    setModalMode("add");
  }

  function openView(emp: Employee) {
    setSelectedEmp(emp);
    setModalMode("view");
  }

  function openEdit(emp: Employee) {
    setSelectedEmp(emp);
    setForm({
      employeeId: emp.employeeId,
      fullName: emp.fullName,
      email: emp.email,
      phone: emp.phone,
      department: emp.department,
      designation: emp.designation,
      hourlyRate: String(emp.hourlyRate ?? 0),
    });
    setError("");
    setModalMode("edit");
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        ...form,
        hourlyRate: Number(form.hourlyRate) || 0,
      };
      if (modalMode === "add") {
        const res = await apiFetch<{
          employee: Employee;
          temporaryPassword: string;
          emailSent?: boolean;
        }>("/api/employees", { method: "POST", body: JSON.stringify(payload) });
        setTempCreds({
          email: res.employee.email,
          password: res.temporaryPassword,
          emailSent: res.emailSent,
        });
        setCopied(false);
        setNotice(
          res.emailSent
            ? `Employee ${res.employee.fullName} created and credentials emailed.`
            : `Employee ${res.employee.fullName} created.`
        );
      } else if (modalMode === "edit" && selectedEmp) {
        await apiFetch(`/api/employees/${selectedEmp._id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setNotice(`Employee ${form.fullName} updated.`);
      }
      setModalMode(null);
      await loadEmployees(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save employee");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(emp: Employee) {
    if (!confirm(`Deactivate ${emp.fullName}? They will no longer be able to log in.`)) {
      return;
    }
    setError("");
    setNotice("");
    try {
      await apiFetch(`/api/employees/${emp._id}/deactivate`, { method: "PATCH" });
      setNotice(`${emp.fullName} has been deactivated.`);
      await loadEmployees(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to deactivate employee");
    }
  }

  function copyPassword(pw: string) {
    navigator.clipboard?.writeText(pw);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function exportCsv() {
    if (!report) return;
    const emp = employees.find((e) => e._id === reportEmpId);
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ["Employee", "Employee ID", "Month", "Date", "Sessions", "Daily Hours"],
      ...report.days.map((d) => [
        emp?.fullName ?? "",
        emp?.employeeId ?? "",
        report.month,
        d.date,
        d.sessions.map((s) => `${formatTime(s.checkIn)} - ${formatTime(s.checkOut)}`).join(" | "),
        d.totalHours.toFixed(2),
      ]),
      [],
      ["Monthly Total Hours", report.totalHours.toFixed(2)],
      ["Hourly Rate", (report.hourlyRate ?? 0).toFixed(2)],
      ["Estimated Salary", (report.estimatedSalary ?? 0).toFixed(2)],
    ];
    const csv = rows.map((r) => r.map(esc).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${emp?.employeeId ?? "report"}-${report.month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeCount = employees.filter((e) => e.isActive).length;
  const inactiveCount = employees.length - activeCount;

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Workspace
          </h1>
          <p className="text-sm text-slate-500">
            Manage employee accounts and review monthly attendance logs
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 p-1 self-start">
          <button
            onClick={() => setTab("employees")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              tab === "employees"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Employees</span>
          </button>
          <button
            onClick={() => setTab("reports")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              tab === "reports"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>Attendance Reports</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-up-delay-1 no-print">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Employees
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{employees.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Accounts
            </p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{activeCount}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Deactivated
            </p>
            <p className="text-2xl font-bold text-slate-700 mt-1">{inactiveCount}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
            <UserX className="h-5 w-5" />
          </div>
        </div>
      </section>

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

      {tempCreds && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-scale-in">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <KeyRound className="h-4 w-4" />
            </div>
            <div className="text-sm text-amber-950">
              <p className="font-bold">
                Temporary Password Generated (shown only once)
                {tempCreds.emailSent ? " · Emailed to employee" : ""}
              </p>
              <p className="mt-1 text-amber-900">
                Email: <span className="font-mono font-semibold">{tempCreds.email}</span>
                {" · "}
                Password:{" "}
                <span className="font-mono font-bold bg-white/80 px-2 py-0.5 rounded border border-amber-200">
                  {tempCreds.password}
                </span>
              </p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => copyPassword(tempCreds.password)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? "Copied" : "Copy Password"}</span>
            </button>
            <button
              onClick={() => setTempCreds(null)}
              className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {tab === "employees" ? (
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 animate-fade-up-delay-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Employee Directory</h2>
              <p className="text-xs text-slate-500">
                Search by name, inspect profiles, or add new team members
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by employee name..."
                  className="w-full sm:w-64 rounded-xl border border-slate-300 pl-9 pr-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>
              <button
                onClick={openAdd}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-sm shadow-indigo-500/25 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add Employee</span>
              </button>
            </div>
          </div>

          {loadingEmps ? (
            <p className="text-sm text-slate-500 py-8 text-center">Loading employees...</p>
          ) : employees.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
              No employees found. Click <strong>Add Employee</strong> to create one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4 font-semibold">Employee</th>
                    <th className="py-3 pr-4 font-semibold">ID</th>
                    <th className="py-3 pr-4 font-semibold">Department</th>
                    <th className="py-3 pr-4 font-semibold">Designation</th>
                    <th className="py-3 pr-4 font-semibold">Status</th>
                    <th className="py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((emp) => (
                    <tr key={emp._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-indigo-50 text-indigo-700 font-semibold text-xs flex items-center justify-center shrink-0">
                            {initials(emp.fullName)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{emp.fullName}</p>
                            <p className="text-xs text-slate-500">{emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-600">
                        {emp.employeeId}
                      </td>
                      <td className="py-3.5 pr-4 text-slate-700">{emp.department}</td>
                      <td className="py-3.5 pr-4 text-slate-700">{emp.designation}</td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            emp.isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          {emp.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openView(emp)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            onClick={() => openEdit(emp)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          {emp.isActive && (
                            <button
                              onClick={() => handleDeactivate(emp)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                              <span>Deactivate</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-5 animate-fade-up-delay-2">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Attendance Report</h2>
              <p className="text-xs text-slate-500">
                Select an employee and month to review daily sessions and total hours
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-3 no-print">
              <div>
                <label htmlFor="rep-emp" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Employee
                </label>
                <select
                  id="rep-emp"
                  value={reportEmpId}
                  onChange={(e) => setReportEmpId(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {employees.map((e) => (
                    <option key={e._id} value={e._id}>
                      {e.fullName} ({e.employeeId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rep-month" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Month
                </label>
                <input
                  id="rep-month"
                  type="month"
                  value={reportMonth}
                  onChange={(e) => setReportMonth(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                onClick={exportCsv}
                disabled={!report || report.days.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-40 transition cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Export CSV</span>
              </button>
              <button
                onClick={() => window.print()}
                disabled={!report}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Export PDF</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Month</p>
              <p className="text-lg font-bold text-slate-900 mt-1">{reportMonth}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Days Worked</p>
              <p className="text-lg font-bold text-slate-900 mt-1">
                {report ? report.days.length : "—"}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50/80 border border-indigo-200/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                Total Monthly Hours
              </p>
              <p className="text-lg font-bold text-indigo-900 mt-1">
                {report ? `${report.totalHours.toFixed(2)} hrs` : "—"}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Estimated Salary ({report?.hourlyRate ? `${report.hourlyRate}/hr` : "No rate"})
              </p>
              <p className="text-lg font-bold text-emerald-900 mt-1">
                {report ? `${(report.estimatedSalary ?? 0).toFixed(2)}` : "—"}
              </p>
            </div>
          </div>

          {loadingReport ? (
            <p className="text-sm text-slate-500 py-8 text-center">Loading report...</p>
          ) : !report || report.days.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
              No attendance sessions found for this employee in {reportMonth}.
            </div>
          ) : (
            <div className="space-y-5">
              <DailyHoursChart days={report.days} />
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4 font-semibold">Date</th>
                    <th className="py-3 pr-4 font-semibold">Sessions</th>
                    <th className="py-3 font-semibold text-right">Daily Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.days.map((day) => {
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
      )}

      {/* View Profile Modal */}
      {modalMode === "view" && selectedEmp && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5 animate-scale-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center">
                  {initials(selectedEmp.fullName)}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selectedEmp.fullName}</h2>
                  <p className="text-xs text-slate-500">{selectedEmp.designation}</p>
                </div>
              </div>
              <button
                onClick={() => setModalMode(null)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm bg-slate-50 rounded-xl p-4 border border-slate-200/70">
              <div>
                <dt className="text-slate-500 text-xs">Employee ID</dt>
                <dd className="font-mono font-semibold text-slate-900 mt-0.5">{selectedEmp.employeeId}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Status</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {selectedEmp.isActive ? "Active" : "Inactive"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500 text-xs">Email</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{selectedEmp.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Phone</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{selectedEmp.phone}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Department</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{selectedEmp.department}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Hourly Rate</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {(selectedEmp.hourlyRate ?? 0).toFixed(2)} / hr
                </dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setModalMode(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => openEdit(selectedEmp)}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 cursor-pointer"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {(modalMode === "add" || modalMode === "edit") && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-scale-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {modalMode === "add" ? "Add New Employee" : "Edit Employee"}
              </h2>
              <button
                onClick={() => setModalMode(null)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              {(
                [
                  ["employeeId", "Employee ID", "EMP001"],
                  ["fullName", "Full Name", "Jane Doe"],
                  ["email", "Email", "jane@lesstaxi.com"],
                  ["phone", "Phone Number", "+94771234567"],
                  ["department", "Department", "Operations"],
                  ["designation", "Designation", "Coordinator"],
                  ["hourlyRate", "Hourly Rate (optional)", "0"],
                ] as const
              ).map(([key, label, placeholder]) => (
                <div key={key}>
                  <label htmlFor={`emp-${key}`} className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    {label}
                  </label>
                  <input
                    id={`emp-${key}`}
                    type={key === "email" ? "email" : key === "hourlyRate" ? "number" : "text"}
                    min={key === "hourlyRate" ? "0" : undefined}
                    step={key === "hourlyRate" ? "0.01" : undefined}
                    required={key !== "hourlyRate"}
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    placeholder={placeholder}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>
              ))}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : modalMode === "add" ? "Create Employee" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default function AdminPage() {
  return (
    <AuthGuard allowedRole="admin">
      {(user) => (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar user={user} />
          <AdminDashboard />
        </div>
      )}
    </AuthGuard>
  );
}
