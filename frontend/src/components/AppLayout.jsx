import { useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Avatar } from 'primereact/avatar';
import { Badge } from 'primereact/badge';
import { Button } from 'primereact/button';
import { Menu } from 'primereact/menu';
import { OverlayPanel } from 'primereact/overlaypanel';
import { confirmDialog } from 'primereact/confirmdialog';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../api/client';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: 'pi pi-th-large' },
  { to: '/students', label: 'Students', icon: 'pi pi-users' },
  { to: '/teachers', label: 'Teachers', icon: 'pi pi-id-card' },
  { to: '/fees', label: 'Fees', icon: 'pi pi-wallet' },
  { to: '/reports', label: 'Reports', icon: 'pi pi-chart-bar' },
  { to: '/settings', label: 'Settings', icon: 'pi pi-cog' },
];

const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export default function AppLayout() {
  const { user, school, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState([]);
  const menu = useRef(null);
  const panel = useRef(null);

  const confirmLogout = () =>
    confirmDialog({
      message: 'Are you sure you want to log out?',
      header: 'Log out',
      icon: 'pi pi-sign-out',
      acceptLabel: 'Log out',
      rejectLabel: 'Cancel',
      accept: () => {
        logout();
        navigate('/');
      },
    });

  const openNotifications = async (e) => {
    panel.current.toggle(e);
    try {
      const { data } = await api.get('/dashboard');
      setNotes(data.activities || []);
    } catch { /* ignore */ }
  };

  const profileItems = [
    { label: user?.name, disabled: true, className: 'font-bold' },
    { label: user?.email, disabled: true },
    { separator: true },
    { label: 'School profile', icon: 'pi pi-building', command: () => navigate('/settings') },
    { label: isDark ? 'Light mode' : 'Dark mode', icon: isDark ? 'pi pi-sun' : 'pi pi-moon', command: toggleTheme },
    { separator: true },
    { label: 'Logout', icon: 'pi pi-sign-out', command: confirmLogout },
  ];

  return (
    <div className="app-shell">
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark"><i className="pi pi-graduation-cap" /></div>
          <div>
            <div className="brand-name">EduManage</div>
            <div className="brand-sub">School Management</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} onClick={() => setOpen(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <i className={n.icon} />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="role-pill">{user?.role}</span>
          <span className="text-sm opacity-70">v1.0</span>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <div className="flex align-items-center gap-3 min-w-0">
            <Button icon="pi pi-bars" text rounded className="menu-toggle" onClick={() => setOpen(true)} aria-label="Open menu" />
            {school?.logo && <img src={school.logo} alt="" className="topbar-logo" />}
            <div className="min-w-0">
              <div className="topbar-school">{school?.schoolName}</div>
              <div className="topbar-sub hidden md:block">
                {school?.preferences?.academicYear ? `Academic year ${school.preferences.academicYear}` : 'Welcome back'}
              </div>
            </div>
          </div>

          <div className="flex align-items-center gap-1 md:gap-2">
            <Button icon={isDark ? 'pi pi-sun' : 'pi pi-moon'} text rounded onClick={toggleTheme} aria-label="Toggle theme" />
            <Button icon="pi pi-bell" text rounded onClick={openNotifications} aria-label="Notifications" className="p-overlay-badge">
              {notes.length > 0 && <Badge severity="danger" />}
            </Button>
            <OverlayPanel ref={panel} className="notif-panel">
              <div className="font-semibold mb-2">Recent activity</div>
              {notes.length === 0 && <div className="text-color-secondary text-sm">No recent activity</div>}
              {notes.slice(0, 6).map((a) => (
                <div key={a._id} className="notif-item">
                  <i className="pi pi-circle-fill" />
                  <div>
                    <div className="text-sm">{a.message}</div>
                    <div className="text-xs text-color-secondary">{a.actor} · {timeAgo(a.createdAt)}</div>
                  </div>
                </div>
              ))}
            </OverlayPanel>

            <Menu model={profileItems} popup ref={menu} />
            <button className="profile-btn" onClick={(e) => menu.current.toggle(e)} aria-label="Profile menu">
              <Avatar label={(user?.name || 'U')[0].toUpperCase()} shape="circle" className="profile-avatar" />
              <span className="hidden md:inline">{user?.name}</span>
              <i className="pi pi-chevron-down text-xs hidden md:inline" />
            </button>
            <Button icon="pi pi-sign-out" label="Logout" severity="secondary" outlined size="small" className="hidden lg:inline-flex" onClick={confirmLogout} />
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
