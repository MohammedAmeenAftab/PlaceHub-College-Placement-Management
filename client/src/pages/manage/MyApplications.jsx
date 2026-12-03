import { useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronDown, FiFileText } from "react-icons/fi";
import useFetch from "../../hooks/useFetch";
import useListParams from "../../hooks/useListParams";
import { PageHeader } from "../../components/ui/Layout";
import { FilterSelect } from "../../components/ui/Form";
import Pagination from "../../components/ui/Pagination";
import { StatusBadge, CompanyLogo } from "../../components/ui/Badges";
import { EmptyState, ErrorState, PageLoader } from "../../components/ui/Feedback";
import ApplicationTimeline from "../../components/ApplicationTimeline";
import { fmtDate, money } from "../../utils/format";

function Row({ app }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card">
      <button className="flex w-full items-center gap-4 p-5 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <CompanyLogo company={app.job?.company} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-slate-900">{app.job?.title}</p>
          <p className="truncate text-sm text-slate-500">{app.job?.company?.name}, {money(app.job?.packageLpa)}, applied {fmtDate(app.createdAt)}</p>
        </div>
        <StatusBadge status={app.status} />
        <FiChevronDown className={`shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-slate-100 px-5 py-5">
          <h3 className="mb-4 text-sm font-bold text-slate-900">Application progress</h3>
          <ApplicationTimeline history={app.history} />
          <Link to={`/student/jobs/${app.job?._id}`} className="btn-outline btn-sm mt-5">View job</Link>
        </div>
      )}
    </div>
  );
}

export default function MyApplications() {
  const { filters, setFilter, setPage, params } = useListParams({ status: "" }, "createdAt:desc");
  const { data, pagination, loading, error, reload } = useFetch("/applications/my-applications", params);
  const { data: meta } = useFetch("/meta");

  return (
    <>
      <PageHeader title="My applications" subtitle="Open an application to see every step so far." />
      <div className="mb-5 sm:max-w-xs"><FilterSelect value={filters.status} onChange={(v) => setFilter("status", v)} options={meta?.applicationStatuses || []} placeholder="All statuses" /></div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <PageLoader /> : !data?.length ? (
        <div className="card"><EmptyState icon={FiFileText} title="No applications yet" text="Find a job you are eligible for and apply." action={<Link to="/student/jobs" className="btn-primary">Browse jobs</Link>} /></div>
      ) : (
        <>
          <div className="space-y-4">{data.map((a) => <Row key={a._id} app={a} />)}</div>
          <div className="card mt-5"><Pagination pagination={pagination} onPage={setPage} /></div>
        </>
      )}
    </>
  );
}
