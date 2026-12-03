import { useState } from "react";
import { useForm } from "react-hook-form";
import { FiPlus, FiEdit2, FiTrash2, FiVolume2 } from "react-icons/fi";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui/Layout";
import { Field } from "../../components/ui/Form";
import Pagination from "../../components/ui/Pagination";
import { Modal, ConfirmDialog } from "../../components/ui/Modal";
import { EmptyState, ErrorState, PageLoader, Spinner } from "../../components/ui/Feedback";
import { errMsg, fmtDateTime } from "../../utils/format";

function AnnouncementForm({ item, onClose, onSaved }) {
  const editing = !!item;
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: item ? { title: item.title, message: item.message, audience: item.audience, isPinned: item.isPinned } : { audience: "All", isPinned: false },
  });
  const onSubmit = async (v) => {
    setSaving(true);
    try {
      if (editing) await api.put(`/announcements/${item._id}`, v);
      else await api.post("/announcements", v);
      toast.success(editing ? "Announcement updated" : "Announcement published");
      onSaved();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  return (
    <Modal open onClose={onClose} title={editing ? "Edit announcement" : "New announcement"}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Title" error={errors.title?.message}><input className={`input ${errors.title ? "input-error" : ""}`} {...register("title", { required: "Enter a title", maxLength: { value: 150, message: "Keep it under 150 characters" } })} /></Field>
        <Field label="Message" error={errors.message?.message}><textarea rows={5} className={`input ${errors.message ? "input-error" : ""}`} {...register("message", { required: "Write a message", maxLength: { value: 3000, message: "Keep it under 3000 characters" } })} /></Field>
        <Field label="Who should see it?"><select className="input" {...register("audience")}><option value="All">Everyone</option><option value="Students">Students only</option><option value="Officers">Placement officers only</option></select></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" {...register("isPinned")} /> Pin to the top</label>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />} {editing ? "Save changes" : "Publish"}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const staff = user.role !== "student";
  const [page, setPage] = useState(1);
  const { data, pagination, loading, error, reload } = useFetch("/announcements", { page, limit: 8 });
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  // admins manage everything, officers only their own posts (the API enforces this too)
  const canManage = (a) => user.role === "admin" || (user.role === "officer" && a.createdBy?._id === user._id);

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/announcements/${toDelete._id}`); toast.success("Announcement deleted"); setToDelete(null); reload(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Announcements" subtitle="Notices from the placement cell."
        actions={staff && <button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> New announcement</button>} />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <PageLoader /> : !data?.length ? (
        <div className="card"><EmptyState icon={FiVolume2} title="No announcements" text={staff ? "Post a notice for students or officers." : "Notices from the placement cell will show up here."}
          action={staff && <button className="btn-primary" onClick={() => setForm("new")}><FiPlus /> New announcement</button>} /></div>
      ) : (
        <>
          <div className="space-y-4">
            {data.map((a) => (
              <article key={a._id} className={`card p-5 ${a.isPinned ? "border-brand-300 bg-brand-50/40" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-900">{a.title}</h2>
                    <p className="text-xs text-slate-500">{a.createdBy?.name}, {fmtDateTime(a.createdAt)}{staff ? `, for ${a.audience === "All" ? "everyone" : a.audience.toLowerCase()}` : ""}{a.isPinned ? ", pinned" : ""}</p>
                  </div>
                  {canManage(a) && (
                    <div className="flex shrink-0 gap-1">
                      <button className="btn-ghost btn-sm" onClick={() => setForm(a)} aria-label={`Edit ${a.title}`}><FiEdit2 /></button>
                      <button className="btn-ghost btn-sm text-red-600" onClick={() => setToDelete(a)} aria-label={`Delete ${a.title}`}><FiTrash2 /></button>
                    </div>
                  )}
                </div>
                <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{a.message}</p>
              </article>
            ))}
          </div>
          <div className="card mt-5"><Pagination pagination={pagination} onPage={setPage} /></div>
        </>
      )}
      {form && <AnnouncementForm item={form === "new" ? null : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
      <ConfirmDialog open={!!toDelete} loading={busy} onCancel={() => setToDelete(null)} onConfirm={remove} message={`Delete "${toDelete?.title}"?`} />
    </>
  );
}
