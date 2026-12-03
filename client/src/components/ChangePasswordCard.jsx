import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import api from "../services/api";
import { Field } from "./ui/Form";
import { Spinner } from "./ui/Feedback";
import { errMsg } from "../utils/format";

export default function ChangePasswordCard() {
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm();

  const onSubmit = async ({ currentPassword, newPassword }) => {
    setSaving(true);
    try {
      await api.put("/auth/change-password", { currentPassword, newPassword });
      toast.success("Password changed");
      reset();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6" noValidate>
      <h2 className="font-bold text-slate-900">Change password</h2>
      <Field label="Current password" error={errors.currentPassword?.message}>
        <input type="password" autoComplete="current-password" className={`input ${errors.currentPassword ? "input-error" : ""}`} {...register("currentPassword", { required: "Enter your current password" })} />
      </Field>
      <Field label="New password" error={errors.newPassword?.message} hint="At least 8 characters with upper case, lower case and a number">
        <input type="password" autoComplete="new-password" className={`input ${errors.newPassword ? "input-error" : ""}`}
          {...register("newPassword", { required: "Enter a new password", minLength: { value: 8, message: "At least 8 characters" }, validate: (v) => (/[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v)) || "Use upper case, lower case and a number" })} />
      </Field>
      <Field label="Confirm new password" error={errors.confirm?.message}>
        <input type="password" autoComplete="new-password" className={`input ${errors.confirm ? "input-error" : ""}`}
          {...register("confirm", { required: "Confirm the new password", validate: (v) => v === watch("newPassword") || "Passwords do not match" })} />
      </Field>
      <button className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />} Update password</button>
    </form>
  );
}
