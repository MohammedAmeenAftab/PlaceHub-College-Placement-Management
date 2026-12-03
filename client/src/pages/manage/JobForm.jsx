import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { Modal } from "../../components/ui/Modal";
import { Field, TagInput } from "../../components/ui/Form";
import { Spinner } from "../../components/ui/Feedback";
import { errMsg, toDateInput } from "../../utils/format";

export default function JobForm({ job, onClose, onSaved }) {
  const editing = !!job;
  const { data: meta } = useFetch("/meta");
  const { data: companies } = useFetch("/companies", { limit: 100, sort: "name:asc" });
  const [saving, setSaving] = useState(false);
  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    defaultValues: job
      ? {
          title: job.title, company: job.company?._id || job.company, description: job.description, location: job.location,
          employmentType: job.employmentType, minCgpa: job.minCgpa, maxBacklogs: job.maxBacklogs, packageLpa: job.packageLpa,
          deadline: toDateInput(job.deadline), status: job.status, requiredSkills: job.requiredSkills || [], eligibleDepartments: job.eligibleDepartments || [],
        }
      : { employmentType: "Full-time", minCgpa: 6, maxBacklogs: 0, status: "Open", requiredSkills: [], eligibleDepartments: [] },
  });
  const err = (k) => (errors[k] ? "input-error" : "");
  const depts = watch("eligibleDepartments");
  const toggleDept = (d) => setValue("eligibleDepartments", depts.includes(d) ? depts.filter((x) => x !== d) : [...depts, d]);

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      // deadline is end of the chosen day
      const payload = { ...values, deadline: new Date(`${values.deadline}T23:59:59`).toISOString() };
      if (editing) await api.put(`/jobs/${job._id}`, payload);
      else await api.post("/jobs", payload);
      toast.success(editing ? "Job updated" : "Job created. Eligible students were notified.");
      onSaved();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={editing ? "Edit job" : "Create job"} size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Job title" error={errors.title?.message}><input className={`input ${err("title")}`} {...register("title", { required: "Enter the job title" })} /></Field>
        <Field label="Company" error={errors.company?.message}>
          <select className={`input ${err("company")}`} {...register("company", { required: "Select a company" })}>
            <option value="">Select company</option>
            {companies?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Description" error={errors.description?.message} className="sm:col-span-2">
          <textarea rows={4} className={`input ${err("description")}`} {...register("description", { required: "Describe the role" })} />
        </Field>
        <Field label="Required skills" className="sm:col-span-2">
          <Controller name="requiredSkills" control={control} render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="Type a skill and press Enter" />} />
        </Field>
        <Field label="Location" error={errors.location?.message}><input className={`input ${err("location")}`} {...register("location", { required: "Enter the job location" })} /></Field>
        <Field label="Employment type">
          <select className="input" {...register("employmentType")}>{meta?.employmentTypes.map((t) => <option key={t}>{t}</option>)}</select>
        </Field>
        <Field label="Salary package (LPA)" error={errors.packageLpa?.message}>
          <input type="number" step="0.1" className={`input ${err("packageLpa")}`} {...register("packageLpa", { required: "Enter the package", min: { value: 0, message: "Cannot be negative" } })} />
        </Field>
        <Field label="Application deadline" error={errors.deadline?.message}>
          <input type="date" className={`input ${err("deadline")}`} {...register("deadline", { required: "Choose a deadline" })} />
        </Field>
        <Field label="Minimum CGPA" error={errors.minCgpa?.message}>
          <input type="number" step="0.1" className={`input ${err("minCgpa")}`} {...register("minCgpa", { required: "Enter the minimum CGPA", min: { value: 0, message: "0 to 10" }, max: { value: 10, message: "0 to 10" } })} />
        </Field>
        <Field label="Maximum backlogs allowed" error={errors.maxBacklogs?.message}>
          <input type="number" className={`input ${err("maxBacklogs")}`} {...register("maxBacklogs", { required: "Enter 0 if none allowed", min: { value: 0, message: "Cannot be negative" } })} />
        </Field>
        <Field label="Eligible departments" hint="Leave all unselected to allow every department" className="sm:col-span-2">
          <div className="flex flex-wrap gap-2">
            {meta?.departments.map((d) => (
              <button type="button" key={d} onClick={() => toggleDept(d)} aria-pressed={depts.includes(d)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${depts.includes(d) ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"}`}>{d}</button>
            ))}
          </div>
        </Field>
        <Field label="Status"><select className="input" {...register("status")}><option>Open</option><option>Closed</option></select></Field>
        <div className="flex items-end justify-end gap-3">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />} {editing ? "Save changes" : "Create job"}</button>
        </div>
      </form>
    </Modal>
  );
}
