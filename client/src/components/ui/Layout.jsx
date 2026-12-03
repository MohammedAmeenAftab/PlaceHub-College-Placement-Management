export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const StatCard = ({ label, value, icon: Icon, tone = "brand", hint }) => {
  const tones = {
    brand: "bg-brand-50 text-brand-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
    red: "bg-red-50 text-red-600",
    sky: "bg-sky-50 text-sky-600",
  };
  return (
    <div className="card flex items-center gap-4 p-5">
      {Icon && <div className={`rounded-xl p-3 ${tones[tone]}`}><Icon className="h-6 w-6" /></div>}
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="truncate text-2xl font-extrabold text-slate-900">{value}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
};

export const ChartCard = ({ title, subtitle, children, className = "" }) => (
  <div className={`card p-5 ${className}`}>
    <h3 className="font-bold text-slate-900">{title}</h3>
    {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
    <div className="mt-4">{children}</div>
  </div>
);
