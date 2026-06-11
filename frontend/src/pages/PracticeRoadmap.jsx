import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Brain, CheckCircle, Flame,
  Star, TrendingUp, Zap,
} from 'lucide-react';
import AppShell from '../components/PlainShell';
import BadgeEarnedModal from '../components/gamification/BadgeEarnedModal';
import ReflectionJournalModal from '../components/practice/ReflectionJournalModal';
import {
  getGamificationStreak,
  updateGamificationStreak,
  getGamificationDailyRecommendation,
} from '../services/api';

export default function PracticeRoadmap() {
  const navigate = useNavigate();
  const { sessionId } = useParams();
  const [streak, setStreak] = useState(null);
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReflection, setShowReflection] = useState(false);
  const [showBadges, setShowBadges] = useState(false);
  const [newBadges, setNewBadges] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [streakRes, recsRes] = await Promise.allSettled([
        getGamificationStreak(),
        getGamificationDailyRecommendation(),
      ]);
      setStreak(streakRes.status === 'fulfilled' ? streakRes.value?.streak : null);
      setRecs(recsRes.status === 'fulfilled' ? recsRes.value?.recommendations || [] : []);
    } catch (err) {
      console.error('Roadmap load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    try {
      const result = await updateGamificationStreak({
        xp_earned: 50,
        sessions_completed: 1,
      });
      if (result?.badges_earned?.length > 0) {
        setNewBadges(result.badges_earned);
        setShowBadges(true);
      }
      setShowReflection(true);
    } catch (err) {
      console.error('Complete error:', err);
      setShowReflection(true);
    }
  };

  if (loading) {
    return (
      <AppShell active="interviews" topEyebrow="Practice Roadmap">
        <div style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px' }}>
            <Brain size={18} />
            <span>Dang tai...</span>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell active="interviews" topEyebrow="Practice Roadmap">
      <div style={{ marginBottom: '20px' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
          <ArrowLeft size={16} />
          <span>Dashboard</span>
        </button>
      </div>

      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, margin: '0 0 8px', textAlign: 'center' }}>
          Chuc mung hoan thanh buoi luyen tap!
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', textAlign: 'center', margin: '0 0 32px' }}>
          Day la lich su on tap va de xuat tiep theo cua ban
        </p>

        {/* Streak + XP */}
        {streak && (
          <div className="card" style={{ padding: '24px', marginBottom: '20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
              <div style={{ textAlign: 'center' }}>
                <Flame size={28} color="#f59e0b" style={{ marginBottom: '8px' }} />
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#f59e0b' }}>
                  {streak.current_streak} ngay
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Streak hien tai</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <Zap size={28} color="#1a4a6e" style={{ marginBottom: '8px' }} />
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#1a4a6e' }}>
                  {streak.total_xp} XP
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Tong XP</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <Star size={28} color="#10b981" style={{ marginBottom: '8px' }} />
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#10b981' }}>
                  Level {streak.level}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Cap do</div>
              </div>
            </div>
          </div>
        )}

        {/* Daily recommendations */}
        {recs.length > 0 && (
          <div className="card" style={{ padding: '20px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <TrendingUp size={18} color="var(--warning)" />
              <span style={{ fontSize: '15px', fontWeight: 700 }}>De xuat tiep theo</span>
            </div>
            <div style={{ display: 'grid', gap: '10px' }}>
              {recs.slice(0, 3).map((rec, i) => (
                <div
                  key={i}
                  onClick={() => {
                    if (rec.path_id) navigate(`/learning-paths/${rec.path_id}`);
                    else navigate('/learning-paths');
                  }}
                  style={{
                    padding: '14px 16px', borderRadius: 'var(--radius-lg)',
                    background: 'var(--bg-secondary)', cursor: 'pointer',
                    border: '1px solid var(--border)', transition: 'all 0.2s',
                  }}
                >
                  <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>
                    {rec.title}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', lineHeight: 1.4 }}>
                    {rec.description}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Complete button */}
        <button
          className="btn btn-primary"
          onClick={handleComplete}
          style={{ width: '100%', justifyContent: 'center', padding: '14px' }}
        >
          <Brain size={18} />
          <span>Viet nhat ky & Ket thuc</span>
        </button>
      </div>

      {/* Reflection modal */}
      <ReflectionJournalModal
        isOpen={showReflection}
        onClose={() => setShowReflection(false)}
        sessionId={sessionId}
        onSaved={() => {
          navigate('/learning-paths');
        }}
      />

      {/* Badge earned modal */}
      <BadgeEarnedModal
        isOpen={showBadges}
        badges={newBadges.map(id => ({ badge_id: id, name: id, description: '', color: '#1a4a6e' }))}
        onClose={() => setShowBadges(false)}
      />
    </AppShell>
  );
}
