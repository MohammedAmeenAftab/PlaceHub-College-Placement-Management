import { useState } from "react";
import { Link } from "react-router-dom";
import { FiPlus, FiDownload, FiEye, FiEdit2, FiTrash2, FiUsers } from "react-icons/fi";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import useListParams from "../../hooks/useListParams";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui/Layout";
import { SearchInput, FilterSelect } from "../../components/ui/Form";
import DataTable from "../../components/ui/DataTable";
import Pagination from "../../components/ui/Pagination";
import { ConfirmDialog } from "../../components/ui/Modal";
import { StatusBadge, Avatar } from "../../components/ui/Badges";
import { ErrorState } from "../../components/ui/Feedback";
import { downloadFile, errMsg } from "../../utils/format";
import StudentForm from "./StudentForm";

export default function StudentsPage() {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";
  const base = `/${user.role}`;
  const { filters, setFilter, setPage, sort, toggleSort, params } = useListParams({ search: "", department: "", placed: "" }, "rollNumber:asc");
  const { data, pagination, loading, error, reload } = useFetch("/students", params);
  const { data: meta } = useFetch("/meta");
  const [form, setForm] = useState(null); // null | "new" | student
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const exportCsv = async () => {
    try {
      const filterOnly = Object.fromEntries(Object.entries(params).filter(([k]) => !["page", "limit", "sort"].includes(k)));
      const qs = new URLSearchParams(filterOnly).toString();
      await downloadFile(`/reports/students/export?${qs}`, "students.csv");
      toast.success("Student list exported");
    } catch (e) { toast.error(errMsg(e)); }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/students/${toDelete._id}`);
      toast.success("Student deleted");
      setToDelete(null);
      reload();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const columns = [
    { key: "name", label: "Student", render: (s) => (
      <div className="flex items-center gap-3">
        <Avatar name={s.user?.name} photo={s.user?.photo} />
        <div className="min-w-0"><p className="truncate font-semibold text-slate-800">{s.user?.name}</p><p className="truncate text-xs text-slate-500">{s.user?.email}</p></div>
      </div>
    ) },
    { key: "rollNumber", label: "Roll number", sortable: true },
    { key: "department", label: "Department", sortable: true },
    { key: "cgpa", label: "CGPA", sortable: true },
    { key: "backlogs", label: "Backlogs" },
    { key: "isPlaced", label: "Status", render: (s) => <StatusBadge status={s.isPlaced ? "Placed" : "Unplaced"} /> },
    { key: "actions", label: "Actions", render: (s) => (
      <div className="flex gap-1">
        <Link to={`${base}/students/${s._id}`} className="btn-ghost btn-sm" aria-label={`View ${s.user?.name}`}><FiEye /></Link>
        {isAdmin && <button className="btn-ghost btn-sm" onClick={() => setForm(s)} aria-label={`Edit ${s.user?.name}`}><FiEdit2 /></button>}
        {isAdmin && <button className="btn-ghost btn-sm text-red-600" onClick={() => setToDelete(s)} aria-label={`Delete ${s.user?.name}`}><FiTrash2 /></button>}
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Students" subtitle="Registered students and their academic details."
        actions={<>
          <button className="btn-outline" onClick={exportCsv}><FiDownload /> Export CSV</button>
          {isAdmin && <button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> Add student</button>}
        </>} />

      <div className="card">
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-3">
          <SearchInput value={filters.search} onChange={(v) => setFilter("search", v)} placeholder="Search by name, email or roll number" />
          <FilterSelect value={filters.department} onChange={(v) => setFilter("department", v)} options={meta?.departments || []} placeholder="All departments" />
          <FilterSelect value={filters.placed} onChange={(v) => setFilter("placed", v)} options={[{ value: "true", label: "Placed" }, { value: "false", label: "Not placed" }]} placeholder="Any placement status" />
        </div>
        {error ? <div className="p-4"><ErrorState message={error} onRetry={reload} /></div> : (
          <>
            <DataTable columns={columns} rows={data} loading={loading} sort={sort} onSort={toggleSort}
              emptyTitle="No students found" emptyText="Try a different search or filter." />
            <Pagination pagination={pagination} onPage={setPage} />
          </>
        )}
      </div>

      {form && <StudentForm open student={form === "new" ? null : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
      <ConfirmDialog open={!!toDelete} loading={busy} onCancel={() => setToDelete(null)} onConfirm={remove}
        message={`Delete ${toDelete?.user?.name}? Their account, applications and interviews will be removed permanently.`} />
    </>
  );
}
