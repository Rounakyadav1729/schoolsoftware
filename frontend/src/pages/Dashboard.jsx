import { useEffect, useMemo, useState } from 'react';
import { Chart } from 'primereact/chart';
import { Avatar } from 'primereact/avatar';
import { Skeleton } from 'primereact/skeleton';
import { Button } from 'primereact/button';
import api, { errMsg } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { chartTheme, fmtDate } from '../utils/format';

const ICONS = { student: 'pi pi-user-plus', teacher: 'pi pi-id-card', fee: 'pi pi-wallet', user: 'pi pi-users', system: 'pi pi-cog' };

const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  return `${Math.floor(s / 86400)} d ago`;
};

export default function Dashboard() {
  const { school } = useAuth();
  const { isDark } = useTheme();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const cur = school?.preferences?.currency || '₹';

  useEffect(() => {
    api.get('/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(errMsg(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  const t = chartTheme(isDark);
  const baseOptions = useMemo(() => ({
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: t.text, usePointStyle: true } } },
    scales: {
      x: { ticks: { color: t.text }, grid: { display: false } },
      y: { ticks: { color: t.text }, grid: { color: t.grid }, beginAtZero: true },
    },
  }), [t.text, t.grid]);

  const monthly = useMemo(() => ({
    labels: data?.monthlyFees.map((m) => m.label) || [],
    datasets: [
      { label: 'Collected', backgroundColor: '#6366f1', borderRadius: 8, data: data?.monthlyFees.map((m) => m.collected) || [] },
      { label: 'Pending', backgroundColor: '#fb923c', borderRadius: 8, data: data?.monthlyFees.map((m) => m.pending) || [] },
    ],
  }), [data]);

  const statusColors = { Paid: '#10b981', Partial: '#f59e0b', Pending: '#ef4444' };
  const status = useMemo(() => ({
    labels: data?.feeStatus.map((s) => s.label) || [],
    datasets: [{
      data: data?.feeStatus.map((s) => s.count) || [],
      backgroundColor: data?.feeStatus.map((s) => statusColors[s.label] || '#94a3b8') || [],
      borderWidth: 0,
    }],
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [data]);

  const classWise = useMemo(() => ({
    labels: data?.classWise.map((c) => c.label) || [],
    datasets: [{ label: 'Students', backgroundColor: '#8b5cf6', borderRadius: 8, data: data?.classWise.map((c) => c.count) || [] }],
  }), [data]);

  const noFees = !loading && data && data.feeStatus.length === 0;
  const noStudents = !loading && data && data.classWise.length === 0;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Overview of ${school?.schoolName || 'your school'}`} />

      <div className="grid">
        {[
          { label: 'Total Students', value: data?.totals.students, icon: 'pi pi-users', color: 'indigo' },
          { label: 'Total Teachers', value: data?.totals.teachers, icon: 'pi pi-id-card', color: 'violet' },
          { label: 'Fees Collected', value: data?.totals.feesCollected, icon: 'pi pi-wallet', color: 'green', prefix: cur },
          { label: 'Pending Fees', value: data?.totals.pendingFees, icon: 'pi pi-clock', color: 'orange', prefix: cur },
          { label: 'Recent Admissions (30d)', value: data?.totals.recentAdmissions, icon: 'pi pi-user-plus', color: 'pink' },
        ].map((c, i) => (
          <div key={c.label} className="col-12 md:col-6 xl:col">
            <StatCard {...c} loading={loading} delay={i * 80} />
          </div>
        ))}
      </div>

      <div className="grid mt-1">
        <div className="col-12 xl:col-8">
          <div className="panel fade-up" style={{ animationDelay: '200ms' }}>
            <h3 className="panel-title">Fee collection (last 6 months)</h3>
            {loading ? <Skeleton height="300px" /> : (
              <div className="chart-box"><Chart type="bar" data={monthly} options={baseOptions} style={{ height: '100%' }} /></div>
            )}
          </div>
        </div>
        <div className="col-12 md:col-6 xl:col-4">
          <div className="panel fade-up h-full" style={{ animationDelay: '260ms' }}>
            <h3 className="panel-title">Fee status</h3>
            {loading ? <Skeleton height="260px" /> : noFees ? (
              <div className="empty-state"><i className="pi pi-chart-pie" />No fee records yet</div>
            ) : (
              <div className="chart-box small">
                <Chart type="doughnut" data={status} style={{ height: '100%' }}
                  options={{ maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom', labels: { color: t.text, usePointStyle: true } } } }} />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid">
        <div className="col-12 xl:col-4">
          <div className="panel fade-up h-full" style={{ animationDelay: '300ms' }}>
            <h3 className="panel-title">Students by class</h3>
            {loading ? <Skeleton height="260px" /> : noStudents ? (
              <div className="empty-state"><i className="pi pi-users" />Add students to see this chart</div>
            ) : (
              <div className="chart-box small">
                <Chart type="bar" data={classWise} style={{ height: '100%' }}
                  options={{ ...baseOptions, plugins: { legend: { display: false } } }} />
              </div>
            )}
          </div>
        </div>

        <div className="col-12 md:col-6 xl:col-4">
          <div className="panel fade-up h-full" style={{ animationDelay: '340ms' }}>
            <h3 className="panel-title">Recent admissions</h3>
            {loading ? <Skeleton height="200px" /> : data.recentAdmissions.length === 0 ? (
              <div className="empty-state"><i className="pi pi-user-plus" />No admissions yet</div>
            ) : data.recentAdmissions.map((s) => (
              <div key={s._id} className="activity-item align-items-center">
                <Avatar image={s.photo || undefined} label={s.photo ? undefined : s.name[0]} shape="circle" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold white-space-nowrap overflow-hidden text-overflow-ellipsis">{s.name}</div>
                  <div className="text-xs text-color-secondary">{s.class}{s.section ? ` - ${s.section}` : ''} · {s.studentId}</div>
                </div>
                <div className="text-xs text-color-secondary">{fmtDate(s.admissionDate)}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-12 md:col-6 xl:col-4">
          <div className="panel fade-up h-full" style={{ animationDelay: '380ms' }}>
            <h3 className="panel-title">Recent activities</h3>
            {loading ? <Skeleton height="200px" /> : data.activities.length === 0 ? (
              <div className="empty-state"><i className="pi pi-history" />Nothing yet. Activity will appear here.</div>
            ) : data.activities.map((a) => (
              <div key={a._id} className="activity-item">
                <div className="activity-dot"><i className={ICONS[a.type] || ICONS.system} /></div>
                <div>
                  <div className="text-sm">{a.message}</div>
                  <div className="text-xs text-color-secondary">{a.actor} · {timeAgo(a.createdAt)}</div>
                </div>
              </div>
            ))}
            <Button label="Refresh" icon="pi pi-refresh" text size="small" className="mt-2" onClick={() => window.location.reload()} />
          </div>
        </div>
      </div>
    </>
  );
}
