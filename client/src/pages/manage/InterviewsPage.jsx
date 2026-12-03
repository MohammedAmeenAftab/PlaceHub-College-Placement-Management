import { useState } from "react";
import { FiEdit2, FiTrash2, FiCalendar, FiMapPin } from "react-icons/fi";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import useListParams from "../../hooks/useListParams";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui/Layout";
import { FilterSelect } from "../../components/ui/Form";
import DataTable from "../../components/ui/DataTable";
import Pagination from "../../components/ui/Pagination";
import { ConfirmDialog } from "../../components/ui/Modal";
import { StatusBadge, CompanyLogo } from "../../components/ui/Badges";
import { EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import InterviewForm from "./InterviewForm";
import { errMsg, fmtDateTime } from "../../utils/format";

const Where = ({ i }) =>
  /^https?:\/\//.test(i.location || "") ? <a className="font-semibold text-brand-600 hover:underline" href={i.location} target="_blank" rel="noreferrer">Join meeting</a> : <span>{i.location || "To be announced"}</span>;

function StudentInterviews() {
  const { data, loading, error, reload } = useFetch("/interviews/my");
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading && !data) return <PageLoader />;
  if (!data.length) return <div className="card"><EmptyState icon={FiCalendar} title="No interviews yet" text="When an officer schedules an interview for you, it will appear here." /></div>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {data.map((i) => (
        <div key={i._id} className="card p-5">
          <div className="flex items-start gap-3">
            <CompanyLogo company={i.job?.company} />
            <div className="min-w-0 flex-1"><p className="truncate font-bold text-slate-900">{i.job?.title}</p><p className="text-sm text-slate-500">{i.job?.company?.name}, {i.round} round</p></div>
            <StatusBadge status={i.status} />
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-violet-700"><FiCalendar /> {fmtDateTime(i.scheduledAt)}</p>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><FiMapPin /> {i.mode}: <Where i={i} /></p>
          {i.result !== "Pending" && <div className="mt-3 flex items-center gap-2 text-sm">Result: <StatusBadge status={i.result} /></div>}
          {i.feedback && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{i.feedback}</p>}
        </div>
      ))}
    </div>
  );
}

function StaffInterviews() {
  const { filters, setFilter, setPage, params } = useListParams({ status: "", upcoming: "" }, "scheduledAt:asc");
  const { data, pagination, loading, error, reload } = useFetch("/interviews", params);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/interviews/${toDelete._id}`); toast.success("Interview deleted"); setToDelete(null); reload(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const columns = [
    { key: "student", label: "Student", render: (i) => <div><p className="font-semibold text-slate-800">{i.student?.user?.name}</p><p className="text-xs text-slate-500">{i.student?.rollNumber}</p></div> },
    { key: "job", label: "Job", render: (i) => <div><p className="font-medium">{i.job?.title}</p><p className="text-xs text-slate-500">{i.job?.company?.name}</p></div> },
    { key: "scheduledAt", label: "When", render: (i) => <div><p className="font-medium">{fmtDateTime(i.scheduledAt)}</p><p className="text-xs text-slate-500">{i.round}, {i.mode}</p></div> },
    { key: "location", label: "Where", render: (i) => <Where i={i} /> },
    { key: "status", label: "Status", render: (i) => <StatusBadge status={i.status} /> },
    { key: "result", label: "Result", render: (i) => <StatusBadge status={i.result} /> },
    { key: "actions", label: "", render: (i) => (
      <div className="flex gap-1">
        <button className="btn-ghost btn-sm" onClick={() => setEditing(i)} aria-label="Edit interview"><FiEdit2 /></button>
        <button className="btn-ghost btn-sm text-red-600" onClick={() => setToDelete(i)} aria-label="Delete interview"><FiTrash2 /></button>
      </div>
    ) },
  ];

  return (
    <>
      <div className="card">
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-3">
          <FilterSelect value={filters.status} onChange={(v) => setFilter("status", v)} options={["Scheduled", "Completed", "Cancelled"]} placeholder="All statuses" />
          <label className="inline-flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="h-4 w-4" checked={filters.upcoming === "true"} onChange={(e) => setFilter("upcoming", e.target.checked ? "true" : "")} /> Upcoming only</label>
        </div>
        {error ? <div className="p-4"><ErrorState message={error} onRetry={reload} /></div> : (
          <>
            <DataTable columns={columns} rows={data} loading={loading} emptyTitle="No interviews found" emptyText="Shortlist a student in Applications, then use Schedule interview." />
            <Pagination pagination={pagination} onPage={setPage} />
          </>
        )}
      </div>
      {editing && <InterviewForm interview={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      <ConfirmDialog open={!!toDelete} loading={busy} onCancel={() => setToDelete(null)} onConfirm={remove} message="Delete this interview? If it is the last scheduled one, the application goes back to Shortlisted." />
    </>
  );
}

export default function InterviewsPage() {
  const { user } = useAuth();
  const student = user.role === "student";
  return (
    <>
      <PageHeader title="Interviews" subtitle={student ? "Your scheduled and completed interviews." : "Schedule, update and track interviews."} />
      {student ? <StudentInterviews /> : <StaffInterviews />}
    </>
  );
}
