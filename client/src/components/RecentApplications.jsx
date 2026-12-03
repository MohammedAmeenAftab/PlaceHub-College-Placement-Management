import { Link } from "react-router-dom";
import { StatusBadge } from "./ui/Badges";
import { fmtDate } from "../utils/format";
import { EmptyState } from "./ui/Feedback";

export default function RecentApplications({ rows, role }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between px-5 pt-5">
        <h3 className="font-bold text-slate-900">Recent applications</h3>
        <Link to={`/${role}/applications`} className="text-sm font-semibold text-brand-600 hover:underline">View all</Link>
      </div>
      {!rows?.length ? <EmptyState title="No applications yet" text="Applications will appear here as students apply." /> : (
        <ul className="mt-3 divide-y divide-slate-100">
          {rows.map((a) => (
            <li key={a._id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">{a.student?.user?.name} <span className="font-normal text-slate-400">({a.student?.rollNumber})</span></p>
                <p className="truncate text-xs text-slate-500">{a.job?.title} at {a.job?.company?.name} on {fmtDate(a.createdAt)}</p>
              </div>
              <StatusBadge status={a.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
