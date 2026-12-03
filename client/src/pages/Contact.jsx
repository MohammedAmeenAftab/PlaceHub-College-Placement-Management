import { useForm } from "react-hook-form";
import { FiMail, FiPhone, FiMapPin } from "react-icons/fi";
import { toast } from "sonner";
import { Field } from "../components/ui/Form";

// Set these in client/.env to show your college's real details
const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || "placement@college.edu";
const CONTACT_PHONE = import.meta.env.VITE_CONTACT_PHONE || "+91 00000 00000";
const CONTACT_ADDRESS = import.meta.env.VITE_CONTACT_ADDRESS || "Training and Placement Cell, College campus";

export default function Contact() {
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // There is no mail server in this project, so the form opens the visitor's own email app with the message filled in.
  const onSubmit = ({ name, email, message }) => {
    const subject = encodeURIComponent(`Placement enquiry from ${name}`);
    const body = encodeURIComponent(`${message}\n\nFrom: ${name} (${email})`);
    window.location.assign(`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`);
    toast.success("Opening your email app to send the message");
    reset();
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2">
      <div>
        <h1 className="text-4xl font-extrabold text-navy-900">Contact the placement cell</h1>
        <p className="mt-4 text-slate-600">Companies who want to recruit from the campus, and students with account problems, can reach us here.</p>
        <ul className="mt-8 space-y-4 text-sm">
          <li className="flex items-center gap-3"><FiMail className="text-brand-600" /> {CONTACT_EMAIL}</li>
          <li className="flex items-center gap-3"><FiPhone className="text-brand-600" /> {CONTACT_PHONE}</li>
          <li className="flex items-center gap-3"><FiMapPin className="text-brand-600" /> {CONTACT_ADDRESS}</li>
        </ul>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6" noValidate>
        <Field label="Your name" error={errors.name?.message}>
          <input className="input" {...register("name", { required: "Enter your name" })} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <input className="input" type="email" {...register("email", { required: "Enter your email", pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email" } })} />
        </Field>
        <Field label="Message" error={errors.message?.message}>
          <textarea className="input" rows={5} {...register("message", { required: "Write a message", minLength: { value: 10, message: "Message must be at least 10 characters" } })} />
        </Field>
        <button className="btn-primary w-full">Send message</button>
      </form>
    </div>
  );
}
