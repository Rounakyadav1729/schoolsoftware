import { useState } from 'react';
import { InputText } from 'primereact/inputtext';
import { Password } from 'primereact/password';
import { Button } from 'primereact/button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errMsg } from '../api/client';

const FEATURES = [
  { icon: 'pi pi-users', title: 'Students', text: 'Admissions, profiles and class records.', bg: 'linear-gradient(135deg,#6366f1,#4f46e5)' },
  { icon: 'pi pi-id-card', title: 'Teachers', text: 'Staff details, subjects and payroll.', bg: 'linear-gradient(135deg,#a78bfa,#7c3aed)' },
  { icon: 'pi pi-wallet', title: 'Fee Management', text: 'Collect fees and print receipts.', bg: 'linear-gradient(135deg,#34d399,#059669)' },
  { icon: 'pi pi-calendar-plus', title: 'Attendance', text: 'Daily attendance, always organised.', bg: 'linear-gradient(135deg,#fbbf24,#ea580c)' },
  { icon: 'pi pi-chart-bar', title: 'Exams & Reports', text: 'Insights across classes and fees.', bg: 'linear-gradient(135deg,#f472b6,#db2777)' },
  { icon: 'pi pi-building', title: 'Administration', text: 'Roles, users and school settings.', bg: 'linear-gradient(135deg,#38bdf8,#0284c7)' },
];

function HeroIllustration() {
  return (
    <svg viewBox="0 0 560 330" role="img" aria-label="Illustration of a classroom with a teacher, students, books and charts">
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6366f1" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient>
        <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f472b6" /><stop offset="1" stopColor="#fb923c" /></linearGradient>
      </defs>
      <rect x="10" y="20" width="540" height="290" rx="28" fill="url(#g1)" opacity="0.12" />
      {/* board */}
      <rect x="60" y="45" width="260" height="130" rx="12" fill="#1e1b4b" />
      <rect x="72" y="57" width="236" height="106" rx="8" fill="#312e81" />
      <path d="M90 140 L130 110 L165 128 L215 85 L285 100" fill="none" stroke="#a5b4fc" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="130" cy="110" r="5" fill="#fff" /><circle cx="215" cy="85" r="5" fill="#fff" />
      <rect x="90" y="70" width="70" height="8" rx="4" fill="#c7d2fe" opacity="0.8" />
      <rect x="90" y="84" width="46" height="6" rx="3" fill="#c7d2fe" opacity="0.5" />
      {/* teacher */}
      <circle cx="370" cy="95" r="22" fill="#fcd9b6" />
      <path d="M350 90c2-18 38-22 42 0-10-8-30-8-42 0z" fill="#3b2f2f" />
      <rect x="346" y="118" width="48" height="62" rx="18" fill="url(#g2)" />
      <rect x="388" y="130" width="44" height="8" rx="4" fill="#fcd9b6" transform="rotate(-25 388 130)" />
      {/* desks + students */}
      <rect x="60" y="235" width="120" height="12" rx="6" fill="#4338ca" />
      <rect x="215" y="235" width="120" height="12" rx="6" fill="#4338ca" />
      <rect x="370" y="235" width="120" height="12" rx="6" fill="#4338ca" />
      {[120, 275, 430].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="195" r="18" fill={['#fcd9b6', '#e8b48a', '#f7c9a0'][i]} />
          <path d={`M${x - 18} 190c2-16 34-16 36 0-9-6-27-6-36 0z`} fill={['#1f2937', '#78350f', '#111827'][i]} />
          <rect x={x - 22} y="212" width="44" height="26" rx="12" fill={['#34d399', '#38bdf8', '#fbbf24'][i]} />
        </g>
      ))}
      {/* books + pencil */}
      <rect x="82" y="222" width="34" height="13" rx="3" fill="#f472b6" />
      <rect x="86" y="210" width="30" height="12" rx="3" fill="#38bdf8" />
      <rect x="300" y="226" width="6" height="42" rx="2" fill="#fbbf24" transform="rotate(35 300 226)" />
      {/* floating badges */}
      <g className="floaty">
        <rect x="430" y="40" width="96" height="46" rx="14" fill="#fff" />
        <circle cx="454" cy="63" r="12" fill="#34d399" />
        <path d="M448 63l5 5 9-10" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="474" y="55" width="40" height="6" rx="3" fill="#cbd5e1" />
        <rect x="474" y="67" width="28" height="6" rx="3" fill="#e2e8f0" />
      </g>
      <g className="floaty" style={{ animationDelay: '1.2s' }}>
        <rect x="26" y="262" width="104" height="46" rx="14" fill="#fff" />
        <text x="44" y="283" fontSize="14" fontWeight="700" fill="#4f46e5">₹ Fees</text>
        <rect x="44" y="290" width="68" height="6" rx="3" fill="#c7d2fe" />
      </g>
    </svg>
  );
}

