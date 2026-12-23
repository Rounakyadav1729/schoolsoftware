export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const fmtMoney = (n, symbol = '₹') => `${symbol}${Number(n || 0).toLocaleString('en-IN')}`;

// Keep a PrimeReact Calendar happy: it needs Date objects, the API sends ISO strings
export const toDate = (v) => (v ? new Date(v) : null);

export const CLASSES = [
  'Nursery', 'LKG', 'UKG',
  ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`),
];
export const SECTIONS = ['A', 'B', 'C', 'D', 'E'];

export const chartTheme = (isDark) => ({
  text: isDark ? '#cbd5e1' : '#475569',
  grid: isDark ? 'rgba(148,163,184,0.15)' : 'rgba(100,116,139,0.15)',
});
