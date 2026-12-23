import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputNumber } from 'primereact/inputnumber';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import { Dialog } from 'primereact/dialog';
import { Tag } from 'primereact/tag';
import { confirmDialog } from 'primereact/confirmdialog';
import useCrud from '../hooks/useCrud';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import { CLASSES, fmtDate, fmtMoney, toDate } from '../utils/format';
import { downloadReceipt } from '../utils/receipt';

const EMPTY = { studentName: '', class: null, feeAmount: 0, paidAmount: 0, paymentDate: new Date() };
const STATUS = ['Paid', 'Partial', 'Pending'];
const SEVERITY = { Paid: 'success', Partial: 'warning', Pending: 'danger' };

export default function Fees() {
  const { isAdmin, school } = useAuth();
  const cur = school?.preferences?.currency || '₹';
  const crud = useCrud('fees', { initialFilters: { class: '', paymentStatus: '' } });
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e?.value ?? e }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  // Live preview of what the server will compute
  const paid = Math.min(form.paidAmount || 0, form.feeAmount || 0);
  const remaining = Math.max((form.feeAmount || 0) - paid, 0);
  const previewStatus = paid <= 0 ? 'Pending' : remaining === 0 ? 'Paid' : 'Partial';

  const openAdd = () => { setForm({ ...EMPTY, paymentDate: new Date() }); setEditId(null); setErrors({}); setShowForm(true); };
  const openEdit = (f) => {
    setForm({ studentName: f.studentName, class: f.class, feeAmount: f.feeAmount, paidAmount: f.paidAmount, paymentDate: toDate(f.paymentDate) });
    setEditId(f._id); setErrors({}); setShowForm(true);
  };

  const validate = () => {
    const er = {};
    if (!form.studentName.trim()) er.studentName = 'Student name is required';
    if (!form.class) er.class = 'Class is required';
    if (!(form.feeAmount > 0)) er.feeAmount = 'Enter a fee amount greater than 0';
    if ((form.paidAmount || 0) > form.feeAmount) er.paidAmount = 'Paid amount cannot exceed the fee';
    setErrors(er);
    return !Object.keys(er).length;
  };

  const submit = async () => {
    if (!validate()) return;
    const saved = await crud.save(editId, form);
    if (saved) setShowForm(false);
  };

  const askDelete = (f) =>
    confirmDialog({
      message: `Delete the fee record for ${f.studentName} (${f.receiptNo})?`,
      header: 'Confirm deletion',
      icon: 'pi pi-exclamation-triangle',
      acceptClassName: 'p-button-danger',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      accept: () => crud.remove(f._id),
    });

  const actions = (f) => (
    <div className="flex gap-1">
      <Button icon="pi pi-file-pdf" rounded text severity="success" tooltip="Download receipt" tooltipOptions={{ position: 'top' }} onClick={() => downloadReceipt(f, school)} />
      <Button icon="pi pi-pencil" rounded text tooltip="Edit" tooltipOptions={{ position: 'top' }} onClick={() => openEdit(f)} />
      {isAdmin && <Button icon="pi pi-trash" rounded text severity="danger" tooltip="Delete" tooltipOptions={{ position: 'top' }} onClick={() => askDelete(f)} />}
    </div>
  );

  const Err = ({ k }) => (errors[k] ? <small className="err">{errors[k]}</small> : null);

  return (
    <>
      <PageHeader title="Fees" subtitle={`${crud.total} fee record${crud.total === 1 ? '' : 's'}`}>
        <Button label="Export CSV" icon="pi pi-download" severity="secondary" outlined onClick={crud.exportCsv} />
        <Button label="Add Fee Record" icon="pi pi-plus" onClick={openAdd} />
      </PageHeader>

      <div className="panel">
        <div className="toolbar">
          <span className="p-input-icon-left search-box">
            <i className="pi pi-search" />
            <InputText className="w-full" placeholder="Search student, receipt no..." value={crud.search} onChange={(e) => crud.onSearch(e.target.value)} />
          </span>
          <div className="filters">
            <Dropdown value={crud.filters.class || null} options={CLASSES} placeholder="All classes" showClear onChange={(e) => crud.onFilter('class', e.value || '')} />
            <Dropdown value={crud.filters.paymentStatus || null} options={STATUS} placeholder="All statuses" showClear onChange={(e) => crud.onFilter('paymentStatus', e.value || '')} />
          </div>
        </div>

        <DataTable
          value={crud.rows} lazy paginator first={(crud.page - 1) * crud.pageSize} rows={crud.pageSize}
          totalRecords={crud.total} onPage={crud.onPage} loading={crud.loading}
          rowsPerPageOptions={[10, 25, 50]} onSort={crud.onSort} sortField={crud.sort.sortField} sortOrder={crud.sort.sortOrder}
          dataKey="_id" responsiveLayout="scroll" stripedRows
          emptyMessage={<div className="empty-state"><i className="pi pi-wallet" />No fee records found</div>}
        >
          <Column field="receiptNo" header="Receipt" sortable style={{ minWidth: '8rem' }} />
          <Column field="studentName" header="Student" sortable style={{ minWidth: '11rem' }} />
          <Column field="class" header="Class" sortable />
          <Column field="feeAmount" header="Fee" sortable body={(f) => fmtMoney(f.feeAmount, cur)} />
          <Column field="paidAmount" header="Paid" sortable body={(f) => fmtMoney(f.paidAmount, cur)} />
          <Column field="remainingAmount" header="Remaining" sortable body={(f) => <span className={f.remainingAmount > 0 ? 'text-orange-500 font-semibold' : ''}>{fmtMoney(f.remainingAmount, cur)}</span>} />
          <Column field="paymentDate" header="Date" sortable body={(f) => fmtDate(f.paymentDate)} style={{ minWidth: '8rem' }} />
          <Column field="paymentStatus" header="Status" body={(f) => <Tag value={f.paymentStatus} severity={SEVERITY[f.paymentStatus]} />} />
          <Column header="Actions" body={actions} style={{ minWidth: '9rem' }} />
        </DataTable>
      </div>

      <Dialog
        header={editId ? 'Update Fee Record' : 'Add Fee Record'} visible={showForm} onHide={() => setShowForm(false)}
        style={{ width: '40rem', maxWidth: '96vw' }} modal draggable={false}
        footer={
          <div className="flex justify-content-end gap-2">
            <Button label="Cancel" severity="secondary" text onClick={() => setShowForm(false)} />
            <Button label={editId ? 'Save changes' : 'Add record'} icon="pi pi-check" loading={crud.saving} onClick={submit} />
          </div>
        }
      >
        <div className="form-grid">
          <div className="field"><label>Student Name *</label><InputText value={form.studentName} onChange={set('studentName')} invalid={!!errors.studentName} /><Err k="studentName" /></div>
          <div className="field"><label>Class *</label><Dropdown value={form.class} options={CLASSES} onChange={set('class')} placeholder="Select class" editable invalid={!!errors.class} /><Err k="class" /></div>
          <div className="field"><label>Fee Amount ({cur}) *</label><InputNumber value={form.feeAmount} onValueChange={(e) => set('feeAmount')(e.value ?? 0)} min={0} locale="en-IN" invalid={!!errors.feeAmount} /><Err k="feeAmount" /></div>
          <div className="field"><label>Paid Amount ({cur})</label><InputNumber value={form.paidAmount} onValueChange={(e) => set('paidAmount')(e.value ?? 0)} min={0} locale="en-IN" invalid={!!errors.paidAmount} /><Err k="paidAmount" /></div>
          <div className="field"><label>Payment Date</label><Calendar value={form.paymentDate} onChange={set('paymentDate')} showIcon dateFormat="dd/mm/yy" /></div>
          <div className="field">
            <label>Remaining / Status</label>
            <div className="flex align-items-center gap-2 p-2">
              <b>{fmtMoney(remaining, cur)}</b>
              <Tag value={previewStatus} severity={SEVERITY[previewStatus]} />
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
}
