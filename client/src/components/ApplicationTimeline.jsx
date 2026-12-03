import { StatusBadge } from "./ui/Badges";
import { fmtDateTime } from "../utils/format";

// Full status history of one application (oldest first)
export default function ApplicationTimeline({ history = [] }) {
  return (
    <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5">
      {history.map((h, i) => (
        <li key={h._id || i} className="relative">
          <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-4 ring-white ${i === history.length - 1 ? "bg-brand-600" : "bg-slate-300"}`} />
          <div className="flex flex-wrap items-center gap-2"><StatusBadge status={h.status} /><span className="text-xs text-slate-500">{fmtDateTime(h.changedAt)}</span></div>
          {h.note && <p className="mt-1 text-sm text-slate-600">{h.note}</p>}
          {h.changedBy?.name && <p className="text-xs text-slate-400">by {h.changedBy.name}</p>}
        </li>
      ))}
    </ol>
  );
}
