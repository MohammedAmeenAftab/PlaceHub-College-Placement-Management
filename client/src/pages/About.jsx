import { Link } from "react-router-dom";

const STEPS = [
  ["Student registers", "Creates an account with roll number, department, CGPA and backlogs, then completes the profile and uploads a resume."],
  ["Officer posts a job", "A company and job are added with minimum CGPA, eligible departments and a deadline. Eligible students are notified."],
  ["Student applies", "The system checks eligibility. If the student qualifies, the application is recorded once and only once."],
  ["Officer reviews", "Applications move through review, shortlist and interview. Each change is saved in the history and sent to the student."],
  ["Results are published", "Selected students count toward placement statistics, and the officer publishes the results for the batch."],
];

export default function About() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="text-4xl font-extrabold text-navy-900">About PlaceHub</h1>
      <p className="mt-4 text-lg text-slate-600">
        Placement offices often run on spreadsheets, email threads and notice boards. PlaceHub replaces that with one system where the
        rules are enforced automatically and every student can see where they stand.
      </p>
      <h2 className="mt-12 text-2xl font-bold text-slate-900">How a placement moves through the system</h2>
      <ol className="mt-6 space-y-4">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="flex gap-4 rounded-2xl border border-slate-200 p-5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
            <div><h3 className="font-bold text-slate-900">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></div>
          </li>
        ))}
      </ol>
      <div className="mt-12 rounded-2xl bg-slate-50 p-6">
        <h2 className="text-xl font-bold text-slate-900">Access is based on role</h2>
        <p className="mt-2 text-sm text-slate-600">
          Students can only see and change their own data. Placement officers manage companies, jobs and applications. Administrators
          manage everything, including officer accounts. These rules are enforced by the server, not only by the screens.
        </p>
        <Link to="/register" className="btn-primary mt-5">Create student account</Link>
      </div>
    </div>
  );
}
