import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiSearch, FiBriefcase, FiLayers, FiUser } from "react-icons/fi";
import api from "../../services/api";
import useDebounce from "../../hooks/useDebounce";
import useClickOutside from "../../hooks/useClickOutside";
import { useAuth } from "../../context/AuthContext";
import { Spinner } from "../ui/Feedback";

export default function GlobalSearch() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const ref = useRef(null);
  const term = useDebounce(q.trim(), 300);
  useClickOutside(ref, () => setOpen(false));

  useEffect(() => {
    if (term.length < 2) { setResults(null); return undefined; }
    let cancelled = false;
    setLoading(true);
    api.get("/search", { params: { q: term } })
      .then((r) => !cancelled && setResults(r.data.data))
      .catch(() => !cancelled && setResults(null))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [term]);

  const go = (path) => { setOpen(false); setQ(""); navigate(`/${user.role}/${path}`); };
  const groups = results && [
    { title: "Companies", icon: FiBriefcase, items: results.companies.map((c) => ({ id: c._id, label: c.name, sub: c.industry, path: `companies/${c._id}` })) },
    { title: "Jobs", icon: FiLayers, items: results.jobs.map((j) => ({ id: j._id, label: j.title, sub: j.location, path: `jobs/${j._id}` })) },
    { title: "Students", icon: FiUser, items: results.students.map((s) => ({ id: s._id, label: s.user?.name, sub: s.rollNumber, path: `students/${s._id}` })) },
  ].filter((g) => g.items.length);

  return (
    <div className="relative w-full max-w-md" ref={ref}>
      <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100"
        placeholder="Search companies, jobs, students..."
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        aria-label="Global search"
      />
      {open && term.length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          {loading && <div className="flex justify-center p-4"><Spinner /></div>}
          {!loading && groups?.length === 0 && <p className="p-4 text-center text-sm text-slate-500">No matches for "{term}"</p>}
          {!loading && groups?.map((g) => (
            <div key={g.title} className="mb-1">
              <p className="px-2 py-1 text-xs font-semibold text-slate-400">{g.title}</p>
              {g.items.map((it) => (
                <button key={it.id} onClick={() => go(it.path)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50">
                  <g.icon className="shrink-0 text-brand-600" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-800">{it.label}</span>
                    {it.sub && <span className="block truncate text-xs text-slate-500">{it.sub}</span>}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
