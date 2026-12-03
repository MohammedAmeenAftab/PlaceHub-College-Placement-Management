import { FiAlertTriangle, FiInbox } from "react-icons/fi";

export const Spinner = ({ className = "h-5 w-5" }) => (
  <span className={`inline-block animate-spin rounded-full border-2 border-brand-200 border-t-brand-600 ${className}`} role="status" aria-label="Loading" />
);

export const PageLoader = () => (
  <div className="flex min-h-[40vh] items-center justify-center">
    <Spinner className="h-8 w-8" />
  </div>
);

export const EmptyState = ({ icon: Icon = FiInbox, title = "Nothing here yet", text, action }) => (
  <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
    <div className="mb-4 rounded-2xl bg-brand-50 p-4 text-brand-600"><Icon className="h-7 w-7" /></div>
    <h3 className="text-base font-semibold text-slate-800">{title}</h3>
    {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div className="card flex flex-col items-center px-6 py-12 text-center">
    <div className="mb-4 rounded-2xl bg-red-50 p-4 text-red-600"><FiAlertTriangle className="h-7 w-7" /></div>
    <h3 className="font-semibold text-slate-800">Could not load this page</h3>
    <p className="mt-1 text-sm text-slate-500">{message}</p>
    {onRetry && <button className="btn-outline mt-5" onClick={onRetry}>Try again</button>}
  </div>
);
