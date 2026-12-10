/* eslint-disable react-refresh/only-export-components */
import { useEffect, useLayoutEffect, useRef } from 'react';
import Icon from './Icon';

// Lock page scroll while an overlay is open
export function useScrollLock(active) {
  useEffect(() => {
    if (!active) return undefined;
    document.body.classList.add('no-scroll');
    return () => document.body.classList.remove('no-scroll');
  }, [active]);
}

export function useEscape(active, onEscape) {
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => e.key === 'Escape' && onEscape();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, onEscape]);
}

// Dialog: centered on desktop, bottom sheet on phones
export function Modal({ title, onClose, children }) {
  useScrollLock(true);
  useEscape(true, onClose);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{title}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// Table that turns into stacked cards on small screens.
// Each cell gets a data-label copied from its column header.
export function ResponsiveTable({ children, className = '' }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const table = ref.current?.querySelector('table');
    if (!table) return;
    const labels = [...table.querySelectorAll('thead th')].map((th) => th.textContent.trim());
    table.querySelectorAll('tbody tr').forEach((tr) => {
      [...tr.children].forEach((td, i) => {
        if (td.colSpan > 1) {
          td.classList.add('cell-full');
        } else if (labels[i] && td.getAttribute('data-label') !== labels[i]) {
          td.setAttribute('data-label', labels[i]);
        }
      });
    });
  });
  return (
    <div ref={ref} className={`table-wrapper responsive ${className}`}>
      <table>{children}</table>
    </div>
  );
}

// Profile picture, falling back to initials
export function Avatar({ name, src, size = 'md', className = '' }) {
  const label = (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
  return (
    <span className={`avatar avatar-${size} ${src ? 'has-img' : ''} ${className}`} aria-hidden="true">
      {src ? <img src={src} alt="" draggable="false" /> : label}
    </span>
  );
}

export function PageHeader({ description, children }) {
  return (
    <div className="page-header">
      {description && <p className="page-description">{description}</p>}
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

export function StatCard({ icon, label, value, sub, tone = 'neutral' }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-icon">
        <Icon name={icon} size={20} />
      </div>
      <div className="stat-body">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {sub && <span className="stat-sub">{sub}</span>}
      </div>
    </div>
  );
}

export function StatusPill({ status }) {
  const s = (status || '').toLowerCase();
  return <span className={`status-pill status-${s}`}>{status}</span>;
}

export function Notice({ tone = 'error', children, onClose }) {
  if (!children) return null;
  return (
    <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onClose && (
        <button type="button" className="icon-btn small" onClick={onClose} aria-label="Dismiss">
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon = 'proposals', title, children }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon name={icon} size={28} />
      </div>
      {title && <strong>{title}</strong>}
      {children && <p>{children}</p>}
    </div>
  );
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </div>
  );
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={value === o.value ? 'active' : ''}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          title={o.label}
        >
          {o.icon && <Icon name={o.icon} size={16} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
