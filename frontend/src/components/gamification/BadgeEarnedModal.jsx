import { useState, useEffect } from 'react';
import { Brain, CheckCircle, X, Award, Star, Trophy } from 'lucide-react';

const BADGE_CONFIG = {
  streak: { bg: 'linear-gradient(135deg, #f59e0b, #ef4444)', icon: 'flame' },
  mastery: { bg: 'linear-gradient(135deg, #6366f1, #8b5cf6)', icon: 'star' },
  milestone: { bg: 'linear-gradient(135deg, #10b981, #06b6d4)', icon: 'trophy' },
  social: { bg: 'linear-gradient(135deg, #ec4899, #f43f5e)', icon: 'award' },
};

export default function BadgeEarnedModal({ isOpen, badges, onClose }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isOpen && badges?.length > 0) {
      setVisible(true);
    }
  }, [isOpen, badges]);

  if (!isOpen || !visible || !badges?.length) return null;

  const badge = badges[0];

  return (
    <div
      onClick={() => { setVisible(false); onClose?.(); }}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 2000, cursor: 'pointer',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--bg-card)', borderRadius: 'var(--radius-2xl)',
          padding: '40px', textAlign: 'center', maxWidth: '360px',
          boxShadow: '0 24px 64px rgba(0,0,0,0.4)',
          animation: 'badge-pop 0.5s ease',
        }}
      >
        <style>{`
          @keyframes badge-pop {
            0% { transform: scale(0.5); opacity: 0; }
            70% { transform: scale(1.1); }
            100% { transform: scale(1); opacity: 1; }
          }
          @keyframes badge-glow {
            0%, 100% { box-shadow: 0 0 20px ${badge?.color || '#6366f1'}66; }
            50% { box-shadow: 0 0 40px ${badge?.color || '#6366f1'}aa; }
          }
        `}</style>

        <div style={{ marginBottom: '20px' }}>
          <div style={{
            width: '96px', height: '96px', borderRadius: '50%',
            background: badge.color || '#6366f1',
            margin: '0 auto 16px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            animation: 'badge-glow 2s ease-in-out infinite',
            boxShadow: `0 8px 32px ${badge.color || '#6366f1'}66`,
          }}>
            <Award size={48} color="white" />
          </div>

          <div style={{
            padding: '4px 16px', borderRadius: '99px',
            background: `${badge.color || '#6366f1'}15`,
            color: badge.color || '#6366f1',
            fontSize: '12px', fontWeight: 700,
            display: 'inline-block', marginBottom: '12px',
          }}>
            Huy hieu moi
          </div>

          <h2 style={{
            fontSize: '24px', fontWeight: 800, margin: '0 0 8px',
            color: 'var(--text-primary)',
          }}>
            {badge.name}
          </h2>
          <p style={{
            fontSize: '14px', color: 'var(--text-secondary)',
            margin: 0, lineHeight: 1.5,
          }}>
            {badge.description}
          </p>
        </div>

        <button
          onClick={() => { setVisible(false); onClose?.(); }}
          style={{
            width: '100%', padding: '12px', borderRadius: 'var(--radius-lg)',
            background: 'var(--primary)', border: 'none',
            color: 'white', fontWeight: 600, cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          Tuyet voi!
        </button>
      </div>
    </div>
  );
}
