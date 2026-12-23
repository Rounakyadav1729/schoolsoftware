import { useCallback, useEffect, useRef, useState } from 'react';
import api, { downloadCsv, errMsg } from '../api/client';
import { useToast } from '../context/ToastContext';

/**
 * Server-side paginated list + CRUD for a resource endpoint (e.g. "students").
 * Search is debounced; filters/sort/page changes refetch from the API.
 */
export default function useCrud(endpoint, { initialFilters = {}, limit = 10 } = {}) {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(limit);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [sort, setSort] = useState({ sortField: 'createdAt', sortOrder: -1 });
  const reqId = useRef(0);

  const params = useCallback(
    () => ({
      page,
      limit: pageSize,
      search: search || undefined,
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      ...sort,
    }),
    [page, pageSize, search, filters, sort]
  );

  const fetchData = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    try {
      const { data } = await api.get(`/${endpoint}`, { params: params() });
      if (id !== reqId.current) return; // ignore stale responses
      setRows(data.data);
      setTotal(data.total);
    } catch (err) {
      if (id === reqId.current) toast.error(errMsg(err));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [endpoint, params, toast]);

  // Debounce so typing in the search box doesn't fire a request per keystroke
  useEffect(() => {
    const t = setTimeout(fetchData, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [fetchData, search]);

  const save = async (id, payload) => {
    setSaving(true);
    try {
      const { data } = id
        ? await api.put(`/${endpoint}/${id}`, payload)
        : await api.post(`/${endpoint}`, payload);
      toast.success(id ? 'Updated successfully' : 'Added successfully');
      await fetchData();
      return data;
    } catch (err) {
      toast.error(errMsg(err));
      return null;
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/${endpoint}/${id}`);
      toast.success('Deleted successfully');
      // Step back a page if we just deleted the last row on this page
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else await fetchData();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const exportCsv = async () => {
    try {
      const { page: _p, limit: _l, sortField, sortOrder, ...rest } = params();
      await downloadCsv(`/${endpoint}/export`, rest, `${endpoint}.csv`);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const onSearch = (v) => { setSearch(v); setPage(1); };
  const onFilter = (key, v) => { setFilters((f) => ({ ...f, [key]: v })); setPage(1); };
  const onPage = (e) => { setPage(e.page + 1); setPageSize(e.rows); };
  const onSort = (e) => {
    setSort({ sortField: e.sortField, sortOrder: e.sortOrder });
    setPage(1);
  };

  return {
    rows, total, loading, saving, page, pageSize, search, filters, sort,
    onSearch, onFilter, onPage, onSort, save, remove, exportCsv, refresh: fetchData,
  };
}
