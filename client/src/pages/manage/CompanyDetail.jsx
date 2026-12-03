import { Link, useParams } from "react-router-dom";
import { FiArrowLeft, FiGlobe, FiMail, FiMapPin, FiPhone, FiUser } from "react-icons/fi";
import useFetch from "../../hooks/useFetch";
import { useAuth } from "../../context/AuthContext";
import { PageLoader, ErrorState, EmptyState } from "../../components/ui/Feedback";
import { CompanyLogo } from "../../components/ui/Badges";
import { fmtDate, money } from "../../utils/format";

export default function CompanyDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: c, loading, error, reload } = useFetch(`/companies/${id}`);
  if (loading && !c) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <>
      <Link to={`/${user.role}/companies`} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"><FiArrowLeft /> All companies</Link>
      <div className="card flex flex-col gap-5 p-6 sm:flex-row">
        <CompanyLogo company={c} size="h-20 w-20" />
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold text-slate-900">{c.name}</h1>
          <p className="text-sm text-slate-500">{c.industry || "Industry not set"}</p>
          {c.description && <p className="mt-3 max-w-2xl text-sm text-slate-700">{c.description}</p>}
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
            {c.location && <span className="inline-flex items-center gap-1.5"><FiMapPin /> {c.location}</span>}
            {c.website && <a className="inline-flex items-center gap-1.5 hover:text-brand-600" href={c.website} target="_blank" rel="noreferrer"><FiGlobe /> {c.website.replace(/^https?:\/\//, "")}</a>}
          </div>
        </div>
        {user.role !== "student" && (c.hrName || c.hrEmail || c.hrPhone) && (
          <div className="rounded-xl bg-slate-50 p-4 text-sm sm:w-64">
            <p className="mb-2 font-semibold text-slate-800">HR contact</p>
            {c.hrName && <p className="flex items-center gap-2 text-slate-600"><FiUser /> {c.hrName}</p>}
            {c.hrEmail && <p className="mt-1 flex items-center gap-2 break-all text-slate-600"><FiMail /> {c.hrEmail}</p>}
            {c.hrPhone && <p className="mt-1 flex items-center gap-2 text-slate-600"><FiPhone /> {c.hrPhone}</p>}
          </div>
        )}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold text-slate-900">Open positions</h2>
      {!c.openJobs.length ? <div className="card"><EmptyState title="No open positions" text="This company has no jobs open for applications right now." /></div> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {c.openJobs.map((j) => (
            <Link key={j._id} to={`/${user.role}/jobs/${j._id}`} className="card p-5 transition hover:border-brand-300">
              <p className="font-bold text-slate-900">{j.title}</p>
              <p className="mt-1 text-sm text-slate-500">{j.location}, {j.employmentType}</p>
              <p className="mt-3 text-sm"><span className="font-semibold text-emerald-700">{money(j.packageLpa)}</span> <span className="text-slate-400">Apply by {fmtDate(j.deadline)}</span></p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
