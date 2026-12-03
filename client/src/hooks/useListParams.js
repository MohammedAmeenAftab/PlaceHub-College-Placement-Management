import { useMemo, useState } from "react";
import useDebounce from "./useDebounce";

// Keeps search / filters / page / sort for a list page and builds the API query params.
export default function useListParams(initial = {}, defaultSort = "", limit = 10) {
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState(defaultSort);
  const search = useDebounce(filters.search || "", 400);

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const toggleSort = (field) => {
    setSort((s) => {
      const [f, d] = s.split(":");
      return f === field ? `${field}:${d === "asc" ? "desc" : "asc"}` : `${field}:asc`;
    });
    setPage(1);
  };

  const params = useMemo(() => {
    const p = { ...filters, search, page, limit };
    if (sort) p.sort = sort;
    Object.keys(p).forEach((k) => (p[k] === "" || p[k] == null) && delete p[k]);
    return p;
  }, [filters, search, page, sort, limit]);

  return { filters, setFilter, setPage, sort, toggleSort, params };
}
