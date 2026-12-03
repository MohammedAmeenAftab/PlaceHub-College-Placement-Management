import { useState } from "react";
import { useForm } from "react-hook-form";
import { FiPlus, FiEdit2, FiTrash2 } from "react-icons/fi";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import useListParams from "../../hooks/useListParams";
import { PageHeader } from "../../components/ui/Layout";
import { SearchInput, Field } from "../../components/ui/Form";
import DataTable from "../../components/ui/DataTable";
import Pagination from "../../components/ui/Pagination";
import { Modal, ConfirmDialog } from "../../components/ui/Modal";
import { Avatar, StatusBadge } from "../../components/ui/Badges";
import { ErrorState, Spinner } from "../../components/ui/Feedback";
import { errMsg, fmtDate } from "../../utils/format";

function OfficerForm({ officer, onClose, onSaved }) {
  const editing = !!officer;
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: editing ? { name: officer.name, email: officer.email, phone: officer.phone || "", designation: officer.designation || "", isActive: officer.isActive } : {},
  });
  const err = (k) => (errors[k] ? "input-error" : "");

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      if (editing) await api.put(`/officers/${officer._id}`, values);
      else await api.post("/officers", values);
      toast.success(editing ? "Officer updated" : "Officer added");
      onSaved();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const pwRules = {
    minLength: { value: 8, message: "At least 8 characters" },
    validate: (v) => !v || (/[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v)) || "Use upper case, lower case and a number",
  };

  return (
    <Modal open onClose={onClose} title={editing ? "Edit placement officer" : "Add placement officer"}>
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Full name" error={errors.name?.message}><input className={`input ${err("name")}`} {...register("name", { required: "Enter a name" })} /></Field>
        <Field label="Email" error={errors.email?.message}><input type="email" className={`input ${err("email")}`} {...register("email", { required: "Enter an email", pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email" } })} /></Field>
        <Field label="Phone" error={errors.phone?.message}><input className={`input ${err("phone")}`} {...register("phone", { pattern: { value: /^[0-9+\-\s]{7,15}$/, message: "Enter a valid phone number" } })} /></Field>
        <Field label="Designation"><input className="input" {...register("designation")} placeholder="e.g. Placement coordinator" /></Field>
        <Field label={editing ? "New password (leave blank to keep)" : "Password"} error={errors.password?.message} className="sm:col-span-2"
          hint="Upper case, lower case and a number, 8+ characters">
          <input type="text" className={`input ${err("password")}`} {...register("password", editing ? pwRules : { required: "Set a password", ...pwRules })} />
        </Field>
        {editing && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="h-4 w-4" {...register("isActive")} /> Account is active</label>}
        <div className="flex justify-end gap-3 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />} {editing ? "Save changes" : "Add officer"}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function OfficersPage() {
  const { filters, setFilter, setPage, sort, toggleSort, params } = useListParams({ search: "" }, "createdAt:desc");
  const { data, pagination, loading, error, reload } = useFetch("/officers", params);
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/officers/${toDelete._id}`); toast.success("Officer deleted"); setToDelete(null); reload(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const columns = [
    { key: "name", label: "Officer", sortable: true, render: (o) => (
      <div className="flex items-center gap-3"><Avatar name={o.name} photo={o.photo} /><div><p className="font-semibold text-slate-800">{o.name}</p><p className="text-xs text-slate-500">{o.email}</p></div></div>
    ) },
    { key: "designation", label: "Designation" },
    { key: "phone", label: "Phone" },
    { key: "isActive", label: "Status", render: (o) => <StatusBadge status={o.isActive ? "Open" : "Closed"} /> },
    { key: "createdAt", label: "Added", sortable: true, render: (o) => fmtDate(o.createdAt) },
    { key: "actions", label: "Actions", render: (o) => (
      <div className="flex gap-1">
        <button className="btn-ghost btn-sm" onClick={() => setForm(o)} aria-label={`Edit ${o.name}`}><FiEdit2 /></button>
        <button className="btn-ghost btn-sm text-red-600" onClick={() => setToDelete(o)} aria-label={`Delete ${o.name}`}><FiTrash2 /></button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Placement officers" subtitle="Staff who manage companies, jobs and applications."
        actions={<button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> Add officer</button>} />
      <div className="card">
        <div className="border-b border-slate-100 p-4 sm:max-w-sm"><SearchInput value={filters.search} onChange={(v) => setFilter("search", v)} placeholder="Search by name or email" /></div>
        {error ? <div className="p-4"><ErrorState message={error} onRetry={reload} /></div> : (
          <>
            <DataTable columns={columns} rows={data} loading={loading} sort={sort} onSort={toggleSort} emptyTitle="No placement officers yet"
              emptyText="Add an officer so someone can manage companies and applications."
              emptyAction={<button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> Add officer</button>} />
            <Pagination pagination={pagination} onPage={setPage} />
          </>
        )}
      </div>
      {form && <OfficerForm officer={form === "new" ? null : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
      <ConfirmDialog open={!!toDelete} loading={busy} onCancel={() => setToDelete(null)} onConfirm={remove} message={`Delete ${toDelete?.name}? They will no longer be able to log in.`} />
    </>
  );
}
