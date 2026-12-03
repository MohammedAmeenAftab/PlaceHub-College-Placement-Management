import { useState } from "react";
import { FiSearch, FiX } from "react-icons/fi";

export const Field = ({ label, error, hint, children, className = "" }) => (
  <div className={className}>
    {label && <label className="field-label">{label}</label>}
    {children}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    {error && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{error}</p>}
  </div>
);

export const SearchInput = ({ value, onChange, placeholder = "Search..." }) => (
  <div className="relative">
    <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
    <input className="input pl-9" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
  </div>
);

// options: ["CSE", ...] or [{ value, label }]
export const FilterSelect = ({ value, onChange, options, placeholder, className = "" }) => (
  <select className={`input ${className}`} value={value} onChange={(e) => onChange(e.target.value)} aria-label={placeholder}>
    <option value="">{placeholder}</option>
    {options.map((o) => {
      const v = typeof o === "string" ? o : o.value;
      const l = typeof o === "string" ? o : o.label;
      return <option key={v} value={v}>{l}</option>;
    })}
  </select>
);

export const TagInput = ({ value = [], onChange, placeholder = "Type and press Enter" }) => {
  const [text, setText] = useState("");
  const add = () => {
    const t = text.trim().replace(/,$/, "");
    if (t && !value.includes(t)) onChange([...value, t]);
    setText("");
  };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-300 bg-white p-2 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700">
          {t}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove ${t}`}><FiX /></button>
        </span>
      ))}
      <input
        className="min-w-[120px] flex-1 bg-transparent px-1 py-1 text-sm outline-none"
        value={text}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
          if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={add}
      />
    </div>
  );
};
