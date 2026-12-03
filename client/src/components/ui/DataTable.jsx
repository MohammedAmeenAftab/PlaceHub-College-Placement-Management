import { FiArrowUp, FiArrowDown } from "react-icons/fi";
import { EmptyState } from "./Feedback";

// columns: [{ key, label, render?(row), sortable?, className? }]   sort: "field:asc|desc"
export default function DataTable({ columns, rows, loading, sort, onSort, emptyTitle, emptyText, emptyAction, rowKey = "_id" }) {
  const [sortField, sortDir] = (sort || "").split(":");
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={`px-4 py-3 ${c.className || ""}`}>
                {c.sortable && onSort ? (
                  <button className="inline-flex items-center gap-1 hover:text-slate-800" onClick={() => onSort(c.key)}>
                    {c.label}
                    {sortField === c.key && (sortDir === "asc" ? <FiArrowUp /> : <FiArrowDown />)}
                  </button>
                ) : (
                  c.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {loading &&
            Array.from({ length: 5 }, (_, i) => (
              <tr key={i}>
                {columns.map((c) => (
                  <td key={c.key} className="px-4 py-3.5"><div className="h-4 animate-pulse rounded bg-slate-100" /></td>
                ))}
              </tr>
            ))}
          {!loading &&
            rows?.map((row) => (
              <tr key={row[rowKey]} className="hover:bg-slate-50/60">
                {columns.map((c) => (
                  <td key={c.key} className={`px-4 py-3 align-middle ${c.className || ""}`}>
                    {c.render ? c.render(row) : row[c.key] ?? "-"}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
      {!loading && !rows?.length && <EmptyState title={emptyTitle} text={emptyText} action={emptyAction} />}
    </div>
  );
}
