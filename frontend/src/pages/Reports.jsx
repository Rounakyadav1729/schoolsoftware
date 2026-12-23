import { useEffect, useMemo, useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Chart } from 'primereact/chart';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Skeleton } from 'primereact/skeleton';
import api, { downloadCsv, errMsg } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { chartTheme, fmtMoney } from '../utils/format';

export default function Reports() {
  const { school } = useAuth();
  const { isDark } = useTheme();
  const toast = useToast();
  const cur = school?.preferences?.currency || '₹';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/reports/summary')
      .then((r) => setData(r.data))
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }, [toast]);

  const t = chartTheme(isDark);
  const chartData = useMemo(() => ({
    labels: data?.classFees.map((c) => c.class) || [],
    datasets: [
      { label: 'Collected', backgroundColor: '#10b981', borderRadius: 6, data: data?.classFees.map((c) => c.collected) || [] },
      { label: 'Pending', backgroundColor: '#f97316', borderRadius: 6, data: data?.classFees.map((c) => c.pending) || [] },
    ],
  }), [data]);

  const options = {
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: t.text, usePointStyle: true } } },
    scales: {
      x: { ticks: { color: t.text }, grid: { display: false } },
      y: { ticks: { color: t.text }, grid: { color: t.grid }, beginAtZero: true },
    },
  };

  const exp = async (path, name) => {
    try { await downloadCsv(path, {}, name); toast.success('Download started'); } catch (e) { toast.error(errMsg(e)); }
  };

  const totals = data?.classFees.reduce(
    (a, c) => ({ fee: a.fee + c.totalFee, paid: a.paid + c.collected, pending: a.pending + c.pending }),
    { fee: 0, paid: 0, pending: 0 }
  ) || { fee: 0, paid: 0, pending: 0 };
  const rate = totals.fee ? Math.round((totals.paid / totals.fee) * 100) : 0;

  return (
    <>
      <PageHeader title="Reports" subtitle="Fee collection, class strength and payroll at a glance">
        <Button label="Students CSV" icon="pi pi-download" severity="secondary" outlined onClick={() => exp('/students/export', 'students.csv')} />
        <Button label="Teachers CSV" icon="pi pi-download" severity="secondary" outlined onClick={() => exp('/teachers/export', 'teachers.csv')} />
        <Button label="Fees CSV" icon="pi pi-download" onClick={() => exp('/fees/export', 'fees.csv')} />
      </PageHeader>

      <div className="grid">
        <div className="col-12 md:col-6 xl:col-3"><StatCard label="Total billed" value={totals.fee} prefix={cur} icon="pi pi-receipt" color="indigo" loading={loading} /></div>
        <div className="col-12 md:col-6 xl:col-3"><StatCard label="Collected" value={totals.paid} prefix={cur} icon="pi pi-check-circle" color="green" loading={loading} delay={80} /></div>
        <div className="col-12 md:col-6 xl:col-3"><StatCard label="Collection rate (%)" value={rate} icon="pi pi-percentage" color="violet" loading={loading} delay={160} /></div>
        <div className="col-12 md:col-6 xl:col-3"><StatCard label="Monthly salary bill" value={data?.monthlySalaryBill} prefix={cur} icon="pi pi-briefcase" color="orange" loading={loading} delay={240} /></div>
      </div>

      <div className="grid">
        <div className="col-12 xl:col-7">
          <div className="panel fade-up h-full">
            <h3 className="panel-title">Fees by class</h3>
            {loading ? <Skeleton height="300px" /> : data.classFees.length === 0 ? (
              <div className="empty-state"><i className="pi pi-chart-bar" />No fee data yet</div>
            ) : <div className="chart-box"><Chart type="bar" data={chartData} options={options} style={{ height: '100%' }} /></div>}
          </div>
        </div>
        <div className="col-12 xl:col-5">
          <div className="panel fade-up h-full">
            <h3 className="panel-title">Top pending dues</h3>
            <DataTable value={data?.topPending || []} loading={loading} dataKey="_id" size="small" responsiveLayout="scroll"
              emptyMessage={<div className="empty-state"><i className="pi pi-check-circle" />No pending dues</div>}>
              <Column field="studentName" header="Student" />
              <Column field="class" header="Class" />
              <Column header="Due" body={(f) => <b className="text-orange-500">{fmtMoney(f.remainingAmount, cur)}</b>} />
              <Column header="Status" body={(f) => <Tag value={f.paymentStatus} severity={f.paymentStatus === 'Partial' ? 'warning' : 'danger'} />} />
            </DataTable>
          </div>
        </div>
      </div>

      <div className="grid">
        <div className="col-12 xl:col-7">
          <div className="panel fade-up">
            <h3 className="panel-title">Class-wise fee summary</h3>
            <DataTable value={data?.classFees || []} loading={loading} dataKey="class" size="small" responsiveLayout="scroll"
              emptyMessage={<div className="empty-state">No data</div>}>
              <Column field="class" header="Class" />
              <Column field="records" header="Records" />
              <Column header="Total fee" body={(r) => fmtMoney(r.totalFee, cur)} />
              <Column header="Collected" body={(r) => fmtMoney(r.collected, cur)} />
              <Column header="Pending" body={(r) => fmtMoney(r.pending, cur)} />
            </DataTable>
          </div>
        </div>
        <div className="col-12 xl:col-5">
          <div className="panel fade-up">
            <h3 className="panel-title">Students by class &amp; section</h3>
            <DataTable value={data?.sectionStudents || []} loading={loading} size="small" responsiveLayout="scroll" paginator rows={8}
              emptyMessage={<div className="empty-state">No data</div>}>
              <Column field="class" header="Class" />
              <Column field="section" header="Section" />
              <Column field="count" header="Students" />
            </DataTable>
          </div>
        </div>
      </div>
    </>
  );
}
