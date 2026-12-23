import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputNumber } from 'primereact/inputnumber';
import { Calendar } from 'primereact/calendar';
import { InputTextarea } from 'primereact/inputtextarea';
import { Dialog } from 'primereact/dialog';
import { Avatar } from 'primereact/avatar';
import { Tag } from 'primereact/tag';
import { confirmDialog } from 'primereact/confirmdialog';
import useCrud from '../hooks/useCrud';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import ImageUpload from '../components/ImageUpload';
import { fmtDate, fmtMoney, toDate } from '../utils/format';

const EMPTY = {
  teacherId: '', name: '', subject: '', qualification: '', experience: 0,
  mobile: '', email: '', address: '', joiningDate: new Date(), salary: 0, photo: '',
};

export default function Teachers() {
  const { isAdmin, school } = useAuth();
  const cur = school?.preferences?.currency || '₹';
  const crud = useCrud('teachers');
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e?.value ?? e }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const openAdd = () => { setForm({ ...EMPTY, joiningDate: new Date() }); setEditId(null); setErrors({}); setShowForm(true); };
  const openEdit = (t) => {
    setForm({ ...EMPTY, ...t, joiningDate: toDate(t.joiningDate) });
    setEditId(t._id); setErrors({}); setShowForm(true);
  };

  const validate = () => {
    const er = {};
    if (!form.name.trim()) er.name = 'Name is required';
    if (!form.subject.trim()) er.subject = 'Subject is required';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) er.email = 'Invalid email';
    if (form.mobile && !/^[0-9+\-\s]{7,15}$/.test(form.mobile)) er.mobile = 'Invalid mobile number';
    setErrors(er);
    return !Object.keys(er).length;
  };

  const submit = async () => {
    if (!validate()) return;
    const { _id, __v, schoolId, createdAt, updatedAt, ...payload } = form;
    if (!payload.teacherId) delete payload.teacherId;
    const saved = await crud.save(editId, payload);
    if (saved) setShowForm(false);
  };

  const askDelete = (t) =>
    confirmDialog({
      message: `Delete ${t.name}? This cannot be undone.`,
      header: 'Confirm deletion',
      icon: 'pi pi-exclamation-triangle',
      acceptClassName: 'p-button-danger',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      accept: () => crud.remove(t._id),
    });

  const nameBody = (t) => (
    <div className="person-cell">
      <Avatar image={t.photo || undefined} label={t.photo ? undefined : t.name[0]} shape="circle" />
      <div>
        <div className="name">{t.name}</div>
        <div className="sub">{t.email || t.mobile || '-'}</div>
      </div>
    </div>
  );

  const actions = (t) => (
    <div className="flex gap-1">
      <Button icon="pi pi-eye" rounded text severity="info" tooltip="View" tooltipOptions={{ position: 'top' }} onClick={() => setViewing(t)} />
      <Button icon="pi pi-pencil" rounded text tooltip="Edit" tooltipOptions={{ position: 'top' }} onClick={() => openEdit(t)} />
      {isAdmin && <Button icon="pi pi-trash" rounded text severity="danger" tooltip="Delete" tooltipOptions={{ position: 'top' }} onClick={() => askDelete(t)} />}
    </div>
  );

  const Err = ({ k }) => (errors[k] ? <small className="err">{errors[k]}</small> : null);

  return (
    <>
      <PageHeader title="Teachers" subtitle={`${crud.total} teacher${crud.total === 1 ? '' : 's'} on staff`}>
        <Button label="Export CSV" icon="pi pi-download" severity="secondary" outlined onClick={crud.exportCsv} />
        <Button label="Add Teacher" icon="pi pi-plus" onClick={openAdd} />
      </PageHeader>

      <div className="panel">
        <div className="toolbar">
          <span className="p-input-icon-left search-box">
            <i className="pi pi-search" />
            <InputText className="w-full" placeholder="Search name, ID, subject..." value={crud.search} onChange={(e) => crud.onSearch(e.target.value)} />
          </span>
        </div>

        <DataTable
          value={crud.rows} lazy paginator first={(crud.page - 1) * crud.pageSize} rows={crud.pageSize}
          totalRecords={crud.total} onPage={crud.onPage} loading={crud.loading}
          rowsPerPageOptions={[10, 25, 50]} onSort={crud.onSort} sortField={crud.sort.sortField} sortOrder={crud.sort.sortOrder}
          dataKey="_id" responsiveLayout="scroll" stripedRows
          emptyMessage={<div className="empty-state"><i className="pi pi-id-card" />No teachers found</div>}
        >
          <Column field="teacherId" header="ID" sortable style={{ minWidth: '7rem' }} />
          <Column field="name" header="Teacher" body={nameBody} sortable style={{ minWidth: '14rem' }} />
          <Column field="subject" header="Subject" sortable body={(t) => <Tag value={t.subject} severity="success" />} />
          <Column field="qualification" header="Qualification" style={{ minWidth: '9rem' }} />
          <Column field="experience" header="Experience" sortable body={(t) => `${t.experience || 0} yrs`} />
          <Column field="mobile" header="Mobile" style={{ minWidth: '8rem' }} />
          <Column field="salary" header="Salary" sortable body={(t) => fmtMoney(t.salary, cur)} />
          <Column header="Actions" body={actions} style={{ minWidth: '9rem' }} />
        </DataTable>
      </div>

      <Dialog
        header={editId ? 'Edit Teacher' : 'Add Teacher'} visible={showForm} onHide={() => setShowForm(false)}
        style={{ width: '46rem', maxWidth: '96vw' }} modal draggable={false}
        footer={
          <div className="flex justify-content-end gap-2">
            <Button label="Cancel" severity="secondary" text onClick={() => setShowForm(false)} />
            <Button label={editId ? 'Save changes' : 'Add teacher'} icon="pi pi-check" loading={crud.saving} onClick={submit} />
          </div>
        }
      >
        <div className="mb-4"><ImageUpload value={form.photo} onChange={set('photo')} label="Upload image" /></div>
        <div className="form-grid">
          <div className="field"><label>Teacher ID</label><InputText value={form.teacherId} onChange={set('teacherId')} placeholder="Auto-generated if empty" /></div>
          <div className="field"><label>Name *</label><InputText value={form.name} onChange={set('name')} invalid={!!errors.name} /><Err k="name" /></div>
          <div className="field"><label>Subject *</label><InputText value={form.subject} onChange={set('subject')} invalid={!!errors.subject} /><Err k="subject" /></div>
          <div className="field"><label>Qualification</label><InputText value={form.qualification} onChange={set('qualification')} placeholder="e.g. M.Sc, B.Ed" /></div>
          <div className="field"><label>Experience (years)</label><InputNumber value={form.experience} onValueChange={(e) => set('experience')(e.value ?? 0)} min={0} max={60} showButtons /></div>
          <div className="field"><label>Salary ({cur})</label><InputNumber value={form.salary} onValueChange={(e) => set('salary')(e.value ?? 0)} min={0} locale="en-IN" /></div>
          <div className="field"><label>Mobile Number</label><InputText value={form.mobile} onChange={set('mobile')} invalid={!!errors.mobile} /><Err k="mobile" /></div>
          <div className="field"><label>Email</label><InputText type="email" value={form.email} onChange={set('email')} invalid={!!errors.email} /><Err k="email" /></div>
          <div className="field"><label>Joining Date</label><Calendar value={form.joiningDate} onChange={set('joiningDate')} showIcon dateFormat="dd/mm/yy" /></div>
          <div className="field full"><label>Address</label><InputTextarea rows={3} value={form.address} onChange={set('address')} className="w-full" /></div>
        </div>
      </Dialog>

      <Dialog header="Teacher Details" visible={!!viewing} onHide={() => setViewing(null)} style={{ width: '40rem', maxWidth: '96vw' }} modal draggable={false}>
        {viewing && (
          <>
            <div className="flex align-items-center gap-3 mb-4">
              <Avatar image={viewing.photo || undefined} label={viewing.photo ? undefined : viewing.name[0]} size="xlarge" shape="circle" />
              <div>
                <h3 className="m-0">{viewing.name}</h3>
                <div className="text-color-secondary">{viewing.teacherId} · {viewing.subject}</div>
              </div>
            </div>
            <div className="detail-grid">
              {[
                ['Qualification', viewing.qualification], ['Experience', `${viewing.experience || 0} years`],
                ['Mobile', viewing.mobile], ['Email', viewing.email],
                ['Joining date', fmtDate(viewing.joiningDate)], ['Salary', fmtMoney(viewing.salary, cur)],
              ].map(([k, v]) => (
                <div key={k}><div className="k">{k}</div><div className="v">{v || '-'}</div></div>
              ))}
              <div className="full"><div className="k">Address</div><div className="v">{viewing.address || '-'}</div></div>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
