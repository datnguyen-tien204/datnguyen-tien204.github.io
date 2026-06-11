/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './authContext';
import { getMySubscription } from '../services/api';
import { PLAN_LIMITS } from '../utils/planLimits';

const SubscriptionContext = createContext(null);

function getStorageKey(userId) {
  const now = new Date();
  return `sub_usage_${userId}_${now.getFullYear()}_${now.getMonth() + 1}`;
}

function loadUsage(userId) {
  if (!userId) return { practice: 0, lessons: 0, zen: 0 };
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    return raw ? JSON.parse(raw) : { practice: 0, lessons: 0, zen: 0 };
  } catch {
    return { practice: 0, lessons: 0, zen: 0 };
  }
}

function saveUsage(userId, usage) {
  if (!userId) return;
  localStorage.setItem(getStorageKey(userId), JSON.stringify(usage));
}

export function SubscriptionProvider({ children }) {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState(null);
  const [subLoading, setSubLoading] = useState(true);
  const [usage, setUsage] = useState({ practice: 0, lessons: 0, zen: 0 });

  const tier = subscription?.status === 'active' ? (subscription?.tier ?? 'free') : 'free';
  const limits = PLAN_LIMITS[tier] ?? PLAN_LIMITS.free;

  useEffect(() => {
    if (!user) {
      setSubscription(null);
      setSubLoading(false);
      setUsage({ practice: 0, lessons: 0, zen: 0 });
      return undefined;
    }
    setUsage(loadUsage(user.id ?? user.email));
    setSubLoading(true);
    let cancelled = false;
    getMySubscription()
      .then((data) => { if (!cancelled) { setSubscription(data); setSubLoading(false); } })
      .catch(() => { if (!cancelled) { setSubscription(null); setSubLoading(false); } });
    return () => { cancelled = true; };
  }, [user]);

  const canUse = useCallback((type) => {
    const limit = limits[type];
    if (limit === null || limit === undefined) return true;
    return (usage[type] ?? 0) < limit;
  }, [limits, usage]);

  const recordUsage = useCallback((type) => {
    if (!user) return;
    const uid = user.id ?? user.email;
    setUsage((prev) => {
      const next = { ...prev, [type]: (prev[type] ?? 0) + 1 };
      saveUsage(uid, next);
      return next;
    });
  }, [user]);

  const remaining = {
    practice: limits.practice === null ? null : Math.max(0, (limits.practice ?? 0) - (usage.practice ?? 0)),
    lessons:  limits.lessons  === null ? null : Math.max(0, (limits.lessons  ?? 0) - (usage.lessons  ?? 0)),
    zen:      limits.zen      === null ? null : Math.max(0, (limits.zen      ?? 0) - (usage.zen      ?? 0)),
  };

  return (
    <SubscriptionContext.Provider value={{ subscription, tier, subLoading, canUse, recordUsage, remaining, usage, limits }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error('useSubscription must be used inside SubscriptionProvider');
  return ctx;
}

const TYPE_LABELS = {
  practice: 'luyện tập',
  lessons:  'bài học',
  zen:      'phỏng vấn Zen',
};

export function PaywallModal({ type, onClose }) {
  const navigate = useNavigate();
  const { tier, remaining, limits } = useSubscription();

  const label = TYPE_LABELS[type] ?? type;
  const limit = limits[type];
  const used = limit !== null ? limit - (remaining[type] ?? 0) : 0;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(12,35,64,0.55)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: "'Be Vietnam Pro', sans-serif",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: 24, padding: '40px 36px',
          maxWidth: 420, width: '90%', boxShadow: '0 24px 60px rgba(12,35,64,0.18)',
          textAlign: 'center',
        }}
      >
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          background: 'linear-gradient(135deg,#f59e0b,#ef4444)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px',
        }}>
          <span className="material-symbols-outlined" style={{ color: '#fff', fontSize: 32 }}>lock</span>
        </div>

        <h2 style={{ fontSize: 22, fontWeight: 700, color: '#0c2340', margin: '0 0 10px' }}>
          Đã hết lượt {label}
        </h2>
        <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.6, margin: '0 0 6px' }}>
          Bạn đã sử dụng hết <strong>{used}/{limit}</strong> lượt {label} trong tháng này
          {tier !== 'free' ? ` (gói ${tier.charAt(0).toUpperCase() + tier.slice(1)})` : ' (gói Free)'}.
        </p>
        <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.6, margin: '0 0 28px' }}>
          Nâng cấp để tiếp tục không giới hạn.
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <button
            onClick={onClose}
            style={{
              padding: '11px 22px', borderRadius: 12, border: '1.5px solid #e2e8f0',
              background: '#f8fafc', color: '#475569', fontSize: 14, fontWeight: 600,
              cursor: 'pointer', fontFamily: "'Be Vietnam Pro', sans-serif",
            }}
          >
            Để sau
          </button>
          <button
            onClick={() => { onClose(); navigate('/subscription'); }}
            style={{
              padding: '11px 26px', borderRadius: 12, border: 'none',
              background: 'linear-gradient(135deg,#1a4a6e,#0c2340)',
              color: '#fff', fontSize: 14, fontWeight: 700,
              cursor: 'pointer', fontFamily: "'Be Vietnam Pro', sans-serif",
              boxShadow: '0 4px 14px rgba(26,74,110,0.35)',
            }}
          >
            Nâng cấp ngay →
          </button>
        </div>
      </div>
    </div>
  );
}
