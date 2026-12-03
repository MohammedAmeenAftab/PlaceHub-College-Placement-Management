import api from "../services/api";

export const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

// Photos and logos are stored as "/api/files/<id>" paths served by the API
export const fileUrl = (p) => (p ? (p.startsWith("http") ? p : API_ORIGIN + p) : null);

export const errMsg = (err) => err?.userMessage || err?.message || "Something went wrong";

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-";

export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";

// <input type="datetime-local"> wants "YYYY-MM-DDTHH:mm" in local time
export const toLocalInput = (d) => {
  if (!d) return "";
  const x = new Date(d);
  return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
export const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export const initials = (name = "") =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

export const money = (n) => (n || n === 0 ? `${Number(n).toFixed(Number(n) % 1 ? 1 : 0)} LPA` : "-");

export const STATUS_STYLES = {
  Applied: "bg-slate-100 text-slate-700",
  "Under Review": "bg-amber-100 text-amber-800",
  Shortlisted: "bg-blue-100 text-blue-700",
  "Interview Scheduled": "bg-violet-100 text-violet-700",
  Selected: "bg-emerald-100 text-emerald-700",
  Rejected: "bg-red-100 text-red-700",
  Open: "bg-emerald-100 text-emerald-700",
  Closed: "bg-slate-200 text-slate-600",
  Scheduled: "bg-violet-100 text-violet-700",
  Completed: "bg-emerald-100 text-emerald-700",
  Cancelled: "bg-red-100 text-red-700",
  Upcoming: "bg-blue-100 text-blue-700",
  Ongoing: "bg-amber-100 text-amber-800",
  Pending: "bg-slate-100 text-slate-700",
  Passed: "bg-emerald-100 text-emerald-700",
  Failed: "bg-red-100 text-red-700",
  Placed: "bg-emerald-100 text-emerald-700",
  Unplaced: "bg-slate-100 text-slate-600",
};

// Hex colours for charts, in the same order as APPLICATION_STATUSES
export const STATUS_COLORS = {
  Applied: "#94a3b8",
  "Under Review": "#f59e0b",
  Shortlisted: "#3b82f6",
  "Interview Scheduled": "#8b5cf6",
  Selected: "#10b981",
  Rejected: "#ef4444",
};

// Download a file from an authenticated endpoint (cookie is sent by axios)
export const downloadFile = async (url, fallbackName) => {
  const res = await api.get(url, { responseType: "blob" });
  const disposition = res.headers["content-disposition"] || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(res.data);
  link.download = match ? decodeURIComponent(match[1]) : fallbackName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
};
