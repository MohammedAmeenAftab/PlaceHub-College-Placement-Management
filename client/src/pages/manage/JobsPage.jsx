import { useState } from "react";
import { Link } from "react-router-dom";
import { FiPlus, FiEdit2, FiTrash2, FiMapPin, FiClock, FiCheckCircle, FiAlertCircle, FiLayers } from "react-icons/fi";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import useListParams from "../../hooks/useListParams";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui/Layout";
import { SearchInput, FilterSelect } from "../../components/ui/Form";
import Pagination from "../../components/ui/Pagination";
import { ConfirmDialog } from "../../components/ui/Modal";
import { CompanyLogo, StatusBadge } from "../../components/ui/Badges";
import { EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import { errMsg, fmtDate, money } from "../../utils/format";
import JobForm from "./JobForm";

export function JobCard({ job, role, onEdit, onDelete }) {
  const staff = role !== "student";
  const elig = job.eligibility;
  return (
    <div className="card flex flex-col p-5">
      <div className="flex items-start gap-3">
        <CompanyLogo company={job.company} />
        <div className="min-w-0 flex-1">
          <Link to={`/${role}/jobs/${job._id}`} className="block truncate font-bold text-slate-900 hover:text-brand-600">{job.title}</Link>
          <p className="truncate text-sm text-slate-500">{job.company?.name}</p>
        </div>
        <StatusBadge status={job.status} />
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1"><FiMapPin /> {job.location}</span>
        <span className="inline-flex items-center gap-1"><FiClock /> Apply by {fmtDate(job.deadline)}</span>
        <span>{job.employmentType}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">{money(job.packageLpa)}</span>
        <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-600">Min CGPA {job.minCgpa}</span>
        <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-600">{job.eligibleDepartments?.length ? job.eligibleDepartments.join(", ") : "All departments"}</span>
      </div>

      <div className="mt-4 flex flex-1 items-end justify-between gap-2">
        {staff ? (
          <>
            <p className="text-xs text-slate-500">{job.applicationsCount} application{job.applicationsCount === 1 ? "" : "s"}</p>
            <div className="flex gap-1">
              <Link to={`/${role}/jobs/${job._id}`} className="btn-outline btn-sm">Details</Link>
              <button className="btn-ghost btn-sm" onClick={() => onEdit(job)} aria-label={`Edit ${job.title}`}><FiEdit2 /></button>
              <button className="btn-ghost btn-sm text-red-600" onClick={() => onDelete(job)} aria-label={`Delete ${job.title}`}><FiTrash2 /></button>
            </div>
          </>
        ) : (
          <>
            {job.applicationStatus ? <StatusBadge status={job.applicationStatus} />
              : elig?.eligible ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><FiCheckCircle /> You are eligible</span>
              : <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700"><FiAlertCircle /> Not eligible</span>}
            <Link to={`/${role}/jobs/${job._id}`} className="btn-outline btn-sm">{job.applicationStatus ? "View" : "View and apply"}</Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function JobsPage() {
  const { user } = useAuth();
  const staff = user.role !== "student";
  const { filters, setFilter, setPage, params } = useListParams({ search: "", employmentType: "", department: "", openOnly: "", eligibleOnly: "" }, "createdAt:desc", 9);
  const { data, pagination, loading, error, reload } = useFetch("/jobs", params);
  const { data: meta } = useFetch("/meta");
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/jobs/${toDelete._id}`); toast.success("Job deleted"); setToDelete(null); reload(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Jobs" subtitle={staff ? "Openings posted for students." : "Openings you can apply to. Eligibility is checked against your profile."}
        actions={staff && <button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> Create job</button>} />

      <div className="card mb-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput value={filters.search} onChange={(v) => setFilter("search", v)} placeholder="Search title, company, skill or city" />
        <FilterSelect value={filters.employmentType} onChange={(v) => setFilter("employmentType", v)} options={meta?.employmentTypes || []} placeholder="All job types" />
        <FilterSelect value={filters.department} onChange={(v) => setFilter("department", v)} options={meta?.departments || []} placeholder="All departments" />
        <div className="flex flex-col justify-center gap-1 text-sm text-slate-700">
          <label className="inline-flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={filters.openOnly === "true"} onChange={(e) => setFilter("openOnly", e.target.checked ? "true" : "")} /> Open for applications</label>
          {!staff && <label className="inline-flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={filters.eligibleOnly === "true"} onChange={(e) => setFilter("eligibleOnly", e.target.checked ? "true" : "")} /> Only jobs I am eligible for</label>}
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <PageLoader /> : !data?.length ? (
        <div className="card"><EmptyState icon={FiLayers} title="No jobs found" text="Try clearing a filter or searching for something else."
          action={staff && <button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> Create job</button>} /></div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.map((j) => <JobCard key={j._id} job={j} role={user.role} onEdit={setForm} onDelete={setToDelete} />)}
          </div>
          <div className="card mt-5"><Pagination pagination={pagination} onPage={setPage} /></div>
        </>
      )}

      {form && <JobForm job={form === "new" ? null : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
      <ConfirmDialog open={!!toDelete} loading={busy} onCancel={() => setToDelete(null)} onConfirm={remove}
        message={`Delete "${toDelete?.title}"? All ${toDelete?.applicationsCount || 0} application(s) and interviews for this job will be deleted too.`} />
    </>
  );
}
