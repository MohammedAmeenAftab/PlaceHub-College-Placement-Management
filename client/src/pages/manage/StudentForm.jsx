import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { Modal } from "../../components/ui/Modal";
import { Field } from "../../components/ui/Form";
import { Spinner } from "../../components/ui/Feedback";
import { errMsg } from "../../utils/format";

// Admin: add or edit a student. `student` = existing record when editing.
export default function StudentForm({ open, student, onClose, onSaved }) {
  const editing = !!student;
  const { data: meta } = useFetch("/meta");
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: editing
      ? {
          name: student.user?.name, email: student.user?.email, phone: student.user?.phone || "",
          rollNumber: student.rollNumber, department: student.department, batch: student.batch,
          cgpa: student.cgpa, backlogs: student.backlogs, isActive: student.user?.isActive !== false,
        }
      : { batch: new Date().getFullYear() + 1, cgpa: 0, backlogs: 0 },
  });
  const err = (k) => (errors[k] ? "input-error" : "");

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      if (editing) await api.put(`/students/${student._id}`, values);
      else await api.post("/students", values);
      toast.success(editing ? "Student updated" : "Student added");
      onSaved();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? "Edit student" : "Add student"} size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Full name" error={errors.name?.message}>
          <input className={`input ${err("name")}`} {...register("name", { required: "Enter the student's name" })} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <input type="email" className={`input ${err("email")}`} {...register("email", { required: "Enter an email", pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email" } })} />
        </Field>
        <Field label="Roll number" error={errors.rollNumber?.message}>
          <input className={`input ${err("rollNumber")}`} {...register("rollNumber", { required: "Enter a roll number" })} />
        </Field>
        <Field label="Phone" error={errors.phone?.message}>
          <input className={`input ${err("phone")}`} {...register("phone", { pattern: { value: /^[0-9+\-\s]{7,15}$/, message: "Enter a valid phone number" } })} />
        </Field>
        <Field label="Department" error={errors.department?.message}>
          <select className={`input ${err("department")}`} {...register("department", { required: "Select a department" })}>
            <option value="">Select department</option>
            {meta?.departments.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Passing-out year" error={errors.batch?.message}>
          <input type="number" className={`input ${err("batch")}`} {...register("batch", { required: "Enter the batch year", min: { value: 2000, message: "Invalid year" }, max: { value: 2100, message: "Invalid year" } })} />
        </Field>
        <Field label="CGPA" error={errors.cgpa?.message}>
          <input type="number" step="0.01" className={`input ${err("cgpa")}`} {...register("cgpa", { required: "Enter the CGPA", min: { value: 0, message: "0 to 10" }, max: { value: 10, message: "0 to 10" } })} />
        </Field>
        <Field label="Active backlogs" error={errors.backlogs?.message}>
          <input type="number" className={`input ${err("backlogs")}`} {...register("backlogs", { required: "Enter 0 if none", min: { value: 0, message: "Cannot be negative" } })} />
        </Field>
        {!editing && (
          <Field label="Temporary password" error={errors.password?.message} hint="Upper case, lower case and a number, 8+ characters" className="sm:col-span-2">
            <input type="text" className={`input ${err("password")}`}
              {...register("password", { required: "Set a password", minLength: { value: 8, message: "At least 8 characters" }, validate: (v) => (/[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v)) || "Use upper case, lower case and a number" })} />
          </Field>
        )}
        {editing && (
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300" {...register("isActive")} /> Account is active (inactive students cannot log in)
          </label>
        )}
        <div className="flex justify-end gap-3 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />} {editing ? "Save changes" : "Add student"}</button>
        </div>
      </form>
    </Modal>
  );
}
