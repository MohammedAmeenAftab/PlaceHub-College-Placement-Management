import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiDownload, FiSettings, FiX } from "react-icons/fi";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import useListParams from "../../hooks/useListParams";
import { PageHeader } from "../../components/ui/Layout";
import { SearchInput, FilterSelect } from "../../components/ui/Form";
import DataTable from "../../components/ui/DataTable";
import Pagination from "../../components/ui/Pagination";
import { Modal } from "../../components/ui/Modal";
import { StatusBadge, Avatar } from "../../components/ui/Badges";
import { ErrorState, PageLoader, Spinner } from "../../components/ui/Feedback";
import ApplicationTimeline from "../../components/ApplicationTimeline";
import InterviewForm from "./InterviewForm";
import { downloadFile, errMsg, fmtDate, money } from "../../utils/format";

function ReviewModal({ id, onClose, onChanged }) {
  const { data: app, loading, error, reload } = useFetch(`/applications/${id}`);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [scheduling, setScheduling] = useState(false);

  const setStatus = async (status) => {
    setBusy(status);
    try {
      await api.put(`/applications/${id}/status`, { status, note: note || undefined });
      toast.success(`Application marked as ${status}`);
      setNote("");
      await reload();
      onChanged();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(""); }
  };

  const resume = async () => {
    try { await downloadFile(`/students/${app.student._id}/resume`, "resume.pdf"); } catch (e) { toast.error(errMsg(e)); }
  };

  const actions = [
    { status: "Under Review", cls: "btn-outline" },
    { status: "Shortlisted", cls: "btn-outline" },
    { status: "Selected", cls: "btn-primary" },
    { status: "Rejected", cls: "btn-danger" },
  ];

  return (
    <Modal open onClose={onClose} title="Review application" size="lg">
      {loading && !app ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <div className="flex items-center gap-3">
              <Avatar name={app.student.user?.name} photo={app.student.user?.photo} size="h-12 w-12" />
              <div><p className="font-bold text-slate-900">{app.student.user?.name}</p><p className="text-xs text-slate-500">{app.student.rollNumber}, {app.student.department}</p></div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-slate-500">CGPA</dt><dd className="font-semibold">{app.student.cgpa}</dd></div>
              <div><dt className="text-xs text-slate-500">Backlogs</dt><dd className="font-semibold">{app.student.backlogs}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-slate-500">Email</dt><dd className="break-all font-semibold">{app.student.user?.email}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-slate-500">Applied for</dt><dd className="font-semibold">{app.job?.title} at {app.job?.company?.name} ({money(app.job?.packageLpa)})</dd></div>
            </dl>
            <button className="btn-outline btn-sm mt-4" onClick={resume} disabled={!app.student.resume?.file}><FiDownload /> {app.student.resume?.file ? "Download resume" : "No resume uploaded"}</button>

            <div className="mt-6">
              <label className="field-label" htmlFor="note">Note for the student (optional)</label>
              <textarea id="note" rows={2} className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
              <div className="mt-3 flex flex-wrap gap-2">
                {actions.map((a) => (
                  <button key={a.status} className={`${a.cls} btn-sm`} disabled={!!busy || app.status === a.status} onClick={() => setStatus(a.status)}>
                    {busy === a.status && <Spinner className="h-3 w-3" />} {a.status === "Shortlisted" ? "Shortlist" : a.status === "Rejected" ? "Reject" : a.status === "Selected" ? "Select" : "Mark under review"}
                  </button>
                ))}
                {["Shortlisted", "Interview Scheduled"].includes(app.status) && (
                  <button className="btn-outline btn-sm border-violet-300 text-violet-700" onClick={() => setScheduling(true)}>Schedule interview</button>
                )}
              </div>
            </div>
          </div>
          <div>
            <div className="mb-4 flex items-center gap-2"><h3 className="font-bold text-slate-900">Progress</h3><StatusBadge status={app.status} /></div>
            <ApplicationTimeline history={app.history} />
          </div>
        </div>
      )}
      {scheduling && app && <InterviewForm application={app} onClose={() => setScheduling(false)} onSaved={() => { setScheduling(false); reload(); onChanged(); }} />}
    </Modal>
  );
}

export default function ApplicationsPage() {
  const [sp, setSp] = useSearchParams();
  const jobId = sp.get("job") || "";
  const { filters, setFilter, setPage, params } = useListParams({ search: "", status: "", department: "" }, "createdAt:desc");
  const query = { ...params, ...(jobId ? { job: jobId } : {}) };
  const { data, pagination, loading, error, reload } = useFetch("/applications", query);
  const { data: meta } = useFetch("/meta");
  const [reviewId, setReviewId] = useState(null);

  const exportPlacements = async () => {
    try { await downloadFile("/reports/placements/export", "placements.csv"); toast.success("Placement report exported"); } catch (e) { toast.error(errMsg(e)); }
  };

  const columns = [
    { key: "student", label: "Student", render: (a) => (
      <div className="flex items-center gap-3"><Avatar name={a.student?.user?.name} photo={a.student?.user?.photo} /><div><p className="font-semibold text-slate-800">{a.student?.user?.name}</p><p className="text-xs text-slate-500">{a.student?.rollNumber}, {a.student?.department}, CGPA {a.student?.cgpa}</p></div></div>
    ) },
    { key: "job", label: "Job", render: (a) => <div><p className="font-medium text-slate-800">{a.job?.title}</p><p className="text-xs text-slate-500">{a.job?.company?.name}</p></div> },
    { key: "createdAt", label: "Applied", render: (a) => fmtDate(a.createdAt) },
    { key: "status", label: "Status", render: (a) => <StatusBadge status={a.status} /> },
    { key: "actions", label: "", render: (a) => <button className="btn-outline btn-sm" onClick={() => setReviewId(a._id)}><FiSettings /> Review</button> },
  ];

  return (
    <>
      <PageHeader title="Applications" subtitle="Review applicants, shortlist, schedule interviews and select students."
        actions={<button className="btn-outline" onClick={exportPlacements}><FiDownload /> Export placements</button>} />
      {jobId && (
        <button className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700" onClick={() => setSp({})}>
          Showing one job only <FiX />
        </button>
      )}
      <div className="card">
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-3">
          <SearchInput value={filters.search} onChange={(v) => setFilter("search", v)} placeholder="Search student name or roll number" />
          <FilterSelect value={filters.status} onChange={(v) => setFilter("status", v)} options={meta?.applicationStatuses || []} placeholder="All statuses" />
          <FilterSelect value={filters.department} onChange={(v) => setFilter("department", v)} options={meta?.departments || []} placeholder="All departments" />
        </div>
        {error ? <div className="p-4"><ErrorState message={error} onRetry={reload} /></div> : (
          <>
            <DataTable columns={columns} rows={data} loading={loading} emptyTitle="No applications found" emptyText="Applications appear here as soon as students apply to a job." />
            <Pagination pagination={pagination} onPage={setPage} />
          </>
        )}
      </div>
      {reviewId && <ReviewModal id={reviewId} onClose={() => setReviewId(null)} onChanged={reload} />}
    </>
  );
}
