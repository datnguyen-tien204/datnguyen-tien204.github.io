import { useState, useEffect } from 'react';
import {
  Brain, CheckCircle, Loader, X,
} from 'lucide-react';
import {
  saveReflectionJournal,
} from '../../services/api';

const MOOD_LABELS = ['Rat kho', 'Kho', 'Trung binh', 'Kha', 'Rat tot'];
const MOOD_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981'];

export default function ReflectionJournalModal({ isOpen, onClose, sessionId, lessonId, onSaved }) {
  const [mood, setMood] = useState(3);
  const [surprises, setSurprises] = useState('');
  const [application, setApplication] = useState('');
  const [difficulties, setDifficulties] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  if (!isOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveReflectionJournal({
        session_id: sessionId,
        lesson_id: lessonId || '',
        mood_rating: mood,
        surprises,
        application_text: application,
        difficulties,
        ai_insights: '',
        ai_recommendations: {},
      });
      setDone(true);
      setTimeout(() => {
        onSaved?.();
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Save reflection error:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1001, padding: '20px',
    }}>
      <div style={{
        background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)',
        width: '100%', maxWidth: '520px', maxHeight: '90vh',
        overflow: 'auto', boxShadow: 'var(--shadow-xl)',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '20px 24px', borderBottom: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Brain size={20} color="var(--primary)" />
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
                Nhat ky hoc tap
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-tertiary)' }}>
                Suy nghi ve buoi luyen tap nay
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'var(--bg-secondary)', border: 'none',
              borderRadius: '50%', width: '32px', height: '32px',
              cursor: 'pointer', display: 'flex', alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {done ? (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            gap: '12px', padding: '40px',
          }}>
            <div style={{
              width: '56px', height: '56px', borderRadius: '50%',
              background: 'rgba(16,185,129,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <CheckCircle size={28} color="var(--success)" />
            </div>
            <div style={{ fontSize: '16px', fontWeight: 700 }}>Da luu nhap ky!</div>
            <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', textAlign: 'center' }}>
              Tat ca cac suy nghi cua ban da duoc ghi nhan.
            </div>
          </div>
        ) : (
          <div style={{ padding: '24px', display: 'grid', gap: '20px' }}>
            {/* Mood */}
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                Cam xuc cua ban sau buoi hoc
              </label>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'space-between' }}>
                {MOOD_LABELS.map((label, i) => (
                  <button
                    key={i}
                    onClick={() => setMood(i + 1)}
                    style={{
                      flex: 1, padding: '10px 4px', borderRadius: 'var(--radius-md)',
                      border: `2px solid ${mood === i + 1 ? MOOD_COLORS[i] : 'var(--border)'}`,
                      background: mood === i + 1 ? `${MOOD_COLORS[i]}15` : 'transparent',
                      color: mood === i + 1 ? MOOD_COLORS[i] : 'var(--text-secondary)',
                      fontWeight: 600, fontSize: '10px', cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {['😫', '😕', '😐', '🙂', '😄'][i]}
                    <div style={{ marginTop: '2px' }}>{label.split(' ')[0]}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Surprises */}
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                Diem nao bat ngo nhat?
              </label>
              <textarea
                className="input textarea"
                placeholder="VD: Cau hoi ve conflict resolution hay gap hon minh nghi..."
                rows={2}
                value={surprises}
                onChange={(e) => setSurprises(e.target.value)}
              />
            </div>

            {/* Application */}
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                Ban se ap dung dieu gi trong phong van that?
              </label>
              <textarea
                className="input textarea"
                placeholder="VD: Se su dung cau truc STAR nhieu hon, gap tinh huong nao cung ke di..."
                rows={2}
                value={application}
                onChange={(e) => setApplication(e.target.value)}
              />
            </div>

            {/* Difficulties */}
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                Kho khan nao ban gap phai?
              </label>
              <textarea
                className="input textarea"
                placeholder="VD: Van con ran roi khi mo dau, chua nhieu kinh nghiem..."
                rows={2}
                value={difficulties}
                onChange={(e) => setDifficulties(e.target.value)}
              />
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                className="btn btn-secondary"
                onClick={onClose}
                style={{ flex: 1 }}
              >
                Bo qua
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={saving}
                style={{ flex: 2, justifyContent: 'center' }}
              >
                {saving ? <Loader size={16} className="spin" /> : (
                  <><Brain size={16} /><span>Luu nhap ky</span></>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
