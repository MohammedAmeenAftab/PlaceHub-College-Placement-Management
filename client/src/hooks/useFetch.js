import { useState, useEffect, useCallback, useRef } from "react";
import api from "../services/api";

// GET helper: returns { data, pagination, raw, loading, error, reload }
export default function useFetch(url, params, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, pagination: null, raw: null, loading: enabled, error: null });
  const latest = useRef(0);
  const key = JSON.stringify([url, params]);

  const load = useCallback(async () => {
    const id = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await api.get(url, { params });
      if (id !== latest.current) return; // a newer request replaced this one
      setState({ data: res.data.data, pagination: res.data.pagination || null, raw: res.data, loading: false, error: null });
    } catch (err) {
      if (id !== latest.current) return;
      setState((s) => ({ ...s, loading: false, error: err.userMessage || "Failed to load data" }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (enabled) load();
  }, [load, enabled]);

  return { ...state, reload: load };
}
