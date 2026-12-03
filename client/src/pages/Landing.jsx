import { Link } from "react-router-dom";
import { FiCheckCircle, FiCalendar, FiFileText, FiBarChart2, FiShield, FiUsers } from "react-icons/fi";
import { StatusBadge } from "../components/ui/Badges";

const STAGES = ["Applied", "Under Review", "Shortlisted", "Interview Scheduled", "Selected"];

function PipelineCard() {
  const current = 2;
  return (
    <div className="rounded-3xl bg-navy-900 p-5 shadow-2xl shadow-brand-600/20 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-400">Example application</p>
          <p className="mt-1 text-lg font-bold text-white">Software Engineer</p>
          <p className="text-sm text-slate-400">TechNova Solutions, Bengaluru</p>
        </div>
        <StatusBadge status="Shortlisted" />
      </div>
      <ol className="mt-7 space-y-0">
        {STAGES.map((s, i) => (
          <li key={s} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${i < current ? "bg-emerald-500 text-white" : i === current ? "bg-brand-500 text-white ring-4 ring-brand-500/30" : "bg-white/10 text-slate-400"}`}>
                {i < current ? <FiCheckCircle /> : i + 1}
              </span>
              {i < STAGES.length - 1 && <span className={`h-7 w-0.5 ${i < current ? "bg-emerald-500" : "bg-white/10"}`} />}
            </div>
            <p className={`pt-0.5 text-sm font-medium ${i <= current ? "text-white" : "text-slate-500"}`}>{s}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

const FEATURES = [
  { icon: FiShield, title: "Eligibility checked for you", text: "CGPA, department and backlog rules are checked before a student applies, and the reason is shown when they do not qualify." },
  { icon: FiCalendar, title: "Interview scheduling", text: "Officers book rounds with a date, mode and venue. Students are notified and see everything in one place." },
  { icon: FiFileText, title: "Resumes in one place", text: "Students upload a PDF once. Officers download it from the application, and nobody else can." },
  { icon: FiBarChart2, title: "Reports without spreadsheets", text: "Department-wise placement, package statistics and company offers, with CSV export for the college office." },
];

const ROLES = [
  { title: "Students", text: "Build a profile, find jobs you qualify for, apply, and follow every application until the offer.", cta: "Create account", to: "/register" },
  { title: "Placement officers", text: "Add companies and jobs, review applications, shortlist, schedule interviews, and publish results.", cta: "Officer log in", to: "/login" },
  { title: "Administrators", text: "Manage students and officers, watch placement statistics, and export reports.", cta: "Admin log in", to: "/login" },
];

export default function Landing() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-24">
        <div>
          <h1 className="text-4xl font-extrabold leading-[1.1] text-navy-900 sm:text-5xl">
            Track every placement, from first application to offer letter.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-slate-600">
            PlaceHub gives students, placement officers and administrators one shared view of companies, jobs, applications and interviews.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary px-6 py-3">Create student account</Link>
            <Link to="/login" className="btn-outline px-6 py-3">Log in</Link>
          </div>
        </div>
        <PipelineCard />
      </section>

      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="max-w-xl text-3xl font-extrabold text-navy-900">What the placement cell gets</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="card flex gap-4 p-6">
                <div className="h-fit rounded-xl bg-brand-50 p-3 text-brand-600"><f.icon className="h-5 w-5" /></div>
                <div>
                  <h3 className="font-bold text-slate-900">{f.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="flex items-center gap-3 text-3xl font-extrabold text-navy-900"><FiUsers className="text-brand-600" /> Built for three roles</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {ROLES.map((r) => (
            <div key={r.title} className="flex flex-col rounded-2xl border border-slate-200 p-6">
              <h3 className="text-lg font-bold text-slate-900">{r.title}</h3>
              <p className="mt-2 flex-1 text-sm text-slate-600">{r.text}</p>
              <Link to={r.to} className="btn-outline mt-5 self-start">{r.cta}</Link>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
