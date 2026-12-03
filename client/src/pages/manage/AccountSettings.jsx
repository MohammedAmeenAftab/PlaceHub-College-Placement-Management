import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui/Layout";
import { Field } from "../../components/ui/Form";
import { Spinner } from "../../components/ui/Feedback";
import PhotoUploader from "../../components/PhotoUploader";
import ChangePasswordCard from "../../components/ChangePasswordCard";
import { errMsg } from "../../utils/format";
import { ROLE_LABEL } from "../../layouts/navConfig";

// Profile settings for every role: name, phone, photo and password
export default function AccountSettings() {
  const { user, refresh } = useAuth();
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { name: user.name, phone: user.phone || "", designation: user.designation || "" } });

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      await api.put("/auth/profile", values);
      await refresh();
      toast.success("Profile updated");
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="Account settings" subtitle={`${ROLE_LABEL[user.role]}, ${user.email}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6" noValidate>
          <div className="flex items-center gap-5">
            <PhotoUploader />
            <div><h2 className="font-bold text-slate-900">Profile</h2><p className="text-xs text-slate-500">JPG, PNG or WebP, up to 2 MB</p></div>
          </div>
          <Field label="Full name" error={errors.name?.message}><input className={`input ${errors.name ? "input-error" : ""}`} {...register("name", { required: "Name cannot be empty" })} /></Field>
          <Field label="Phone" error={errors.phone?.message}><input className={`input ${errors.phone ? "input-error" : ""}`} {...register("phone", { pattern: { value: /^[0-9+\-\s]{7,15}$/, message: "Enter a valid phone number" } })} /></Field>
          {user.role !== "student" && <Field label="Designation"><input className="input" {...register("designation")} /></Field>}
          <Field label="Email" hint="Email cannot be changed here. Ask an administrator."><input className="input" value={user.email} disabled readOnly /></Field>
          <button className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />} Save profile</button>
        </form>
        <ChangePasswordCard />
      </div>
    </>
  );
}
