import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import useFetch from "../../hooks/useFetch";
import { Field } from "../../components/ui/Form";
import { Spinner } from "../../components/ui/Feedback";
import { errMsg } from "../../utils/format";

export default function Register() {
  const { user, register: signUp } = useAuth();
  const navigate = useNavigate();
  const { data: meta } = useFetch("/meta");
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ defaultValues: { batch: new Date().getFullYear() + 1, backlogs: 0 } });

  if (user) return <Navigate to={`/${user.role}/dashboard`} replace />;

  const onSubmit = async ({ confirmPassword, ...values }) => {
    setLoading(true);
    try {
      await signUp(values);
      toast.success("Account created. Complete your profile to start applying.");
      navigate("/student/dashboard", { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const err = (k) => (errors[k] ? "input-error" : "");

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Link to="/" className="text-sm font-semibold text-brand-600 hover:underline">Back to home</Link>
      <h1 className="mt-4 text-3xl font-extrabold text-slate-900">Create your student account</h1>
      <p className="mt-1 text-sm text-slate-500">Already registered? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Log in</Link></p>

      <form onSubmit={handleSubmit(onSubmit)} className="card mt-8 grid gap-4 p-6 sm:grid-cols-2" noValidate>
        <Field label="Full name" error={errors.name?.message} className="sm:col-span-2">
          <input className={`input ${err("name")}`} {...register("name", { required: "Enter your full name", maxLength: { value: 100, message: "Name is too long" } })} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <input type="email" className={`input ${err("email")}`} {...register("email", { required: "Enter your email", pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email" } })} />
        </Field>
        <Field label="Phone (optional)" error={errors.phone?.message}>
          <input className={`input ${err("phone")}`} {...register("phone", { pattern: { value: /^[0-9+\-\s]{7,15}$/, message: "Enter a valid phone number" } })} />
        </Field>
        <Field label="Roll number" error={errors.rollNumber?.message}>
          <input className={`input ${err("rollNumber")}`} {...register("rollNumber", { required: "Enter your roll number" })} />
        </Field>
        <Field label="Department" error={errors.department?.message}>
          <select className={`input ${err("department")}`} {...register("department", { required: "Select your department" })}>
            <option value="">Select department</option>
            {meta?.departments.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Passing-out year" error={errors.batch?.message}>
          <input type="number" className={`input ${err("batch")}`} {...register("batch", { required: "Enter your batch year", min: { value: 2000, message: "Enter a valid year" }, max: { value: 2100, message: "Enter a valid year" } })} />
        </Field>
        <Field label="Current CGPA" error={errors.cgpa?.message}>
          <input type="number" step="0.01" className={`input ${err("cgpa")}`} {...register("cgpa", { required: "Enter your CGPA", min: { value: 0, message: "CGPA must be 0 to 10" }, max: { value: 10, message: "CGPA must be 0 to 10" } })} />
        </Field>
        <Field label="Active backlogs" error={errors.backlogs?.message}>
          <input type="number" className={`input ${err("backlogs")}`} {...register("backlogs", { required: "Enter 0 if none", min: { value: 0, message: "Cannot be negative" } })} />
        </Field>
        <span className="hidden sm:block" />
        <Field label="Password" error={errors.password?.message} hint="At least 8 characters with upper case, lower case and a number">
          <input type="password" autoComplete="new-password" className={`input ${err("password")}`}
            {...register("password", { required: "Choose a password", minLength: { value: 8, message: "At least 8 characters" }, validate: (v) => (/[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v)) || "Use upper case, lower case and a number" })} />
        </Field>
        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          <input type="password" autoComplete="new-password" className={`input ${err("confirmPassword")}`}
            {...register("confirmPassword", { required: "Confirm your password", validate: (v) => v === watch("password") || "Passwords do not match" })} />
        </Field>
        <button className="btn-primary py-2.5 sm:col-span-2" disabled={loading}>{loading && <Spinner className="h-4 w-4" />} Create account</button>
      </form>
    </div>
  );
}
