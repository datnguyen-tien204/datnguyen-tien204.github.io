import { useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from '../../contexts/authContext';
import { useI18n } from '../../contexts/i18nContext.jsx';
import {
  getNotifications,
  getNotificationUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../../services/api';

const TYPE_META = {
  info:    { icon: 'info',          bg: 'var(--info-light)',    color: 'var(--info)',    border: '#bfdbfe' },
  success: { icon: 'check_circle',  bg: 'var(--success-light)', color: 'var(--success)', border: '#bbf7d0' },
  warning: { icon: 'warning',       bg: 'var(--warning-light)', color: 'var(--warning)', border: '#fde68a' },
  error:   { icon: 'error',         bg: 'var(--error-light)',   color: 'var(--error)',   border: '#fecaca' },
};

function timeAgo(iso, t) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return t('Just now');
  if (m < 60) return `${m} ${t('minutes ago')}`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ${t('hours ago')}`;
  const d = Math.floor(h / 24);
  return `${d} ${t('days ago')}`;
}

export default function NotificationPanel() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef(null);

  const fetchUnread = useCallback(() => {
    if (!user) return;
    getNotificationUnreadCount()
      .then((d) => setUnread(d.count ?? 0))
      .catch(() => {});
  }, [user]);

  const fetchNotifications = useCallback(() => {
    if (!user) return;
    setLoading(true);
    getNotifications(30)
      .then((data) => { setNotifications(Array.isArray(data) ? data : []); })
      .catch(() => setNotifications([]))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    fetchUnread();
    const id = setInterval(fetchUnread, 60000);
    return () => clearInterval(id);
  }, [fetchUnread]);

  useEffect(() => {
    if (open) fetchNotifications();
  }, [open, fetchNotifications]);

  useEffect(() => {
    if (!open) return undefined;
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleMarkOne = async (notifId) => {
    await markNotificationRead(notifId).catch(() => {});
    setNotifications((prev) => prev.map((n) => n.notification_id === notifId ? { ...n, is_read: true } : n));
    setUnread((c) => Math.max(0, c - 1));
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead().catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnread(0);
  };

  return (
    <div style={{ position: 'relative' }} ref={panelRef}>
      {/* Bell button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-primary-light hover:text-primary transition-colors shadow-sm"
        title={t('Notifications')}
        style={{ position: 'relative' }}
      >
        <span className="material-symbols-outlined text-[20px]"
          style={unread > 0 ? { fontVariationSettings: "'FILL' 1" } : undefined}>
          notifications
        </span>
        {unread > 0 && (
          <span style={{
            position: 'absolute', top: 2, right: 2,
            minWidth: 16, height: 16, borderRadius: 8,
            background: '#ef4444', color: 'white',
            fontSize: 9, fontWeight: 800, lineHeight: '16px',
            padding: '0 4px', textAlign: 'center',
            border: '1.5px solid var(--bg-card)',
          }}>
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 10px)', right: 0,
          width: 360, maxHeight: 480,
          background: 'var(--bg-card)',
          borderRadius: 16,
          border: '1px solid var(--border-medium)',
          boxShadow: '0 20px 60px rgba(12,35,64,0.18)',
          zIndex: 1000, overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
          fontFamily: "'Be Vietnam Pro', sans-serif",
        }}>
          {/* Header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '14px 16px 12px',
            borderBottom: '1px solid var(--border-light)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{t('Notifications')}</span>
              {unread > 0 && (
                <span style={{
                  background: 'var(--primary-500)', color: 'white',
                  fontSize: 10, fontWeight: 700, padding: '1px 7px',
                  borderRadius: 99,
                }}>{unread} {t('new')}</span>
              )}
            </div>
            {unread > 0 && (
              <button
                onClick={handleMarkAll}
                style={{
                  fontSize: 12, color: 'var(--primary-500)', fontWeight: 600,
                  background: 'none', border: 'none', cursor: 'pointer',
                  padding: '2px 6px', borderRadius: 6,
                  fontFamily: "'Be Vietnam Pro', sans-serif",
                }}
              >
                {t('Mark all as read')}
              </button>
            )}
          </div>

          {/* List */}
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {loading && (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
                {t('Loading...')}
              </div>
            )}
            {!loading && notifications.length === 0 && (
              <div style={{ padding: '40px 24px', textAlign: 'center' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--border-medium)', display: 'block', marginBottom: 10 }}>
                  notifications_off
                </span>
                <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>{t('No notifications yet')}</div>
              </div>
            )}
            {!loading && notifications.map((n) => {
              const meta = TYPE_META[n.type] ?? TYPE_META.info;
              return (
                <div
                  key={n.notification_id}
                  onClick={() => !n.is_read && handleMarkOne(n.notification_id)}
                  style={{
                    display: 'flex', gap: 12, padding: '12px 16px',
                    borderBottom: '1px solid var(--border-light)',
                    background: n.is_read ? 'var(--bg-card)' : 'var(--bg-elevated)',
                    cursor: n.is_read ? 'default' : 'pointer',
                    transition: 'background 0.15s',
                  }}
                >
                  <div style={{
                    width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                    background: meta.bg, border: `1px solid ${meta.border}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18, color: meta.color, fontVariationSettings: "'FILL' 1" }}>
                      {meta.icon}
                    </span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 13, fontWeight: n.is_read ? 500 : 700,
                      color: 'var(--text-primary)', marginBottom: 2, lineHeight: 1.4,
                    }}>
                      {n.title}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 4 }}>
                      {n.message}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                      {timeAgo(n.created_at, t)}
                    </div>
                  </div>
                  {!n.is_read && (
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: 'var(--primary-500)', flexShrink: 0, marginTop: 6,
                    }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
