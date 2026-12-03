import { useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { FiDownload, FiPercent, FiCheckCircle, FiUsers, FiTrendingUp } from "react-icons/fi";
import { toast } from "sonner";
import useFetch from "../../hooks/useFetch";
import { PageHeader, StatCard, ChartCard } from "../../components/ui/Layout";
import DataTable from "../../components/ui/DataTable";
import { PageLoader, ErrorState } from "../../components/ui/Feedback";
import { downloadFile, errMsg } from "../../utils/format";

function Calculator({ total, placed }) {
  const [t, setT] = useState(total);
  const [p, setP] = useState(placed);
  const pct = Number(t) > 0 ? ((Number(p) / Number(t)) * 100).toFixed(2) : "0.00";
  return (
    <div className="card p-5">
      <h3 className="font-bold text-slate-900">Placement percentage calculator</h3>
      <p className="text-xs text-slate-500">Starts with your live numbers. Change them to try a what-if.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div><label className="field-label" htmlFor="calc-total">Total students</label><input id="calc-total" type="number" min="0" className="input" value={t} onChange={(e) => setT(e.target.value)} /></div>
        <div><label className="field-label" htmlFor="calc-placed">Placed students</label><input id="calc-placed" type="number" min="0" className="input" value={p} onChange={(e) => setP(e.target.value)} /></div>
      </div>
      <p className="mt-4 text-3xl font-extrabold text-brand-600">{pct}%</p>
    </div>
  );
}

export default function ReportsPage() {
  const { data, loading, error, reload } = useFetch("/reports/summary");
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const exportFile = async (url, name) => {
    try { await downloadFile(url, name); toast.success("Report downloaded"); } catch (e) { toast.error(errMsg(e)); }
  };

  const deptCols = [
    { key: "department", label: "Department" },
    { key: "total", label: "Students" },
    { key: "placed", label: "Placed" },
    { key: "unplaced", label: "Not placed" },
    { key: "percentage", label: "Placement %", render: (d) => `${d.percentage}%` },
    { key: "averagePackage", label: "Avg package", render: (d) => (d.placed ? `${d.averagePackage} LPA` : "-") },
  ];
  const companyCols = [
    { key: "company", label: "Company" },
    { key: "offers", label: "Offers" },
    { key: "packageLpa", label: "Package", render: (c) => `${c.packageLpa} LPA` },
  ];

  return (
    <>
      <PageHeader title="Reports" subtitle="Placement statistics calculated from the database."
        actions={<>
          <button className="btn-outline" onClick={() => exportFile("/reports/students/export", "students.csv")}><FiDownload /> Students CSV</button>
          <button className="btn-primary" onClick={() => exportFile("/reports/placements/export", "placements.csv")}><FiDownload /> Placements CSV</button>
        </>} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total students" value={data.totalStudents} icon={FiUsers} />
        <StatCard label="Placed" value={data.placedStudents} icon={FiCheckCircle} tone="green" />
        <StatCard label="Placement percentage" value={`${data.placementPercentage}%`} icon={FiPercent} tone="violet" />
        <StatCard label="Highest package" value={`${data.packageStats.highest} LPA`} icon={FiTrendingUp} tone="amber" hint={`Average ${data.packageStats.average}, lowest ${data.packageStats.lowest}`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ChartCard title="Placement percentage by department" className="lg:col-span-2">
          {data.departments.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.departments} margin={{ left: -15, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 12, fill: "#64748b" }} tickLine={false} axisLine={false} />
                <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748b" }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="percentage" name="Placed" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="py-16 text-center text-sm text-slate-400">No students yet</p>}
        </ChartCard>
        <Calculator total={data.totalStudents} placed={data.placedStudents} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card"><h3 className="px-5 pt-5 font-bold text-slate-900">Department-wise report</h3><DataTable columns={deptCols} rows={data.departments} rowKey="department" emptyTitle="No data yet" /></div>
        <div className="card"><h3 className="px-5 pt-5 font-bold text-slate-900">Offers by company</h3><DataTable columns={companyCols} rows={data.companies} rowKey="company" emptyTitle="No offers yet" emptyText="Offers appear after students are selected." /></div>
      </div>
    </>
  );
}
