import { useEffect, useState } from 'react';
import { TabView, TabPanel } from 'primereact/tabview';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Password } from 'primereact/password';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { Dialog } from 'primereact/dialog';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { InputSwitch } from 'primereact/inputswitch';
import { Tag } from 'primereact/tag';
import { Message } from 'primereact/message';
import { confirmDialog } from 'primereact/confirmdialog';
import api, { errMsg } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import PageHeader from '../components/PageHeader';
import ImageUpload from '../components/ImageUpload';
import { fmtDate } from '../utils/format';

/* ---------------- School profile ---------------- */
function ProfileTab() {
  const { school, setSchool, isAdmin } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ schoolName: '', mobile: '', address: '', principalName: '', logo: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (school) setForm({
      schoolName: school.schoolName || '', mobile: school.mobile || '', address: school.address || '',
      principalName: school.principalName || '', logo: school.logo || '',
    });
  }, [school]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));

  const save = async () => {
    if (!form.schoolName.trim()) return toast.error('School name is required');
    setSaving(true);
    try {
      const { data } = await api.put('/school', form);
      setSchool(data);
      toast.success('School profile updated');
    } catch (err) { toast.error(errMsg(err)); } finally { setSaving(false); }
  };

  return (
    <div className="flex flex-column gap-4">
      {!isAdmin && <Message severity="info" text="Only admins can edit the school profile." className="w-full justify-content-start" />}
      <ImageUpload value={form.logo} onChange={set('logo')} label="Upload school logo" shape="square" fallback="pi pi-building" />
      <div className="form-grid">
        <div className="field"><label>School Name</label><InputText value={form.schoolName} onChange={set('schoolName')} disabled={!isAdmin} /></div>
        <div className="field"><label>Email</label><InputText value={school?.ownerEmail || ''} disabled /></div>
        <div className="field"><label>Mobile</label><InputText value={form.mobile} onChange={set('mobile')} disabled={!isAdmin} /></div>
        <div className="field"><label>Principal Name</label><InputText value={form.principalName} onChange={set('principalName')} disabled={!isAdmin} /></div>
        <div className="field full"><label>Address</label><InputTextarea rows={3} value={form.address} onChange={set('address')} disabled={!isAdmin} className="w-full" /></div>
      </div>
      <div className="flex align-items-center gap-3 flex-wrap">
        <Tag value={`Subscription: ${school?.subscriptionStatus || '-'}`} severity="success" />
        <span className="text-sm text-color-secondary">Created {fmtDate(school?.createdAt)}</span>
      </div>
      {isAdmin && <div><Button label="Update profile" icon="pi pi-check" loading={saving} onClick={save} /></div>}
    </div>
  );
}

