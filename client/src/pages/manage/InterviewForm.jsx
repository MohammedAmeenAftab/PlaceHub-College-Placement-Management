import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import api from "../../services/api";
import { Modal } from "../../components/ui/Modal";
import { Field } from "../../components/ui/Form";
import { Spinner } from "../../components/ui/Feedback";
import { errMsg, toLocalInput } from "../../utils/format";

// Schedule a new interview (pass `application`) or edit one (pass `interview`)
export default function InterviewForm({ application, interview, onClose, onSaved }) {
  const editing = !!interview;
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: editing
      ? { scheduledAt: toLocalInput(interview.scheduledAt), mode: interview.mode, location: interview.location || "", round: interview.round, status: interview.status, result: interview.result, feedback: interview.feedback || "" }
      : { mode: "Online", round: "Technical" },
  });

  const onSubmit = async (v) => {
    setSaving(true);
    try {
      const payload = { ...v, scheduledAt: new Date(v.scheduledAt).toISOString() };
      if (editing) await api.put(`/interviews/${interview._id}`, payload);
      else await api.post("/interviews", { ...payload, application: application._id });
      toast.success(editing ? "Interview updated" : "Interview scheduled. The student has been notified.");
      onSaved();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={editing ? "Edit interview" : "Schedule interview"}>
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Date and time" error={errors.scheduledAt?.message} className="sm:col-span-2">
          <input type="datetime-local" className={`input ${errors.scheduledAt ? "input-error" : ""}`}
            {...register("scheduledAt", { required: "Choose a date and time", validate: (v) => editing || new Date(v) > new Date() || "Choose a time in the future" })} />
        </Field>
        <Field label="Round"><input className="input" {...register("round")} placeholder="Technical, HR..." /></Field>
        <Field label="Mode"><select className="input" {...register("mode")}><option>Online</option><option>Offline</option></select></Field>
        <Field label="Venue or meeting link" className="sm:col-span-2"><input className="input" {...register("location")} placeholder="Seminar Hall A or https://meet..." /></Field>
        {editing && (
          <>
            <Field label="Status"><select className="input" {...register("status")}><option>Scheduled</option><option>Completed</option><option>Cancelled</option></select></Field>
            <Field label="Result"><select className="input" {...register("result")}><option>Pending</option><option>Passed</option><option>Failed</option></select></Field>
            <Field label="Feedback" className="sm:col-span-2"><textarea rows={3} className="input" {...register("feedback")} /></Field>
          </>
        )}
        <div className="flex justify-end gap-3 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />} {editing ? "Save changes" : "Schedule interview"}</button>
        </div>
      </form>
    </Modal>
  );
}
