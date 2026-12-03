import { STATUS_STYLES, fileUrl, initials } from "../../utils/format";

export const StatusBadge = ({ status }) => (
  <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status] || "bg-slate-100 text-slate-700"}`}>
    {status}
  </span>
);

export const Avatar = ({ name, photo, size = "h-9 w-9", text = "text-xs" }) => {
  const src = fileUrl(photo);
  return src ? (
    <img src={src} alt={name} className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${size} ${text} flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700`}>
      {initials(name) || "?"}
    </span>
  );
};

export const ProgressBar = ({ value, color = "bg-brand-600" }) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
    <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${Math.min(100, value || 0)}%` }} />
  </div>
);

export const CompanyLogo = ({ company, size = "h-11 w-11" }) => {
  const src = fileUrl(company?.logo);
  return src ? (
    <img src={src} alt={company?.name} className={`${size} shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1`} />
  ) : (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-xl bg-navy-800 text-sm font-bold text-white`}>
      {initials(company?.name || "?")}
    </span>
  );
};
