import { useEffect, useRef, useState } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { FiPlus, FiTrash2, FiUpload, FiDownload, FiFileText } from "react-icons/fi";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui/Layout";
import { Field, TagInput } from "../../components/ui/Form";
import { ProgressBar } from "../../components/ui/Badges";
import { PageLoader, ErrorState, Spinner } from "../../components/ui/Feedback";
import { ConfirmDialog } from "../../components/ui/Modal";
import PhotoUploader from "../../components/PhotoUploader";
import { downloadFile, errMsg, fmtDate, toDateInput } from "../../utils/format";

const toForm = (s) => ({
  name: s.user?.name || "", phone: s.user?.phone || "", dob: toDateInput(s.dob), gender: s.gender || "", address: s.address || "",
  department: s.department, batch: s.batch, cgpa: s.cgpa, backlogs: s.backlogs,
  tenthPercentage: s.tenthPercentage ?? "", twelfthPercentage: s.twelfthPercentage ?? "",
  skills: s.skills || [],
  projects: (s.projects || []).map((p) => ({ title: p.title, description: p.description || "", link: p.link || "", technologies: (p.technologies || []).join(", ") })),
  certifications: (s.certifications || []).map((c) => ({ name: c.name, issuer: c.issuer || "", year: c.year ?? "", link: c.link || "" })),
});

function ResumeCard({ student, reload }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const upload = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) return toast.error("Resume must be a PDF file");
    if (file.size > 4 * 1024 * 1024) return toast.error("Resume must be smaller than 4 MB");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("resume", file);
      await api.post("/students/me/resume", fd);
      toast.success("Resume uploaded");
      reload();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.delete("/students/me/resume"); toast.success("Resume removed"); setConfirm(false); reload(); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const download = async () => {
    try { await downloadFile(`/students/${student._id}/resume`, "resume.pdf"); } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <div className="card p-6">
      <h2 className="mb-4 font-bold text-slate-900">Resume</h2>
      {student.resume?.file ? (
        <div className="flex flex-wrap items-center gap-4">
          <FiFileText className="h-8 w-8 text-brand-600" />
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{student.resume.originalName}</p><p className="text-xs text-slate-500">Uploaded {fmtDate(student.resume.uploadedAt)}</p></div>
          <button className="btn-outline btn-sm" onClick={download}><FiDownload /> Download</button>
          <button className="btn-outline btn-sm" onClick={() => input.current.click()} disabled={busy}>Replace</button>
          <button className="btn-ghost btn-sm text-red-600" onClick={() => setConfirm(true)} aria-label="Remove resume"><FiTrash2 /></button>
        </div>
      ) : (
        <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-slate-300 p-8 text-center">
          <FiUpload className="h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm text-slate-600">Upload your resume as a PDF (up to 4 MB)</p>
          <button className="btn-primary mt-4" onClick={() => input.current.click()} disabled={busy}>{busy && <Spinner className="h-4 w-4" />} Choose PDF</button>
        </div>
      )}
      <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={upload} />
      <ConfirmDialog open={confirm} loading={busy} onCancel={() => setConfirm(false)} onConfirm={remove} confirmText="Remove" message="Remove your resume? You can upload a new one at any time." />
    </div>
  );
}

