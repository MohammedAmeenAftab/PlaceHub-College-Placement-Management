import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft, FiDownload, FiMail, FiPhone } from "react-icons/fi";
import { toast } from "sonner";
import useFetch from "../../hooks/useFetch";
import { useAuth } from "../../context/AuthContext";
import { PageLoader, ErrorState } from "../../components/ui/Feedback";
import { StatusBadge, Avatar, ProgressBar } from "../../components/ui/Badges";
import { downloadFile, errMsg, fmtDate, money } from "../../utils/format";

const Info = ({ label, value }) => (
  <div><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-0.5 text-sm font-semibold text-slate-800">{value ?? "-"}</dd></div>
);

export default function StudentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: s, loading, error, reload } = useFetch(`/students/${id}`);
  const apps = useFetch("/applications", { search: s?.rollNumber, limit: 50 }, { enabled: !!s });
  const [downloading, setDownloading] = useState(false);

  if (loading && !s) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const resume = async () => {
    setDownloading(true);
    try { await downloadFile(`/students/${s._id}/resume`, `${s.rollNumber}-resume.pdf`); } catch (e) { toast.error(errMsg(e)); } finally { setDownloading(false); }
  };

  return (
    <>
      <Link to={`/${user.role}/students`} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"><FiArrowLeft /> All students</Link>

      <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <Avatar name={s.user?.name} photo={s.user?.photo} size="h-20 w-20" text="text-2xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900">{s.user?.name}</h1>
            <StatusBadge status={s.isPlaced ? "Placed" : "Unplaced"} />
            {s.user?.isActive === false && <StatusBadge status="Closed" />}
          </div>
          <p className="text-sm text-slate-500">{s.rollNumber}, {s.department}, batch {s.batch}</p>
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1"><FiMail /> {s.user?.email}</span>
            {s.user?.phone && <span className="inline-flex items-center gap-1"><FiPhone /> {s.user.phone}</span>}
          </div>
          {s.isPlaced && <p className="mt-2 text-sm font-medium text-emerald-700">Placed at {s.placedCompany?.name} ({money(s.placedPackage)})</p>}
        </div>
        <div className="w-full sm:w-44">
          <p className="mb-1 text-xs text-slate-500">Profile {s.profileCompletion}% complete</p>
          <ProgressBar value={s.profileCompletion} />
          <button className="btn-outline mt-3 w-full" onClick={resume} disabled={!s.resume?.file || downloading}>
            <FiDownload /> {s.resume?.file ? "Download resume" : "No resume"}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="mb-4 font-bold text-slate-900">Academic details</h2>
          <dl className="grid grid-cols-2 gap-4">
            <Info label="CGPA" value={s.cgpa} />
            <Info label="Active backlogs" value={s.backlogs} />
            <Info label="10th percentage" value={s.tenthPercentage != null ? `${s.tenthPercentage}%` : null} />
            <Info label="12th percentage" value={s.twelfthPercentage != null ? `${s.twelfthPercentage}%` : null} />
            <Info label="Date of birth" value={s.dob ? fmtDate(s.dob) : null} />
            <Info label="Gender" value={s.gender} />
            <div className="col-span-2"><Info label="Address" value={s.address} /></div>
          </dl>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 font-bold text-slate-900">Skills</h2>
          {s.skills?.length ? <div className="flex flex-wrap gap-2">{s.skills.map((k) => <span key={k} className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{k}</span>)}</div> : <p className="text-sm text-slate-500">No skills added.</p>}
          <h2 className="mb-3 mt-6 font-bold text-slate-900">Certifications</h2>
          {s.certifications?.length ? (
            <ul className="space-y-2">{s.certifications.map((c) => <li key={c._id} className="text-sm"><span className="font-semibold">{c.name}</span> <span className="text-slate-500">{[c.issuer, c.year].filter(Boolean).join(", ")}</span></li>)}</ul>
          ) : <p className="text-sm text-slate-500">No certifications added.</p>}
        </div>

        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-4 font-bold text-slate-900">Projects</h2>
          {s.projects?.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {s.projects.map((p) => (
                <div key={p._id} className="rounded-xl border border-slate-200 p-4">
                  <p className="font-semibold text-slate-800">{p.title}</p>
                  {p.description && <p className="mt-1 text-sm text-slate-600">{p.description}</p>}
                  {p.technologies?.length > 0 && <p className="mt-2 text-xs text-slate-500">{p.technologies.join(", ")}</p>}
                  {p.link && <a className="mt-2 inline-block text-xs font-semibold text-brand-600 hover:underline" href={p.link} target="_blank" rel="noreferrer">Open project link</a>}
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">No projects added.</p>}
        </div>

        <div className="card lg:col-span-2">
          <h2 className="px-6 pt-6 font-bold text-slate-900">Applications</h2>
          {apps.loading ? <p className="p-6 text-sm text-slate-500">Loading...</p> : !apps.data?.length ? <p className="p-6 text-sm text-slate-500">This student has not applied to any job.</p> : (
            <ul className="mt-3 divide-y divide-slate-100">
              {apps.data.filter((a) => a.student?._id === s._id).map((a) => (
                <li key={a._id} className="flex items-center justify-between gap-3 px-6 py-3">
                  <div><p className="text-sm font-semibold">{a.job?.title}</p><p className="text-xs text-slate-500">{a.job?.company?.name}, applied {fmtDate(a.createdAt)}</p></div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