export default function Landing() {
  const { login, signup } = useAuth();
  const toast = useToast();
  const [mode, setMode] = useState('login'); // login | signup | forgot
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ schoolName: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (mode === 'signup' && !form.schoolName.trim()) er.schoolName = 'School name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) er.email = 'Enter a valid email';
    if (mode !== 'forgot') {
      if (form.password.length < 6) er.password = 'At least 6 characters';
      if (mode === 'signup' && form.confirmPassword !== form.password) er.confirmPassword = 'Passwords do not match';
    }
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
        toast.success('Welcome back!');
      } else if (mode === 'signup') {
        await signup(form);
        toast.success('School account created');
      } else {
        const { data } = await api.post('/auth/forgot-password', { email: form.email });
        toast.info(data.message);
        if (data.devResetUrl) console.info('Dev reset link:', data.devResetUrl);
        setMode('login');
      }
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (m) => { setMode(m); setErrors({}); };
  const Err = ({ k }) => (errors[k] ? <small className="err">{errors[k]}</small> : null);

  return (
    <div className="landing">
      <section className="left">
        <div className="landing-brand">
          <div className="brand-mark"><i className="pi pi-graduation-cap" /></div>
          EduManage
        </div>
        <h1 className="hero-title">
          <span className="gradient-text">School Management</span> System
        </h1>
        <p className="hero-sub">
          Run your whole school from one place: admissions, teachers, fee collection, receipts and
          reports. Every school gets its own private, secure workspace.
        </p>
        <div className="hero-art pop-in"><HeroIllustration /></div>
        <div className="feature-grid">
          {FEATURES.map((f, i) => (
            <div key={f.title} className="feature-card fade-up" style={{ animationDelay: `${i * 70}ms` }}>
              <div className="fi" style={{ background: f.bg }}><i className={f.icon} /></div>
              <h4>{f.title}</h4>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="right">
        <div className="auth-card pop-in">
          {mode !== 'forgot' ? (
            <div className="auth-tabs" role="tablist">
              <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => switchMode('login')}>Login</button>
              <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => switchMode('signup')}>Sign up</button>
            </div>
          ) : (
            <button type="button" className="link-btn mb-3" onClick={() => switchMode('login')}>
              <i className="pi pi-arrow-left text-sm" /> Back to login
            </button>
          )}

          <h2 className="mt-0 mb-1">
            {mode === 'login' && 'Welcome back'}
            {mode === 'signup' && 'Create your school account'}
            {mode === 'forgot' && 'Reset your password'}
          </h2>
          <p className="mt-0 mb-4 text-color-secondary">
            {mode === 'login' && 'Log in to manage your school.'}
            {mode === 'signup' && 'Free to start. Set up in under a minute.'}
            {mode === 'forgot' && "Enter your email and we'll send you a reset link."}
          </p>

          <form onSubmit={submit} className="flex flex-column gap-3" noValidate>
            {mode === 'signup' && (
              <div className="field">
                <label htmlFor="schoolName">School Name</label>
                <InputText id="schoolName" className="w-full" value={form.schoolName} onChange={set('schoolName')} placeholder="ABC Public School" invalid={!!errors.schoolName} />
                <Err k="schoolName" />
              </div>
            )}
            <div className="field">
              <label htmlFor="email">Email</label>
              <InputText id="email" type="email" className="w-full" value={form.email} onChange={set('email')} placeholder="you@school.com" autoComplete="email" invalid={!!errors.email} />
              <Err k="email" />
            </div>
            {mode !== 'forgot' && (
              <div className="field">
                <label htmlFor="password">Password</label>
                <Password inputId="password" value={form.password} onChange={set('password')} toggleMask feedback={mode === 'signup'} placeholder="••••••••" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} invalid={!!errors.password} />
                <Err k="password" />
              </div>
            )}
            {mode === 'signup' && (
              <div className="field">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <Password inputId="confirmPassword" value={form.confirmPassword} onChange={set('confirmPassword')} toggleMask feedback={false} placeholder="••••••••" autoComplete="new-password" invalid={!!errors.confirmPassword} />
                <Err k="confirmPassword" />
              </div>
            )}

            <Button
              type="submit"
              loading={busy}
              className="w-full mt-1"
              label={mode === 'login' ? 'Login' : mode === 'signup' ? 'Create School Account' : 'Send reset link'}
              icon={mode === 'login' ? 'pi pi-sign-in' : mode === 'signup' ? 'pi pi-plus-circle' : 'pi pi-send'}
            />
            {mode === 'login' && (
              <div className="text-center">
                <button type="button" className="link-btn" onClick={() => switchMode('forgot')}>Forgot password?</button>
              </div>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}