export default function StudentProfile() {
  const { refresh } = useAuth();
  const { data: student, loading, error, reload } = useFetch("/students/me");
  const { data: meta } = useFetch("/meta");
  const [saving, setSaving] = useState(false);
  const { register, control, handleSubmit, reset, formState: { errors, isDirty } } = useForm();
  const projects = useFieldArray({ control, name: "projects" });
  const certs = useFieldArray({ control, name: "certifications" });

  useEffect(() => { if (student) reset(toForm(student)); }, [student, reset]);

  if (loading && !student) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const err = (k) => (errors[k] ? "input-error" : "");

  const onSubmit = async (v) => {
    setSaving(true);
    try {
      await api.put("/students/me", {
        ...v,
        projects: v.projects.map((p) => ({ ...p, technologies: p.technologies.split(",").map((t) => t.trim()).filter(Boolean) })),
        certifications: v.certifications.map((c) => ({ ...c, year: c.year === "" ? undefined : Number(c.year) })),
      });
      await refresh();
      await reload();
      toast.success("Profile saved");
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="My profile" subtitle="Officers see this when they review your applications." />

      <div className="card mb-6 flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <PhotoUploader onUploaded={reload} />
        <div className="flex-1">
          <h2 className="text-xl font-bold text-slate-900">{student.user?.name}</h2>
          <p className="text-sm text-slate-500">{student.rollNumber}, {student.user?.email}</p>
          <div className="mt-3 max-w-sm">
            <div className="mb-1 flex justify-between text-xs text-slate-500"><span>Profile completion</span><span className="font-semibold text-slate-700">{student.profileCompletion}%</span></div>
            <ProgressBar value={student.profileCompletion} color={student.profileCompletion === 100 ? "bg-emerald-500" : "bg-brand-600"} />
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <ResumeCard student={student} reload={reload} />

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <section className="card grid gap-4 p-6 sm:grid-cols-2">
            <h2 className="font-bold text-slate-900 sm:col-span-2">Personal details</h2>
            <Field label="Full name" error={errors.name?.message}><input className={`input ${err("name")}`} {...register("name", { required: "Name cannot be empty" })} /></Field>
            <Field label="Phone" error={errors.phone?.message}><input className={`input ${err("phone")}`} {...register("phone", { pattern: { value: /^[0-9+\-\s]{7,15}$/, message: "Enter a valid phone number" } })} /></Field>
            <Field label="Date of birth"><input type="date" className="input" max={toDateInput(new Date())} {...register("dob")} /></Field>
            <Field label="Gender"><select className="input" {...register("gender")}><option value="">Prefer not to say</option><option>Male</option><option>Female</option><option>Other</option></select></Field>
            <Field label="Address" className="sm:col-span-2"><textarea rows={2} className="input" {...register("address", { maxLength: { value: 300, message: "Keep it under 300 characters" } })} /></Field>
          </section>

          <section className="card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-3"><h2 className="font-bold text-slate-900">Academic details</h2><p className="text-xs text-slate-500">CGPA, backlogs and department decide which jobs you can apply for. Keep them up to date.</p></div>
            <Field label="Department" error={errors.department?.message}><select className={`input ${err("department")}`} {...register("department", { required: "Select a department" })}>{meta?.departments.map((d) => <option key={d}>{d}</option>)}</select></Field>
            <Field label="Passing-out year" error={errors.batch?.message}><input type="number" className={`input ${err("batch")}`} {...register("batch", { required: "Enter your batch year", min: { value: 2000, message: "Invalid year" }, max: { value: 2100, message: "Invalid year" } })} /></Field>
            <Field label="CGPA" error={errors.cgpa?.message}><input type="number" step="0.01" className={`input ${err("cgpa")}`} {...register("cgpa", { required: "Enter your CGPA", min: { value: 0, message: "0 to 10" }, max: { value: 10, message: "0 to 10" } })} /></Field>
            <Field label="Active backlogs" error={errors.backlogs?.message}><input type="number" className={`input ${err("backlogs")}`} {...register("backlogs", { required: "Enter 0 if none", min: { value: 0, message: "Cannot be negative" } })} /></Field>
            <Field label="10th percentage" error={errors.tenthPercentage?.message}><input type="number" step="0.01" className={`input ${err("tenthPercentage")}`} {...register("tenthPercentage", { min: { value: 0, message: "0 to 100" }, max: { value: 100, message: "0 to 100" } })} /></Field>
            <Field label="12th percentage" error={errors.twelfthPercentage?.message}><input type="number" step="0.01" className={`input ${err("twelfthPercentage")}`} {...register("twelfthPercentage", { min: { value: 0, message: "0 to 100" }, max: { value: 100, message: "0 to 100" } })} /></Field>
          </section>

          <section className="card p-6">
            <h2 className="mb-3 font-bold text-slate-900">Skills</h2>
            <Controller name="skills" control={control} render={({ field }) => <TagInput value={field.value || []} onChange={(v) => { field.onChange(v); }} placeholder="Type a skill and press Enter" />} />
          </section>

          <section className="card p-6">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-bold text-slate-900">Projects</h2>
              <button type="button" className="btn-outline btn-sm" onClick={() => projects.append({ title: "", description: "", link: "", technologies: "" })}><FiPlus /> Add project</button></div>
            {!projects.fields.length && <p className="text-sm text-slate-500">No projects yet. Add the ones you are proud of.</p>}
            <div className="space-y-4">
              {projects.fields.map((f, i) => (
                <div key={f.id} className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
                  <Field label="Project title" error={errors.projects?.[i]?.title?.message}><input className="input" {...register(`projects.${i}.title`, { required: "Enter the project title" })} /></Field>
                  <Field label="Technologies (comma separated)"><input className="input" {...register(`projects.${i}.technologies`)} /></Field>
                  <Field label="Description" className="sm:col-span-2"><textarea rows={2} className="input" {...register(`projects.${i}.description`)} /></Field>
                  <Field label="Link" error={errors.projects?.[i]?.link?.message}><input className="input" placeholder="https://" {...register(`projects.${i}.link`, { pattern: { value: /^$|^https?:\/\/\S+/, message: "Enter a full URL" } })} /></Field>
                  <div className="flex items-end justify-end"><button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => projects.remove(i)}><FiTrash2 /> Remove</button></div>
                </div>
              ))}
            </div>
          </section>

          <section className="card p-6">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-bold text-slate-900">Certifications</h2>
              <button type="button" className="btn-outline btn-sm" onClick={() => certs.append({ name: "", issuer: "", year: "", link: "" })}><FiPlus /> Add certification</button></div>
            {!certs.fields.length && <p className="text-sm text-slate-500">No certifications yet.</p>}
            <div className="space-y-4">
              {certs.fields.map((f, i) => (
                <div key={f.id} className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
                  <Field label="Certification name" error={errors.certifications?.[i]?.name?.message}><input className="input" {...register(`certifications.${i}.name`, { required: "Enter the certification name" })} /></Field>
                  <Field label="Issued by"><input className="input" {...register(`certifications.${i}.issuer`)} /></Field>
                  <Field label="Year" error={errors.certifications?.[i]?.year?.message}><input type="number" className="input" {...register(`certifications.${i}.year`, { min: { value: 1990, message: "Invalid year" }, max: { value: 2100, message: "Invalid year" } })} /></Field>
                  <Field label="Credential link"><input className="input" placeholder="https://" {...register(`certifications.${i}.link`)} /></Field>
                  <div className="flex justify-end sm:col-span-2"><button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => certs.remove(i)}><FiTrash2 /> Remove</button></div>
                </div>
              ))}
            </div>
          </section>

          <div className="sticky bottom-4 flex justify-end">
            <button className="btn-primary px-8 py-3 shadow-lg" disabled={saving || !isDirty}>{saving && <Spinner className="h-4 w-4" />} Save profile</button>
          </div>
        </form>
      </div>
    </>
  );
}
