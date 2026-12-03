import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiCheckCircle, FiXCircle, FiMapPin, FiClock, FiAward } from "react-icons/fi";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { useAuth } from "../../context/AuthContext";
import { PageLoader, ErrorState, Spinner } from "../../components/ui/Feedback";
import { CompanyLogo, StatusBadge } from "../../components/ui/Badges";
import { ConfirmDialog } from "../../components/ui/Modal";
import { errMsg, fmtDate, money } from "../../utils/format";
import JobForm from "./JobForm";

export default function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: job, loading, error, reload } = useFetch(`/jobs/${id}`);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmApply, setConfirmApply] = useState(false);
  const staff = user.role !== "student";

  if (loading && !job) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const elig = job.eligibility;

  const apply = async () => {
    setBusy(true);
    try {
      await api.post("/applications", { job: job._id });
      toast.success("Application submitted");
      setConfirmApply(false);
      navigate("/student/applications");
    } catch (e) { toast.error(errMsg(e)); setConfirmApply(false); reload(); } finally { setBusy(false); }
  };

  const publish = async () => {
    setBusy(true);
    try { await api.post(`/jobs/${job._id}/publish-results`); toast.success("Results published to students"); reload(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <Link to={`/${user.role}/jobs`} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"><FiArrowLeft /> All jobs</Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            <div className="flex items-start gap-4">
              <CompanyLogo company={job.company} size="h-14 w-14" />
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-extrabold text-slate-900">{job.title}</h1>
                <Link to={`/${user.role}/companies/${job.company?._id}`} className="text-sm font-semibold text-brand-600 hover:underline">{job.company?.name}</Link>
              </div>
              <StatusBadge status={job.status} />
            </div>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5"><FiMapPin /> {job.location}</span>
              <span className="inline-flex items-center gap-1.5"><FiClock /> Apply by {fmtDate(job.deadline)}</span>
              <span>{job.employmentType}</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700"><FiAward /> {money(job.packageLpa)}</span>
            </div>
            <h2 className="mb-2 mt-6 font-bold text-slate-900">About the role</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{job.description}</p>
            {job.requiredSkills?.length > 0 && (
              <>
                <h2 className="mb-2 mt-6 font-bold text-slate-900">Required skills</h2>
                <div className="flex flex-wrap gap-2">{job.requiredSkills.map((s) => <span key={s} className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{s}</span>)}</div>
              </>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="mb-3 font-bold text-slate-900">Eligibility criteria</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Minimum CGPA</dt><dd className="font-semibold">{job.minCgpa}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Maximum backlogs</dt><dd className="font-semibold">{job.maxBacklogs}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Departments</dt><dd className="text-right font-semibold">{job.eligibleDepartments?.length ? job.eligibleDepartments.join(", ") : "All"}</dd></div>
            </dl>
          </div>

          {!staff && (
            <div className="card p-6">
              <h2 className="mb-3 font-bold text-slate-900">Your eligibility</h2>
              {job.applicationStatus ? (
                <div className="space-y-2"><p className="text-sm text-slate-600">You have applied for this job.</p><StatusBadge status={job.applicationStatus} /><Link to="/student/applications" className="btn-outline mt-3 w-full">Track application</Link></div>
              ) : elig.eligible ? (
                <>
                  <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><FiCheckCircle /> You meet every requirement.</p>
                  <button className="btn-primary mt-4 w-full" onClick={() => setConfirmApply(true)}>Apply for this job</button>
                </>
              ) : (
                <>
                  <p className="flex items-center gap-2 text-sm font-semibold text-red-700"><FiXCircle /> You cannot apply for this job</p>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600">{elig.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                  <p className="mt-3 text-xs text-slate-500">If your CGPA or backlogs have changed, update them in <Link className="font-semibold text-brand-600" to="/student/profile">your profile</Link>.</p>
                </>
              )}
            </div>
          )}

          {staff && (
            <div className="card space-y-3 p-6">
              <h2 className="font-bold text-slate-900">Manage</h2>
              <p className="text-sm text-slate-600">{job.applicationsCount} application(s) received.</p>
              <Link to={`/${user.role}/applications?job=${job._id}`} className="btn-primary w-full">Review applications</Link>
              <button className="btn-outline w-full" onClick={() => setEditing(true)}>Edit job</button>
              <button className="btn-outline w-full" onClick={publish} disabled={busy || job.resultsPublished}>
                {busy && <Spinner className="h-4 w-4" />} {job.resultsPublished ? "Results published" : "Publish results"}
              </button>
              {!job.resultsPublished && <p className="text-xs text-slate-500">Publishing needs at least one selected student and notifies everyone who applied.</p>}
            </div>
          )}
        </div>
      </div>

      {editing && <JobForm job={job} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload(); }} />}
      <ConfirmDialog open={confirmApply} loading={busy} title="Apply for this job?" confirmText="Submit application" variant="primary" onCancel={() => setConfirmApply(false)} onConfirm={apply}
        message={`You are applying for ${job.title} at ${job.company?.name}. You can only apply once.`} />
    </>
  );
}
