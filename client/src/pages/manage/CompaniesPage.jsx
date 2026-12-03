import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { FiPlus, FiEdit2, FiTrash2, FiMapPin, FiGlobe, FiBriefcase } from "react-icons/fi";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import useListParams from "../../hooks/useListParams";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui/Layout";
import { SearchInput, Field } from "../../components/ui/Form";
import Pagination from "../../components/ui/Pagination";
import { Modal, ConfirmDialog } from "../../components/ui/Modal";
import { CompanyLogo } from "../../components/ui/Badges";
import { EmptyState, ErrorState, PageLoader, Spinner } from "../../components/ui/Feedback";
import { errMsg } from "../../utils/format";

function CompanyForm({ company, onClose, onSaved }) {
  const editing = !!company;
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState(null);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: company ? { name: company.name, industry: company.industry || "", location: company.location || "", website: company.website || "", description: company.description || "", hrName: company.hrName || "", hrEmail: company.hrEmail || "", hrPhone: company.hrPhone || "" } : {},
  });
  const err = (k) => (errors[k] ? "input-error" : "");

  const pickLogo = (e) => {
    const f = e.target.files[0];
    if (!f) return setLogo(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) { toast.error("Logo must be a JPG, PNG or WebP image"); e.target.value = ""; return; }
    if (f.size > 2 * 1024 * 1024) { toast.error("Logo must be smaller than 2 MB"); e.target.value = ""; return; }
    setLogo(f);
  };

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => fd.append(k, v ?? ""));
      if (logo) fd.append("logo", logo);
      if (editing) await api.put(`/companies/${company._id}`, fd);
      else await api.post("/companies", fd);
      toast.success(editing ? "Company updated" : "Company added");
      onSaved();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={editing ? "Edit company" : "Add company"} size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Company name" error={errors.name?.message}><input className={`input ${err("name")}`} {...register("name", { required: "Enter the company name" })} /></Field>
        <Field label="Industry"><input className="input" {...register("industry")} placeholder="e.g. Software" /></Field>
        <Field label="Location"><input className="input" {...register("location")} /></Field>
        <Field label="Website" error={errors.website?.message}>
          <input className={`input ${err("website")}`} placeholder="https://" {...register("website", { pattern: { value: /^https?:\/\/\S+\.\S+/, message: "Enter a full URL starting with http:// or https://" } })} />
        </Field>
        <Field label="Description" className="sm:col-span-2"><textarea rows={3} className="input" {...register("description")} /></Field>
        <Field label="HR contact name"><input className="input" {...register("hrName")} /></Field>
        <Field label="HR email" error={errors.hrEmail?.message}><input type="email" className={`input ${err("hrEmail")}`} {...register("hrEmail", { pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email" } })} /></Field>
        <Field label="Contact number" error={errors.hrPhone?.message}><input className={`input ${err("hrPhone")}`} {...register("hrPhone", { pattern: { value: /^[0-9+\-\s]{7,15}$/, message: "Enter a valid phone number" } })} /></Field>
        <Field label="Logo (JPG, PNG or WebP, up to 2 MB)">
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={pickLogo} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-700" />
        </Field>
        <div className="flex justify-end gap-3 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />} {editing ? "Save changes" : "Add company"}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function CompaniesPage() {
  const { user } = useAuth();
  const canEdit = user.role !== "student";
  const canDelete = user.role === "admin";
  const { filters, setFilter, setPage, params } = useListParams({ search: "" }, "name:asc", 9);
  const { data, pagination, loading, error, reload } = useFetch("/companies", params);
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/companies/${toDelete._id}`); toast.success("Company deleted"); setToDelete(null); reload(); }
    catch (e) { toast.error(errMsg(e)); setToDelete(null); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Companies" subtitle="Recruiters visiting the campus."
        actions={canEdit && <button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> Add company</button>} />
      <div className="mb-5 sm:max-w-sm"><SearchInput value={filters.search} onChange={(v) => setFilter("search", v)} placeholder="Search by name, industry or location" /></div>

      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <PageLoader /> : !data?.length ? (
        <div className="card"><EmptyState icon={FiBriefcase} title="No companies found" text={canEdit ? "Add the first company to start posting jobs." : "Companies will appear here once the placement cell adds them."}
          action={canEdit && <button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> Add company</button>} /></div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {data.map((c) => (
              <div key={c._id} className="card flex flex-col p-5">
                <div className="flex items-start gap-3">
                  <CompanyLogo company={c} size="h-12 w-12" />
                  <div className="min-w-0">
                    <Link to={`/${user.role}/companies/${c._id}`} className="block truncate font-bold text-slate-900 hover:text-brand-600">{c.name}</Link>
                    <p className="text-sm text-slate-500">{c.industry || "Industry not set"}</p>
                  </div>
                </div>
                {c.description && <p className="mt-3 line-clamp-2 text-sm text-slate-600">{c.description}</p>}
                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  {c.location && <p className="flex items-center gap-1.5"><FiMapPin /> {c.location}</p>}
                  {c.website && <a href={c.website} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-brand-600"><FiGlobe /> {c.website.replace(/^https?:\/\//, "")}</a>}
                </div>
                <div className="mt-4 flex flex-1 items-end justify-between gap-2">
                  <Link to={`/${user.role}/companies/${c._id}`} className="btn-outline btn-sm">View profile</Link>
                  <div className="flex gap-1">
                    {canEdit && <button className="btn-ghost btn-sm" onClick={() => setForm(c)} aria-label={`Edit ${c.name}`}><FiEdit2 /></button>}
                    {canDelete && <button className="btn-ghost btn-sm text-red-600" onClick={() => setToDelete(c)} aria-label={`Delete ${c.name}`}><FiTrash2 /></button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="card mt-5"><Pagination pagination={pagination} onPage={setPage} /></div>
        </>
      )}

      {form && <CompanyForm company={form === "new" ? null : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
      <ConfirmDialog open={!!toDelete} loading={busy} onCancel={() => setToDelete(null)} onConfirm={remove} message={`Delete ${toDelete?.name}? This cannot be undone.`} />
    </>
  );
}
