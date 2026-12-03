import { Link } from "react-router-dom";
import { FiUsers, FiPercent, FiLayers, FiClock, FiCalendar } from "react-icons/fi";
import useFetch from "../../hooks/useFetch";
import { PageLoader, ErrorState, EmptyState } from "../../components/ui/Feedback";
import { PageHeader, StatCard, ChartCard } from "../../components/ui/Layout";
import { CompanyLogo } from "../../components/ui/Badges";
import { MonthlyPlacementsChart, DepartmentChart, StatusPie } from "../../components/charts/DashboardCharts";
import RecentApplications from "../../components/RecentApplications";
import { fmtDate, fmtDateTime } from "../../utils/format";

export default function OfficerDashboard() {
  const { data, loading, error, reload } = useFetch("/dashboard/officer");
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const { stats, charts, recentApplications, upcomingDrives, nextInterviews } = data;

  return (
    <>
      <PageHeader title="Placement dashboard" subtitle="What needs your attention today." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Applications to review" value={stats.pendingReviews} icon={FiClock} tone="amber" />
        <StatCard label="Upcoming interviews" value={stats.upcomingInterviews} icon={FiCalendar} tone="violet" />
        <StatCard label="Open jobs" value={stats.openJobs} icon={FiLayers} hint={`${stats.totalCompanies} companies`} />
        <StatCard label="Placement percentage" value={`${stats.placementPercentage}%`} icon={FiPercent} tone="green" hint={`${stats.placedStudents} of ${stats.totalStudents} students`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ChartCard title="Monthly placements" subtitle="Offers accepted in the last 12 months" className="lg:col-span-2">
          <MonthlyPlacementsChart data={charts.monthlyPlacements} />
        </ChartCard>
        <ChartCard title="Application status"><StatusPie data={charts.statusDistribution} /></ChartCard>
        <ChartCard title="Department-wise placement" className="lg:col-span-2"><DepartmentChart data={charts.departmentStats} /></ChartCard>

        <div className="card">
          <div className="flex items-center justify-between px-5 pt-5">
            <h3 className="font-bold text-slate-900">Next interviews</h3>
            <Link to="/officer/interviews" className="text-sm font-semibold text-brand-600 hover:underline">View all</Link>
          </div>
          {!nextInterviews.length ? <EmptyState icon={FiCalendar} title="No interviews scheduled" text="Shortlist a student, then schedule an interview." /> : (
            <ul className="mt-3 divide-y divide-slate-100">
              {nextInterviews.map((i) => (
                <li key={i._id} className="px-5 py-3">
                  <p className="text-sm font-semibold text-slate-800">{i.student?.user?.name}</p>
                  <p className="text-xs text-slate-500">{i.job?.title} at {i.job?.company?.name}</p>
                  <p className="mt-0.5 text-xs font-medium text-violet-600">{fmtDateTime(i.scheduledAt)} ({i.round})</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between px-5 pt-5">
            <h3 className="font-bold text-slate-900">Upcoming drives</h3>
            <Link to="/officer/drives" className="text-sm font-semibold text-brand-600 hover:underline">Manage drives</Link>
          </div>
          {!upcomingDrives.length ? <EmptyState title="No upcoming drives" text="Create a placement drive to announce it to students." /> : (
            <ul className="mt-3 grid gap-3 p-5 pt-2 sm:grid-cols-2">
              {upcomingDrives.map((d) => (
                <li key={d._id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                  <CompanyLogo company={d.company} />
                  <div className="min-w-0"><p className="truncate text-sm font-semibold">{d.title}</p><p className="text-xs text-slate-500">{fmtDate(d.date)}{d.venue ? `, ${d.venue}` : ""}</p></div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="lg:col-span-3"><RecentApplications rows={recentApplications} role="officer" /></div>
      </div>
      <p className="mt-4 text-xs text-slate-400"><FiUsers className="mr-1 inline" /> {stats.totalStudents} registered students</p>
    </>
  );
}
