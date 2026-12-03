import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell, AreaChart, Area } from "recharts";
import { STATUS_COLORS } from "../../utils/format";

const axis = { fontSize: 12, fill: "#64748b" };
const NoData = () => <p className="flex h-[260px] items-center justify-center text-sm text-slate-400">No data to show yet</p>;

export function MonthlyPlacementsChart({ data }) {
  if (!data?.some((d) => d.placements)) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ left: -20, right: 8 }}>
        <defs>
          <linearGradient id="pl" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={false} />
        <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
        <Tooltip />
        <Area type="monotone" dataKey="placements" name="Offers" stroke="#4f46e5" strokeWidth={2.5} fill="url(#pl)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function DepartmentChart({ data }) {
  if (!data?.length) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ left: -20, right: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="department" tick={axis} tickLine={false} axisLine={false} />
        <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
        <Tooltip />
        <Legend iconType="circle" />
        <Bar dataKey="placed" name="Placed" stackId="a" fill="#10b981" />
        <Bar dataKey="unplaced" name="Not placed" stackId="a" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function StatusPie({ data }) {
  const rows = (data || []).filter((d) => d.count > 0);
  if (!rows.length) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={rows} dataKey="count" nameKey="status" innerRadius={58} outerRadius={92} paddingAngle={2}>
          {rows.map((r) => <Cell key={r.status} fill={STATUS_COLORS[r.status]} />)}
        </Pie>
        <Tooltip />
        <Legend iconType="circle" />
      </PieChart>
    </ResponsiveContainer>
  );
}
