import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { Field } from "../../components/ui/Form";
import { Spinner } from "../../components/ui/Feedback";
import { errMsg } from "../../utils/format";

const DEMO = [
  { label: "Admin", email: "admin@college.edu", password: "ChangeMe@123" },
  { label: "Officer", email: "officer@college.edu", password: "Officer@123" },
  { label: "Student", email: "student@college.edu", password: "Student@123" },
];
const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO !== "false";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, setValue, formState: { errors } } = useForm();

  if (user) return <Navigate to={`/${user.role}/dashboard`} replace />;

  const onSubmit = async (values) => {
    setLoading(true);
    try {
      const u = await login(values);
      toast.success(`Welcome back, ${u.name.split(" ")[0]}`);
      const from = location.state?.from?.pathname;
      navigate(from && from.startsWith(`/${u.role}`) ? from : `/${u.role}/dashboard`, { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-navy-900 p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-extrabold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-500 text-sm">P</span> PlaceHub
        </Link>
        <div>
          <h2 className="max-w-md text-4xl font-extrabold leading-tight">One place for every application, interview and offer.</h2>
          <p className="mt-4 max-w-md text-slate-400">Log in as a student, placement officer or administrator. You will land on the dashboard for your role.</p>
        </div>
        <p className="text-sm text-slate-500">College placement management system</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-extrabold text-slate-900">Log in</h1>
          <p className="mt-1 text-sm text-slate-500">New student? <Link to="/register" className="font-semibold text-brand-600 hover:underline">Create an account</Link></p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
            <Field label="Email" error={errors.email?.message}>
              <input className={`input ${errors.email ? "input-error" : ""}`} type="email" autoComplete="email"
                {...register("email", { required: "Enter your email", pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email" } })} />
            </Field>
            <Field label="Password" error={errors.password?.message}>
              <div className="relative">
                <input className={`input pr-10 ${errors.password ? "input-error" : ""}`} type={show ? "text" : "password"} autoComplete="current-password"
                  {...register("password", { required: "Enter your password" })} />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </Field>
            <button className="btn-primary w-full py-2.5" disabled={loading}>{loading && <Spinner className="h-4 w-4" />} Log in</button>
          </form>

          {SHOW_DEMO && (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-4">
              <p className="text-sm font-semibold text-slate-700">Demo accounts</p>
              <p className="text-xs text-slate-500">Fill the form with a seeded account, then press Log in.</p>
              <div className="mt-3 flex gap-2">
                {DEMO.map((d) => (
                  <button key={d.label} type="button" className="btn-outline btn-sm flex-1"
                    onClick={() => { setValue("email", d.email, { shouldValidate: true }); setValue("password", d.password, { shouldValidate: true }); }}>
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
