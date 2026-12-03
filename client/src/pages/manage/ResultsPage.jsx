import { FiAward, FiDownload } from "react-icons/fi";
import { toast } from "sonner";
import useFetch from "../../hooks/useFetch";
import useListParams from "../../hooks/useListParams";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui/Layout";
import { FilterSelect } from "../../components/ui/Form";
import DataTable from "../../components/ui/DataTable";
import Pagination from "../../components/ui/Pagination";
import { Avatar } from "../../components/ui/Badges";
import { ErrorState } from "../../components/ui/Feedback";
import { downloadFile, errMsg, fmtDate, money } from "../../utils/format";

export default function ResultsPage() {
  const { user } = useAuth();
  const { filters, setFilter, setPage, params } = useListParams({ department: "" }, "selectedAt:desc");
  const { data, pagination, loading, error, reload } = useFetch("/results", params);
  const { data: meta } = useFetch("/meta");

  const exportCsv = async () => {
    try { await downloadFile("/reports/placements/export", "placements.csv"); } catch (e) { toast.error(errMsg(e)); }
  };

  const columns = [
    { key: "student", label: "Student", render: (r) => (
      <div className="flex items-center gap-3">
        <Avatar name={r.student?.user?.name} photo={r.student?.user?.photo} />
        <div><p className="font-semibold text-slate-800">{r.student?.user?.name} {r.student?.user?._id === user._id && <span className="ml-1 rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold text-brand-700">You</span>}</p><p className="text-xs text-slate-500">{r.student?.rollNumber}</p></div>
      </div>
    ) },
    { key: "department", label: "Department", render: (r) => r.student?.department },
    { key: "company", label: "Company", render: (r) => r.job?.company?.name },
    { key: "job", label: "Role", render: (r) => r.job?.title },
    { key: "package", label: "Package", render: (r) => <span className="font-semibold text-emerald-700">{money(r.job?.packageLpa)}</span> },
    { key: "selectedAt", label: "Selected on", render: (r) => fmtDate(r.selectedAt) },
  ];

  return (
    <>
      <PageHeader title="Placement results" subtitle="Students selected in drives whose results have been published."
        actions={user.role !== "student" && <button className="btn-outline" onClick={exportCsv}><FiDownload /> Export CSV</button>} />
      <div className="card">
        <div className="border-b border-slate-100 p-4 sm:max-w-xs"><FilterSelect value={filters.department} onChange={(v) => setFilter("department", v)} options={meta?.departments || []} placeholder="All departments" /></div>
        {error ? <div className="p-4"><ErrorState message={error} onRetry={reload} /></div> : (
          <>
            <DataTable columns={columns} rows={data} loading={loading} emptyTitle="No results published yet"
              emptyText={user.role === "student" ? "Results appear here after the placement officer publishes them." : "Select students in Applications, then publish results from the job page."} />
            <Pagination pagination={pagination} onPage={setPage} />
          </>
        )}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400"><FiAward /> Only published results are listed.</p>
    </>
  );
}
