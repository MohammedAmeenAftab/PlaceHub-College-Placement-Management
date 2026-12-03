import { FiUsers, FiCheckCircle, FiUserX, FiBriefcase, FiLayers, FiFileText, FiPercent } from "react-icons/fi";
import useFetch from "../../hooks/useFetch";
import { PageLoader, ErrorState } from "../../components/ui/Feedback";
import { PageHeader, StatCard, ChartCard } from "../../components/ui/Layout";
import { MonthlyPlacementsChart, DepartmentChart, StatusPie } from "../../components/charts/DashboardCharts";
import RecentApplications from "../../components/RecentApplications";

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch("/dashboard/admin");
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const { stats, charts, recentApplications } = data;

  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Live placement figures from the database." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total students" value={stats.totalStudents} icon={FiUsers} />
        <StatCard label="Placed students" value={stats.placedStudents} icon={FiCheckCircle} tone="green" />
        <StatCard label="Unplaced students" value={stats.unplacedStudents} icon={FiUserX} tone="amber" />
        <StatCard label="Placement percentage" value={`${stats.placementPercentage}%`} icon={FiPercent} tone="violet" />
        <StatCard label="Companies" value={stats.totalCompanies} icon={FiBriefcase} tone="sky" />
        <StatCard label="Job opportunities" value={stats.totalJobs} icon={FiLayers} hint={`${stats.openJobs} open now`} />
        <StatCard label="Applications" value={stats.totalApplications} icon={FiFileText} tone="violet" />
        <StatCard label="Placement officers" value={stats.totalOfficers} icon={FiUsers} tone="green" hint={`${stats.upcomingInterviews} interviews coming up`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ChartCard title="Monthly placements" subtitle="Offers accepted in the last 12 months" className="lg:col-span-2">
          <MonthlyPlacementsChart data={charts.monthlyPlacements} />
        </ChartCard>
        <ChartCard title="Application status" subtitle="All applications">
          <StatusPie data={charts.statusDistribution} />
        </ChartCard>
        <ChartCard title="Department-wise placement" subtitle="Placed and not placed students" className="lg:col-span-2">
          <DepartmentChart data={charts.departmentStats} />
        </ChartCard>
        <RecentApplications rows={recentApplications} role="admin" />
      </div>
    </>
  );
}
