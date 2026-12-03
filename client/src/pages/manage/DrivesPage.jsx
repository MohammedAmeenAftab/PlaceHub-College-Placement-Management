import { useState } from "react";
import { useForm } from "react-hook-form";
import { FiPlus, FiEdit2, FiTrash2, FiCalendar, FiMapPin, FiFlag } from "react-icons/fi";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import useListParams from "../../hooks/useListParams";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui/Layout";
import { SearchInput, FilterSelect, Field } from "../../components/ui/Form";
import Pagination from "../../components/ui/Pagination";
import { Modal, ConfirmDialog } from "../../components/ui/Modal";
import { CompanyLogo, StatusBadge } from "../../components/ui/Badges";
import { EmptyState, ErrorState, PageLoader, Spinner } from "../../components/ui/Feedback";
import { errMsg, fmtDate, toDateInput } from "../../utils/format";

function DriveForm({ drive, onClose, onSaved }) {
  const editing = !!drive;
  const { data: meta } = useFetch("/meta");
  const { data: companies } = useFetch("/companies", { limit: 100, sort: "name:asc" });
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    defaultValues: drive
      ? { title: drive.title, company: drive.company?._id, date: toDateInput(drive.date), venue: drive.venue || "", description: drive.description || "", status: drive.status, eligibleDepartments: drive.eligibleDepartments || [] }
      : { status: "Upcoming", eligibleDepartments: [] },
  });
  const depts = watch("eligibleDepartments");
  const toggle = (d) => setValue("eligibleDepartments", depts.includes(d) ? depts.filter((x) => x !== d) : [...depts, d]);
  const err = (k) => (errors[k] ? "input-error" : "");

  const onSubmit = async (v) => {
    setSaving(true);
    try {
      const payload = { ...v, date: new Date(`${v.date}T09:00:00`).toISOString() };
      if (editing) await api.put(`/drives/${drive._id}`, payload);
      else await api.post("/drives", payload);
      toast.success(editing ? "Drive updated" : "Drive created. Students were notified.");
      onSaved();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={editing ? "Edit placement drive" : "Create placement drive"}>
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Drive title" error={errors.title?.message} className="sm:col-span-2"><input className={`input ${err("title")}`} {...register("title", { required: "Enter a title" })} /></Field>
        <Field label="Company" error={errors.company?.message}>
          <select className={`input ${err("company")}`} {...register("company", { required: "Select a company" })}>
            <option value="">Select company</option>{companies?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Date" error={errors.date?.message}><input type="date" className={`input ${err("date")}`} {...register("date", { required: "Choose a date" })} /></Field>
        <Field label="Venue"><input className="input" {...register("venue")} /></Field>
        <Field label="Status"><select className="input" {...register("status")}>{["Upcoming", "Ongoing", "Completed", "Cancelled"].map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Details" className="sm:col-span-2"><textarea rows={3} className="input" {...register("description")} /></Field>
        <Field label="Eligible departments" hint="Leave all unselected for every department" className="sm:col-span-2">
          <div className="flex flex-wrap gap-2">
            {meta?.departments.map((d) => (
              <button type="button" key={d} onClick={() => toggle(d)} aria-pressed={depts.includes(d)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${depts.includes(d) ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 text-slate-600 hover:bg-slate-50"}`}>{d}</button>
            ))}
          </div>
        </Field>
        <div className="flex justify-end gap-3 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />} {editing ? "Save changes" : "Create drive"}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function DrivesPage() {
  const { user } = useAuth();
  const staff = user.role !== "student";
  const { filters, setFilter, setPage, params } = useListParams({ search: "", status: "" }, "", 9);
  const { data, pagination, loading, error, reload } = useFetch("/drives", params);
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/drives/${toDelete._id}`); toast.success("Drive deleted"); setToDelete(null); reload(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Placement drives" subtitle="Campus recruitment events."
        actions={staff && <button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> Create drive</button>} />
      <div className="card mb-5 grid gap-3 p-4 sm:grid-cols-3">
        <SearchInput value={filters.search} onChange={(v) => setFilter("search", v)} placeholder="Search drives" />
        <FilterSelect value={filters.status} onChange={(v) => setFilter("status", v)} options={["Upcoming", "Ongoing", "Completed", "Cancelled"]} placeholder="All statuses" />
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <PageLoader /> : !data?.length ? (
        <div className="card"><EmptyState icon={FiFlag} title="No placement drives" text={staff ? "Create a drive to announce a campus visit." : "Drives will be listed here when the placement cell schedules them."}
          action={staff && <button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> Create drive</button>} /></div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.map((d) => (
              <div key={d._id} className="card flex flex-col p-5">
                <div className="flex items-start gap-3">
                  <CompanyLogo company={d.company} />
                  <div className="min-w-0 flex-1"><p className="font-bold text-slate-900">{d.title}</p><p className="text-sm text-slate-500">{d.company?.name}</p></div>
                  <StatusBadge status={d.status} />
                </div>
                <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-700"><FiCalendar /> {fmtDate(d.date)}</p>
                {d.venue && <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><FiMapPin /> {d.venue}</p>}
                {d.description && <p className="mt-3 line-clamp-3 text-sm text-slate-600">{d.description}</p>}
                <p className="mt-3 text-xs text-slate-500">{d.eligibleDepartments?.length ? d.eligibleDepartments.join(", ") : "All departments"}</p>
                {staff && (
                  <div className="mt-4 flex flex-1 items-end justify-end gap-1">
                    <button className="btn-ghost btn-sm" onClick={() => setForm(d)} aria-label={`Edit ${d.title}`}><FiEdit2 /></button>
                    <button className="btn-ghost btn-sm text-red-600" onClick={() => setToDelete(d)} aria-label={`Delete ${d.title}`}><FiTrash2 /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="card mt-5"><Pagination pagination={pagination} onPage={setPage} /></div>
        </>
      )}
      {form && <DriveForm drive={form === "new" ? null : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
      <ConfirmDialog open={!!toDelete} loading={busy} onCancel={() => setToDelete(null)} onConfirm={remove} message={`Delete the drive "${toDelete?.title}"?`} />
    </>
  );
}