/* ---------------- Change password ---------------- */
function PasswordTab() {
  const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (f.newPassword.length < 6) return toast.error('New password must be at least 6 characters');
    if (f.newPassword !== f.confirm) return toast.error('Passwords do not match');
    setSaving(true);
    try {
      await api.put('/auth/change-password', { currentPassword: f.currentPassword, newPassword: f.newPassword });
      toast.success('Password updated');
      setF({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) { toast.error(errMsg(err)); } finally { setSaving(false); }
  };

  return (
    <form onSubmit={save} className="flex flex-column gap-3" style={{ maxWidth: 420 }}>
      <div className="field"><label>Current password</label><Password value={f.currentPassword} onChange={set('currentPassword')} feedback={false} toggleMask autoComplete="current-password" /></div>
      <div className="field"><label>New password</label><Password value={f.newPassword} onChange={set('newPassword')} toggleMask autoComplete="new-password" /></div>
      <div className="field"><label>Confirm new password</label><Password value={f.confirm} onChange={set('confirm')} feedback={false} toggleMask autoComplete="new-password" /></div>
      <div><Button type="submit" label="Change password" icon="pi pi-lock" loading={saving} /></div>
    </form>
  );
}

/* ---------------- Manage users (admin) ---------------- */
const EMPTY_USER = { name: '', email: '', password: '', role: 'staff' };

function UsersTab() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(EMPTY_USER);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try { setUsers((await api.get('/users')).data); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(EMPTY_USER); setEditId(null); setShow(true); };
  const openEdit = (u) => { setForm({ name: u.name, email: u.email, password: '', role: u.role }); setEditId(u._id); setShow(true); };

  const save = async () => {
    if (!form.name.trim()) return toast.error('Name is required');
    if (!editId && (!form.email || form.password.length < 6)) return toast.error('Email and a 6+ character password are required');
    setSaving(true);
    try {
      if (editId) {
        const body = { name: form.name, role: form.role };
        if (form.password) body.password = form.password;
        await api.put(`/users/${editId}`, body);
      } else {
        await api.post('/users', form);
      }
      toast.success(editId ? 'User updated' : 'User added');
      setShow(false);
      load();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const toggleActive = async (u) => {
    try { await api.put(`/users/${u._id}`, { isActive: !u.isActive }); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const askDelete = (u) =>
    confirmDialog({
      message: `Remove ${u.name}? They will lose access immediately.`,
      header: 'Confirm removal', icon: 'pi pi-exclamation-triangle', acceptClassName: 'p-button-danger',
      acceptLabel: 'Remove', rejectLabel: 'Cancel',
      accept: async () => {
        try { await api.delete(`/users/${u._id}`); toast.success('User removed'); load(); } catch (e) { toast.error(errMsg(e)); }
      },
    });

  return (
    <>
      <div className="flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <span className="text-color-secondary">Admins can manage everything. Staff can add and edit records but cannot delete.</span>
        <Button label="Add user" icon="pi pi-user-plus" onClick={openAdd} />
      </div>
      <DataTable value={users} loading={loading} dataKey="_id" responsiveLayout="scroll" stripedRows>
        <Column field="name" header="Name" />
        <Column field="email" header="Email" />
        <Column header="Role" body={(u) => <Tag value={u.role} severity={u.role === 'admin' ? 'info' : 'secondary'} />} />
        <Column header="Active" body={(u) => <InputSwitch checked={u.isActive} disabled={u._id === me.id} onChange={() => toggleActive(u)} />} />
        <Column header="Actions" body={(u) => (
          <div className="flex gap-1">
            <Button icon="pi pi-pencil" rounded text onClick={() => openEdit(u)} />
            <Button icon="pi pi-trash" rounded text severity="danger" disabled={u._id === me.id} onClick={() => askDelete(u)} />
          </div>
        )} />
      </DataTable>

      <Dialog header={editId ? 'Edit user' : 'Add user'} visible={show} onHide={() => setShow(false)} style={{ width: '30rem', maxWidth: '96vw' }} modal draggable={false}
        footer={<div className="flex justify-content-end gap-2"><Button label="Cancel" text severity="secondary" onClick={() => setShow(false)} /><Button label="Save" icon="pi pi-check" loading={saving} onClick={save} /></div>}>
        <div className="flex flex-column gap-3">
          <div className="field"><label>Name</label><InputText value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="field"><label>Email</label><InputText type="email" value={form.email} disabled={!!editId} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="field"><label>{editId ? 'New password (leave blank to keep)' : 'Password'}</label><Password value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} toggleMask feedback={false} /></div>
          <div className="field"><label>Role</label><Dropdown value={form.role} options={[{ label: 'Admin', value: 'admin' }, { label: 'Staff', value: 'staff' }]} disabled={editId === me.id} onChange={(e) => setForm({ ...form, role: e.value })} /></div>
        </div>
      </Dialog>
    </>
  );
}

/* ---------------- Preferences ---------------- */
function PreferencesTab() {
  const { school, setSchool, isAdmin } = useAuth();
  const { isDark, setTheme } = useTheme();
  const toast = useToast();
  const [currency, setCurrency] = useState('₹');
  const [year, setYear] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCurrency(school?.preferences?.currency || '₹');
    setYear(school?.preferences?.academicYear || '');
  }, [school]);

  const changeTheme = async (dark) => {
    const theme = dark ? 'dark' : 'light';
    setTheme(theme);
    if (isAdmin) {
      try {
        const { data } = await api.put('/school', { preferences: { theme } });
        setSchool(data);
      } catch { /* theme still applies locally */ }
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/school', { preferences: { currency, academicYear: year } });
      setSchool(data);
      toast.success('Preferences saved');
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <div className="flex flex-column gap-4" style={{ maxWidth: 460 }}>
      <div className="flex align-items-center justify-content-between">
        <div>
          <div className="font-semibold">Dark mode</div>
          <div className="text-sm text-color-secondary">Switch between light and dark theme</div>
        </div>
        <InputSwitch checked={isDark} onChange={(e) => changeTheme(e.value)} />
      </div>
      <div className="field"><label>Currency symbol</label><Dropdown value={currency} editable options={['₹', '$', '€', '£', 'Rs.']} onChange={(e) => setCurrency(e.value)} disabled={!isAdmin} /></div>
      <div className="field"><label>Academic year</label><InputText value={year} placeholder="2026-27" onChange={(e) => setYear(e.target.value)} disabled={!isAdmin} /></div>
      {isAdmin && <div><Button label="Save preferences" icon="pi pi-check" loading={saving} onClick={save} /></div>}
    </div>
  );
}

export default function Settings() {
  const { isAdmin } = useAuth();
  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your school profile, security and preferences" />
      <div className="panel">
        <TabView>
          <TabPanel header="School Profile" leftIcon="pi pi-building mr-2"><ProfileTab /></TabPanel>
          <TabPanel header="Password" leftIcon="pi pi-lock mr-2"><PasswordTab /></TabPanel>
          {isAdmin && <TabPanel header="Users" leftIcon="pi pi-users mr-2"><UsersTab /></TabPanel>}
          <TabPanel header="Preferences" leftIcon="pi pi-sliders-h mr-2"><PreferencesTab /></TabPanel>
        </TabView>
      </div>
    </>
  );
}
