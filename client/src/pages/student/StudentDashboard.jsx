import { Link } from "react-router-dom";
import { FiFileText, FiLayers, FiCalendar, FiBell, FiAward } from "react-icons/fi";
import useFetch from "../../hooks/useFetch";
import { useAuth } from "../../context/AuthContext";
import { PageLoader, ErrorState, EmptyState } from "../../components/ui/Feedback";
import { PageHeader, StatCard, ChartCard } from "../../components/ui/Layout";
import { StatusBadge, ProgressBar, CompanyLogo } from "../../components/ui/Badges";
import { StatusPie } from "../../components/charts/DashboardCharts";
import { fmtDate, fmtDateTime, money } from "../../utils/format";

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch("/dashboard/student");
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const { student, profileCompletion, stats, statusDistribution, recentApplications, upcomingInterviews, announcements } = data;

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} subtitle={`${student.rollNumber}, ${student.department}, batch ${student.batch}`} />

      {student.isPlaced && (
        <div className="mb-6 flex items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <FiAward className="h-8 w-8 shrink-0 text-emerald-600" />
          <div>
            <p className="font-bold text-emerald-900">You are placed at {student.placedCompany?.name}</p>
            <p className="text-sm text-emerald-700">Package: {money(student.placedPackage)}. Congratulations!</p>
          </div>
        </div>
      )}

      {profileCompletion < 100 && (
        <div className="card mb-6 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900">Your profile is {profileCompletion}% complete</h3>
              <p className="text-sm text-slate-500">Add a resume, skills and projects so officers can review you faster.</p>
            </div>
            <Link to="/student/profile" className="btn-primary shrink-0">Complete profile</Link>
          </div>
          <div className="mt-4"><ProgressBar value={profileCompletion} /></div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="My applications" value={stats.totalApplications} icon={FiFileText} />
        <StatCard label="Jobs you are eligible for" value={stats.eligibleOpenJobs} icon={FiLayers} tone="green" />
        <StatCard label="Upcoming interviews" value={stats.upcomingInterviews} icon={FiCalendar} tone="violet" />
        <StatCard label="Unread notifications" value={stats.unreadNotifications} icon={FiBell} tone="amber" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ChartCard title="My application status"><StatusPie data={statusDistribution} /></ChartCard>

        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between px-5 pt-5">
            <h3 className="font-bold text-slate-900">Recent applications</h3>
            <Link to="/student/applications" className="text-sm font-semibold text-brand-600 hover:underline">Track all</Link>
          </div>
          {!recentApplications.length ? (
            <EmptyState icon={FiFileText} title="You have not applied yet" text="Browse the jobs you are eligible for and apply." action={<Link to="/student/jobs" className="btn-primary">Browse jobs</Link>} />
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {recentApplications.map((a) => (
                <li key={a._id} className="flex items-center gap-3 px-5 py-3">
                  <CompanyLogo company={a.job?.company} size="h-10 w-10" />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{a.job?.title}</p><p className="truncate text-xs text-slate-500">{a.job?.company?.name} ({money(a.job?.packageLpa)}), applied {fmtDate(a.createdAt)}</p></div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="px-5 pt-5"><h3 className="font-bold text-slate-900">Upcoming interviews</h3></div>
          {!upcomingInterviews.length ? <EmptyState icon={FiCalendar} title="No interviews scheduled" /> : (
            <ul className="mt-3 divide-y divide-slate-100">
              {upcomingInterviews.map((i) => (
                <li key={i._id} className="px-5 py-3"><p className="text-sm font-semibold">{i.job?.title} at {i.job?.company?.name}</p><p className="text-xs font-medium text-violet-600">{fmtDateTime(i.scheduledAt)} ({i.round}, {i.mode})</p></li>
              ))}
            </ul>
          )}
        </div>

        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between px-5 pt-5">
            <h3 className="font-bold text-slate-900">Announcements</h3>
            <Link to="/student/announcements" className="text-sm font-semibold text-brand-600 hover:underline">View all</Link>
          </div>
          {!announcements.length ? <EmptyState title="No announcements" /> : (
            <ul className="mt-3 divide-y divide-slate-100">
              {announcements.map((a) => (
                <li key={a._id} className="px-5 py-3"><p className="text-sm font-semibold">{a.title}</p><p className="line-clamp-2 text-xs text-slate-600">{a.message}</p><p className="mt-1 text-[11px] text-slate-400">{fmtDate(a.createdAt)}</p></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
