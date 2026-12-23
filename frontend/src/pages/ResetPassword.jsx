import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Password } from 'primereact/password';
import { Button } from 'primereact/button';
import api, { errMsg } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 6) return toast.error('Password must be at least 6 characters');
    if (password !== confirm) return toast.error('Passwords do not match');
    setBusy(true);
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password });
      toast.success(data.message);
      navigate('/');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="landing" style={{ gridTemplateColumns: '1fr' }}>
      <div className="auth-card pop-in">
        <h2 className="mt-0 mb-1">Set a new password</h2>
        <p className="mt-0 mb-4 text-color-secondary">Choose a strong password for your account.</p>
        <form onSubmit={submit} className="flex flex-column gap-3">
          <div className="field">
            <label htmlFor="np">New password</label>
            <Password inputId="np" value={password} onChange={(e) => setPassword(e.target.value)} toggleMask />
          </div>
          <div className="field">
            <label htmlFor="cp">Confirm password</label>
            <Password inputId="cp" value={confirm} onChange={(e) => setConfirm(e.target.value)} toggleMask feedback={false} />
          </div>
          <Button type="submit" label="Reset password" icon="pi pi-lock" loading={busy} />
          <Link to="/" className="text-center link-btn">Back to login</Link>
        </form>
      </div>
    </div>
  );
}
