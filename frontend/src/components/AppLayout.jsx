import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi, useAuth, useTheme } from '../lib/context';
import { imageFileToAvatar, useMediaQuery } from '../lib/utils';
import Icon, { LogoMark } from './Icon';
import { Avatar, Notice, useEscape, useScrollLock } from './ui';

function AccountDrawer({ open, onClose, onLogout }) {
  const { user, updateUser } = useAuth();
  const api = useApi();
  const fileRef = useRef(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState(null);
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [pwMsg, setPwMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  useScrollLock(open);
  useEscape(open, onClose);

  if (!open || !user) return null;
  const info = user.user;

  const pickPhoto = () => fileRef.current?.click();

  const handlePhotoChosen = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow choosing the same file again
    if (!file) return;
    setPhotoMsg(null);
    setPhotoBusy(true);
    try {
      const avatar = await imageFileToAvatar(file);
      await api.put('/me/avatar', { avatar });
      updateUser({ avatar });
      setPhotoMsg({ tone: 'success', text: 'Profile picture updated.' });
    } catch (err) {
      setPhotoMsg({ tone: 'error', text: err.response?.data?.message || err.message || 'Failed to update picture' });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoMsg(null);
    setPhotoBusy(true);
    try {
      await api.delete('/me/avatar');
      updateUser({ avatar: null });
      setPhotoMsg({ tone: 'success', text: 'Profile picture removed.' });
    } catch (err) {
      setPhotoMsg({ tone: 'error', text: err.response?.data?.message || 'Failed to remove picture' });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwMsg({ tone: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    setSaving(true);
    try {
      await api.patch('/me/password', {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      setPwMsg({ tone: 'success', text: 'Password changed successfully.' });
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPwMsg({ tone: 'error', text: err.response?.data?.message || 'Failed to change password' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="overlay-backdrop account-backdrop" onClick={onClose} />
      <aside className="account-drawer" role="dialog" aria-modal="true" aria-label="Account">
        <div className="drawer-header">
          <h3>Account</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close account panel">
            <Icon name="close" />
          </button>
        </div>

        <div className="profile-card">
          <button
            type="button"
            className="avatar-edit"
            onClick={pickPhoto}
            disabled={photoBusy}
            aria-label={info.avatar ? 'Change profile picture' : 'Add profile picture'}
            title={info.avatar ? 'Change picture' : 'Add picture'}
          >
            <Avatar name={info.full_name || info.username} src={info.avatar} size="xl" />
            <span className="avatar-edit-badge" aria-hidden="true">
              {photoBusy ? <span className="spinner small" /> : <Icon name="camera" size={15} />}
            </span>
          </button>
          <div className="profile-info">
            <strong>{info.full_name || info.username}</strong>
            <span>@{info.username}</span>
            <span className="role-chip">
              {info.role === 'admin' ? 'Admin' : 'Employee'}
              {info.designation ? ` · ${info.designation}` : ''}
            </span>
          </div>
        </div>

        <div className="photo-actions">
          <button type="button" className="secondary small" onClick={pickPhoto} disabled={photoBusy}>
            <Icon name="camera" size={16} /> {info.avatar ? 'Change photo' : 'Upload photo'}
          </button>
          {info.avatar && (
            <button type="button" className="secondary small" onClick={handleRemovePhoto} disabled={photoBusy}>
              <Icon name="trash" size={16} /> Remove
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/heic,image/heif"
            onChange={handlePhotoChosen}
            hidden
          />
        </div>
        {photoMsg && <Notice tone={photoMsg.tone} onClose={() => setPhotoMsg(null)}>{photoMsg.text}</Notice>}

        <h4 className="drawer-subtitle">Change password</h4>
        <form className="form" onSubmit={handleChangePassword}>
          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              value={pwForm.current_password}
              onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
              required
            />
          </label>
          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              value={pwForm.new_password}
              onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
              required
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              autoComplete="new-password"
              value={pwForm.confirm_password}
              onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
              required
            />
          </label>
          {pwMsg && <Notice tone={pwMsg.tone}>{pwMsg.text}</Notice>}
          <button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Update password'}
          </button>
        </form>

        <div className="drawer-spacer" />
        <button type="button" className="secondary full" onClick={onLogout}>
          <Icon name="logout" size={18} /> Log out
        </button>
      </aside>
    </>
  );
}

/**
 * App shell: navigation drawer + top bar.
 * - Desktop (>= 1024px): drawer is docked; the menu button collapses it to an icon rail.
 * - Tablet / phone: drawer slides in over the page and closes after picking a page.
 */
export default function AppLayout({ navItems, active, onNavigate, children }) {
  const { user, logout, updateUser } = useAuth();
  const api = useApi();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  // Refresh the profile once per visit so a picture changed on another
  // device (or by an admin edit) shows up here too.
  useEffect(() => {
    let cancelled = false;
    api
      .get('/me')
      .then((res) => {
        if (!cancelled && res.data) {
          const { full_name, designation, avatar, role } = res.data;
          updateUser({ full_name, designation, avatar, role });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('navCollapsed') === '1';
    } catch {
      return false;
    }
  });
  const [accountOpen, setAccountOpen] = useState(false);

  const overlayNav = !isDesktop && navOpen;
  const closeNav = useCallback(() => setNavOpen(false), []);
  useScrollLock(overlayNav);
  useEscape(overlayNav, closeNav);

  const toggleNav = () => {
    if (isDesktop) {
      setCollapsed((c) => {
        try {
          localStorage.setItem('navCollapsed', c ? '0' : '1');
        } catch {
          /* ignore */
        }
        return !c;
      });
    } else {
      setNavOpen((o) => !o);
    }
  };

  const handleSelect = (id) => {
    onNavigate(id);
    setNavOpen(false);
    window.scrollTo({ top: 0 });
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const info = user.user;
  const current = navItems.find((i) => i.id === active);
  const railMode = isDesktop && collapsed;

  return (
    <div className={`layout${railMode ? ' nav-collapsed' : ''}${overlayNav ? ' nav-open' : ''}`}>
      <aside className="sidenav" id="sidenav" aria-label="Main navigation">
        <div className="sidenav-brand">
          <LogoMark size={40} />
          <div className="brand-text">
            <span className="brand-name">Lyncrest</span>
            <span className="brand-tag">Finance &amp; Realty</span>
          </div>
          {!isDesktop && (
            <button type="button" className="icon-btn" onClick={closeNav} aria-label="Close menu">
              <Icon name="close" />
            </button>
          )}
        </div>

        <nav className="sidenav-list">
          <span className="nav-section">Menu</span>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item${active === item.id ? ' active' : ''}`}
              aria-current={active === item.id ? 'page' : undefined}
              onClick={() => handleSelect(item.id)}
              title={railMode ? item.label : undefined}
            >
              <Icon name={item.icon} />
              <span className="nav-label">{item.label}</span>
              {item.badge > 0 && <span className="nav-badge">{item.badge > 99 ? '99+' : item.badge}</span>}
            </button>
          ))}
        </nav>

        <div className="sidenav-footer">
          <button
            type="button"
            className="nav-item"
            onClick={toggleTheme}
            title={railMode ? (theme === 'dark' ? 'Light mode' : 'Dark mode') : undefined}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            <span className="nav-label">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
          <button
            type="button"
            className="nav-item nav-danger"
            onClick={handleLogout}
            title={railMode ? 'Log out' : undefined}
          >
            <Icon name="logout" />
            <span className="nav-label">Log out</span>
          </button>
        </div>
      </aside>

      {overlayNav && <div className="overlay-backdrop nav-backdrop" onClick={closeNav} />}

      <div className="layout-main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleNav}
            aria-label={isDesktop ? (collapsed ? 'Expand menu' : 'Collapse menu') : 'Open menu'}
            aria-expanded={isDesktop ? !collapsed : navOpen}
            aria-controls="sidenav"
          >
            <Icon name="menu" />
          </button>
          <div className="topbar-title">
            <span className="topbar-eyebrow">{info.role === 'admin' ? 'Admin' : 'Employee'} workspace</span>
            <h1>{current?.label}</h1>
          </div>
          <button type="button" className="avatar-btn" onClick={() => setAccountOpen(true)} aria-label="Open account panel">
            <Avatar name={info.full_name || info.username} src={info.avatar} />
            <span className="avatar-meta">
              <strong>{info.full_name || info.username}</strong>
              <small>{info.designation || (info.role === 'admin' ? 'Admin' : 'Employee')}</small>
            </span>
          </button>
        </header>

        <main className="content" key={active}>
          {children}
        </main>
      </div>

      <AccountDrawer open={accountOpen} onClose={() => setAccountOpen(false)} onLogout={handleLogout} />
    </div>
  );
}
