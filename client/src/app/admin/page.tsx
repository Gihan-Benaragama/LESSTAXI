"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import AuthGuard from "../../components/AuthGuard";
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
}

const emptyForm: EmployeeFormData = {
  employeeId: "",
  fullName: "",
  email: "",
  phone: "",
  department: "",
  designation: "",
};

function AdminDashboard() {
  const [tab, setTab] = useState<"employees" | "reports">("employees");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState("");
  const [loadingEmps, setLoadingEmps] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tempCreds, setTempCreds] = useState<{
    email: string;
    password: string;
  } | null>(null);

  // Modals: add, edit, view
  const [modalMode, setModalMode] = useState<"add" | "edit" | "view" | null>(null);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeFormData>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Reports state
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
      if (modalMode === "add") {
        const res = await apiFetch<{ employee: Employee; temporaryPassword: string }>(
          "/api/employees",
          { method: "POST", body: JSON.stringify(form) }
        );
        setTempCreds({ email: res.employee.email, password: res.temporaryPassword });
        setNotice(`Employee ${res.employee.fullName} created.`);
      } else if (modalMode === "edit" && selectedEmp) {
        await apiFetch(`/api/employees/${selectedEmp._id}`, {
          method: "PUT",
          body: JSON.stringify(form),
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

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Tabs */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex gap-2">
          <button
            onClick={() => setTab("employees")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
              tab === "employees"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:bg-slate-200/60"
            }`}
          >
            Employees
          </button>
          <button
            onClick={() => setTab("reports")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
              tab === "reports"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:bg-slate-200/60"
            }`}
          >
            Attendance Reports
          </button>
        </div>
      </div>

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

      {tempCreds && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-amber-900">
            <p className="font-semibold">Temporary Password Generated (shown only once)</p>
            <p className="mt-1">
              Email: <span className="font-mono font-medium">{tempCreds.email}</span> &nbsp;|&nbsp;
              Password: <span className="font-mono font-bold">{tempCreds.password}</span>
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigator.clipboard?.writeText(tempCreds.password)}
              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 cursor-pointer"
            >
              Copy Password
            </button>
            <button
              onClick={() => setTempCreds(null)}
              className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-900 text-xs font-medium hover:bg-amber-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {tab === "employees" ? (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h1 className="text-lg font-bold text-slate-900">Employee Directory</h1>
              <p className="text-sm text-slate-500">
                Add, view, edit, or deactivate employee accounts
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by employee name..."
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={openAdd}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition whitespace-nowrap cursor-pointer"
              >
                + Add Employee
              </button>
            </div>
          </div>

          {loadingEmps ? (
            <p className="text-sm text-slate-500 py-6 text-center">Loading employees...</p>
          ) : employees.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No employees found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">ID</th>
                    <th className="py-2.5 pr-4 font-medium">Name</th>
                    <th className="py-2.5 pr-4 font-medium">Department</th>
                    <th className="py-2.5 pr-4 font-medium">Designation</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((emp) => (
                    <tr key={emp._id}>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                        {emp.employeeId}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-slate-900">{emp.fullName}</p>
                        <p className="text-xs text-slate-500">{emp.email}</p>
                      </td>
                      <td className="py-3 pr-4 text-slate-700">{emp.department}</td>
                      <td className="py-3 pr-4 text-slate-700">{emp.designation}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            emp.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {emp.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => openView(emp)}
                          className="text-indigo-600 hover:underline text-xs font-medium cursor-pointer"
                        >
                          View
                        </button>
                        <button
                          onClick={() => openEdit(emp)}
                          className="text-slate-700 hover:underline text-xs font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        {emp.isActive && (
                          <button
                            onClick={() => handleDeactivate(emp)}
                            className="text-rose-600 hover:underline text-xs font-medium cursor-pointer"
                          >
                            Deactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold text-slate-900">Monthly Attendance Report</h1>
              <p className="text-sm text-slate-500">
                Select an employee and month to review daily sessions and total hours
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div>
                <label htmlFor="rep-emp" className="block text-xs font-medium text-slate-600 mb-1">
                  Employee
                </label>
                <select
                  id="rep-emp"
                  value={reportEmpId}
                  onChange={(e) => setReportEmpId(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {employees.map((e) => (
                    <option key={e._id} value={e._id}>
                      {e.fullName} ({e.employeeId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rep-month" className="block text-xs font-medium text-slate-600 mb-1">
                  Month
                </label>
                <input
                  id="rep-month"
                  type="month"
                  value={reportMonth}
                  onChange={(e) => setReportMonth(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Month</p>
              <p className="text-lg font-bold text-slate-900 mt-1">{reportMonth}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Days with Activity</p>
              <p className="text-lg font-bold text-slate-900 mt-1">
                {report ? report.days.length : "—"}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-4">
              <p className="text-xs font-medium text-indigo-700">Total Monthly Hours</p>
              <p className="text-lg font-bold text-indigo-900 mt-1">
                {report ? `${report.totalHours.toFixed(2)} hrs` : "—"}
              </p>
            </div>
          </div>

          {loadingReport ? (
            <p className="text-sm text-slate-500 py-6 text-center">Loading report...</p>
          ) : !report || report.days.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No attendance sessions found for this employee in {reportMonth}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">Date</th>
                    <th className="py-2.5 pr-4 font-medium">Sessions</th>
                    <th className="py-2.5 font-medium text-right">Daily Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.days.map((day) => (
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
      )}

      {/* View Modal */}
      {modalMode === "view" && selectedEmp && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Employee Profile</h2>
              <button
                onClick={() => setModalMode(null)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                Close
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-slate-500 text-xs">Employee ID</dt>
                <dd className="font-mono font-medium text-slate-900">{selectedEmp.employeeId}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Status</dt>
                <dd className="font-medium text-slate-900">
                  {selectedEmp.isActive ? "Active" : "Inactive"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500 text-xs">Full Name</dt>
                <dd className="font-medium text-slate-900">{selectedEmp.fullName}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500 text-xs">Email</dt>
                <dd className="font-medium text-slate-900">{selectedEmp.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Phone</dt>
                <dd className="font-medium text-slate-900">{selectedEmp.phone}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Department</dt>
                <dd className="font-medium text-slate-900">{selectedEmp.department}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500 text-xs">Designation</dt>
                <dd className="font-medium text-slate-900">{selectedEmp.designation}</dd>
              </div>
            </dl>
            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => openEdit(selectedEmp)}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 cursor-pointer"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {(modalMode === "add" || modalMode === "edit") && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {modalMode === "add" ? "Add Employee" : "Edit Employee"}
              </h2>
              <button
                onClick={() => setModalMode(null)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                Cancel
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
                ] as const
              ).map(([key, label, placeholder]) => (
                <div key={key}>
                  <label htmlFor={`emp-${key}`} className="block text-xs font-medium text-slate-700 mb-1">
                    {label}
                  </label>
                  <input
                    id={`emp-${key}`}
                    type={key === "email" ? "email" : "text"}
                    required
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    placeholder={placeholder}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ))}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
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
