import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

export default function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.total === 0) return null;
  const { page, limit, total, pages } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-500 sm:flex-row">
      <span>Showing {from}-{to} of {total}</span>
      {pages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><FiChevronLeft /></button>
          {nums.map((n) => (
            <button key={n} onClick={() => onPage(n)} aria-current={n === page ? "page" : undefined}
              className={`h-8 min-w-8 rounded-lg px-2 text-xs font-semibold ${n === page ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              {n}
            </button>
          ))}
          <button className="btn-ghost btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><FiChevronRight /></button>
        </nav>
      )}
    </div>
  );
}
