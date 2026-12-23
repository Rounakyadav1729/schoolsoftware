import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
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
import { CLASSES, SECTIONS, fmtDate, toDate } from '../utils/format';

const EMPTY = {
  studentId: '', name: '', fatherName: '', motherName: '', class: null, section: null,
  mobile: '', email: '', address: '', dob: null, admissionDate: new Date(), photo: '',
};

export default function Students() {
  const { isAdmin } = useAuth();
  const crud = useCrud('students', { initialFilters: { class: '', section: '' } });
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e?.value ?? e }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const openAdd = () => { setForm({ ...EMPTY, admissionDate: new Date() }); setEditId(null); setErrors({}); setShowForm(true); };
  const openEdit = (s) => {
    setForm({ ...EMPTY, ...s, class: s.class || null, section: s.section || null, dob: toDate(s.dob), admissionDate: toDate(s.admissionDate) });
    setEditId(s._id); setErrors({}); setShowForm(true);
  };

  const validate = () => {
    const er = {};
    if (!form.name.trim()) er.name = 'Name is required';
    if (!form.class) er.class = 'Class is required';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) er.email = 'Invalid email';
    if (form.mobile && !/^[0-9+\-\s]{7,15}$/.test(form.mobile)) er.mobile = 'Invalid mobile number';
    setErrors(er);
    return !Object.keys(er).length;
  };

  const submit = async () => {
    if (!validate()) return;
    const { _id, __v, schoolId, createdAt, updatedAt, ...payload } = form;
    if (!payload.studentId) delete payload.studentId; // let the server auto-generate
    const saved = await crud.save(editId, payload);
    if (saved) setShowForm(false);
  };

  const askDelete = (s) =>
    confirmDialog({
      message: `Delete ${s.name}? This cannot be undone.`,
      header: 'Confirm deletion',
      icon: 'pi pi-exclamation-triangle',
      acceptClassName: 'p-button-danger',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      accept: () => crud.remove(s._id),
    });

  const nameBody = (s) => (
    <div className="person-cell">
      <Avatar image={s.photo || undefined} label={s.photo ? undefined : s.name[0]} shape="circle" />
      <div>
        <div className="name">{s.name}</div>
        <div className="sub">{s.email || s.mobile || '-'}</div>
      </div>
    </div>
  );

  const actions = (s) => (
    <div className="flex gap-1">
      <Button icon="pi pi-eye" rounded text severity="info" tooltip="View" tooltipOptions={{ position: 'top' }} onClick={() => setViewing(s)} />
      <Button icon="pi pi-pencil" rounded text tooltip="Edit" tooltipOptions={{ position: 'top' }} onClick={() => openEdit(s)} />
      {isAdmin && <Button icon="pi pi-trash" rounded text severity="danger" tooltip="Delete" tooltipOptions={{ position: 'top' }} onClick={() => askDelete(s)} />}
    </div>
  );

  const Err = ({ k }) => (errors[k] ? <small className="err">{errors[k]}</small> : null);

  return (
    <>
      <PageHeader title="Students" subtitle={`${crud.total} student${crud.total === 1 ? '' : 's'} enrolled`}>
        <Button label="Export CSV" icon="pi pi-download" severity="secondary" outlined onClick={crud.exportCsv} />
        <Button label="Add Student" icon="pi pi-plus" onClick={openAdd} />
      </PageHeader>

      <div className="panel">
        <div className="toolbar">
          <span className="p-input-icon-left search-box">
            <i className="pi pi-search" />
            <InputText className="w-full" placeholder="Search name, ID, parent, mobile..." value={crud.search} onChange={(e) => crud.onSearch(e.target.value)} />
          </span>
          <div className="filters">
            <Dropdown value={crud.filters.class || null} options={CLASSES} placeholder="All classes" showClear onChange={(e) => crud.onFilter('class', e.value || '')} />
            <Dropdown value={crud.filters.section || null} options={SECTIONS} placeholder="All sections" showClear onChange={(e) => crud.onFilter('section', e.value || '')} />
          </div>
        </div>

        <DataTable
          value={crud.rows} lazy paginator first={(crud.page - 1) * crud.pageSize} rows={crud.pageSize}
          totalRecords={crud.total} onPage={crud.onPage} loading={crud.loading}
          rowsPerPageOptions={[10, 25, 50]} onSort={crud.onSort} sortField={crud.sort.sortField} sortOrder={crud.sort.sortOrder}
          dataKey="_id" responsiveLayout="scroll" stripedRows
          emptyMessage={<div className="empty-state"><i className="pi pi-users" />No students found</div>}
        >
          <Column field="studentId" header="ID" sortable style={{ minWidth: '7rem' }} />
          <Column field="name" header="Student" body={nameBody} sortable style={{ minWidth: '14rem' }} />
          <Column field="fatherName" header="Father" style={{ minWidth: '9rem' }} />
          <Column field="class" header="Class" sortable body={(s) => <Tag value={`${s.class}${s.section ? ' - ' + s.section : ''}`} severity="info" />} />
          <Column field="mobile" header="Mobile" style={{ minWidth: '8rem' }} />
          <Column field="admissionDate" header="Admitted" sortable body={(s) => fmtDate(s.admissionDate)} style={{ minWidth: '8rem' }} />
          <Column header="Actions" body={actions} style={{ minWidth: '9rem' }} />
        </DataTable>
      </div>

      {/* Add / Edit */}
      <Dialog
        header={editId ? 'Edit Student' : 'Add Student'} visible={showForm} onHide={() => setShowForm(false)}
        style={{ width: '46rem', maxWidth: '96vw' }} modal draggable={false}
        footer={
          <div className="flex justify-content-end gap-2">
            <Button label="Cancel" severity="secondary" text onClick={() => setShowForm(false)} />
            <Button label={editId ? 'Save changes' : 'Add student'} icon="pi pi-check" loading={crud.saving} onClick={submit} />
          </div>
        }
      >
        <div className="mb-4"><ImageUpload value={form.photo} onChange={set('photo')} label="Upload photo" /></div>
        <div className="form-grid">
          <div className="field">
            <label>Student ID</label>
            <InputText value={form.studentId} onChange={set('studentId')} placeholder="Auto-generated if empty" />
          </div>
          <div className="field">
            <label>Student Name *</label>
            <InputText value={form.name} onChange={set('name')} invalid={!!errors.name} />
            <Err k="name" />
          </div>
          <div className="field"><label>Father Name</label><InputText value={form.fatherName} onChange={set('fatherName')} /></div>
          <div className="field"><label>Mother Name</label><InputText value={form.motherName} onChange={set('motherName')} /></div>
          <div className="field">
            <label>Class *</label>
            <Dropdown value={form.class} options={CLASSES} onChange={set('class')} placeholder="Select class" editable invalid={!!errors.class} />
            <Err k="class" />
          </div>
          <div className="field"><label>Section</label><Dropdown value={form.section} options={SECTIONS} onChange={set('section')} placeholder="Select section" editable /></div>
          <div className="field">
            <label>Mobile Number</label>
            <InputText value={form.mobile} onChange={set('mobile')} invalid={!!errors.mobile} />
            <Err k="mobile" />
          </div>
          <div className="field">
            <label>Email</label>
            <InputText type="email" value={form.email} onChange={set('email')} invalid={!!errors.email} />
            <Err k="email" />
          </div>
          <div className="field"><label>Date of Birth</label><Calendar value={form.dob} onChange={set('dob')} maxDate={new Date()} showIcon dateFormat="dd/mm/yy" yearNavigator monthNavigator yearRange="1990:2030" /></div>
          <div className="field"><label>Admission Date</label><Calendar value={form.admissionDate} onChange={set('admissionDate')} showIcon dateFormat="dd/mm/yy" /></div>
          <div className="field full"><label>Address</label><InputTextarea rows={3} value={form.address} onChange={set('address')} className="w-full" /></div>
        </div>
      </Dialog>

      {/* View */}
      <Dialog header="Student Details" visible={!!viewing} onHide={() => setViewing(null)} style={{ width: '40rem', maxWidth: '96vw' }} modal draggable={false}>
        {viewing && (
          <>
            <div className="flex align-items-center gap-3 mb-4">
              <Avatar image={viewing.photo || undefined} label={viewing.photo ? undefined : viewing.name[0]} size="xlarge" shape="circle" />
              <div>
                <h3 className="m-0">{viewing.name}</h3>
                <div className="text-color-secondary">{viewing.studentId} · {viewing.class}{viewing.section ? ` - ${viewing.section}` : ''}</div>
              </div>
            </div>
            <div className="detail-grid">
              {[
                ['Father', viewing.fatherName], ['Mother', viewing.motherName],
                ['Mobile', viewing.mobile], ['Email', viewing.email],
                ['Date of birth', fmtDate(viewing.dob)], ['Admission date', fmtDate(viewing.admissionDate)],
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
