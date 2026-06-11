import { useState, useEffect } from 'react';
import { X, BookOpen, Mic, Clock, TrendingUp, Star, Target } from 'lucide-react';
import { getTopicProgress } from '../../services/api';

const STATUS_CONFIG = {
  not_started: { label: 'Mới', color: 'var(--text-tertiary)', bg: 'var(--bg-secondary)' },
  in_progress: { label: 'Đang luyện', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  completed: { label: 'Hoàn thành', color: 'var(--success)', bg: 'rgba(16,185,129,0.1)' },
};

function scoreColor(score) {
  if (score >= 8) return 'var(--success)';
  if (score >= 6) return 'var(--warning)';
  return 'var(--error)';
}

function MiniScoreChart({ sessions }) {
  if (!sessions || sessions.length < 2) return null;

  const data = [...sessions].reverse().slice(0, 10);
  const max = 10;
  const min = 0;
  const w = 240;
  const h = 80;
  const pad = 4;
  const xStep = (w - pad * 2) / Math.max(data.length - 1, 1);
  const yScale = (h - pad * 2) / (max - min);

  const points = data.map((s, i) => ({
    x: pad + i * xStep,
    y: pad + (max - s.score) * yScale,
  }));

  const polyline = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const areaPath = [
    `M${pad},${h - pad}`,
    ...points.map((p) => `L${p.x},${p.y}`),
    `L${w - pad},${h - pad}`,
    'Z',
  ].join(' ');

  const gradientId = 'scoreGradient';

  return (
    <svg width={w} height={h} style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0" />
        </linearGradient>
      </defs>
      {/* Grid lines */}
      {[2, 4, 6, 8].map((val) => {
        const y = pad + (max - val) * yScale;
        return (
          <line
            key={val}
            x1={pad}
            y1={y}
            x2={w - pad}
            y2={y}
            stroke="var(--border)"
            strokeWidth={1}
            strokeDasharray="4,4"
          />
        );
      })}
      {/* Area */}
      <path d={areaPath} fill={`url(#${gradientId})`} />
      {/* Line */}
      <polyline
        points={points.map((p) => `${p.x},${p.y}`).join(' ')}
        fill="none"
        stroke="var(--primary)"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Dots */}
      {points.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={4}
          fill="var(--primary)"
          stroke="var(--bg-card)"
          strokeWidth={2}
        />
      ))}
      {/* Score labels */}
      {points.map((p, i) => (
        <text
          key={i}
          x={p.x}
          y={p.y - 10}
          textAnchor="middle"
          fontSize={9}
          fill="var(--text-secondary)"
        >
          {data[i].score.toFixed(1)}
        </text>
      ))}
    </svg>
  );
}

export default function TopicProgressCard({ topic, stats, onClose, onStart }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (topic?.topic_id) {
      getTopicProgress(topic.topic_id)
        .then((data) => setSessions(Array.isArray(data) ? data : []))
        .catch(() => setSessions([]))
        .finally(() => setLoading(false));
    }
  }, [topic?.topic_id]);

  if (!topic) return null;

  const statusCfg = STATUS_CONFIG[stats?.status] || STATUS_CONFIG.not_started;
  const color = topic.color || '#6366f1';

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px',
    }}>
      <div style={{
        background: 'var(--bg-card)',
        borderRadius: 'var(--radius-xl)',
        width: '100%',
        maxWidth: '600px',
        maxHeight: '85vh',
        overflow: 'auto',
        boxShadow: 'var(--shadow-xl)',
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border)',
          borderTop: `4px solid ${color}`,
          borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '18px', marginBottom: '4px' }}>{topic.name}</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                {topic.description}
              </div>
              <span style={{
                padding: '3px 10px',
                borderRadius: '99px',
                fontSize: '11px',
                fontWeight: 600,
                background: statusCfg.bg,
                color: statusCfg.color,
              }}>
                {statusCfg.label}
              </span>
            </div>
            <button
              onClick={onClose}
              style={{
                background: 'var(--bg-secondary)',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ padding: '20px 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
            {[
              { label: 'Buổi', value: stats?.total_sessions || 0, icon: Mic, color },
              { label: 'TB', value: stats?.average_score ? Number(stats.average_score).toFixed(1) : '-', icon: TrendingUp, color: 'var(--warning)' },
              { label: 'Cao nhất', value: stats?.best_score ? Number(stats.best_score).toFixed(1) : '-', icon: Star, color: 'var(--success)' },
              { label: 'Thời gian', value: stats?.total_time_minutes ? `${Number(stats.total_time_minutes).toFixed(0)}p` : '-', icon: Clock, color: '#06b6d4' },
            ].map((item, idx) => (
              <div key={idx} style={{
                padding: '12px',
                borderRadius: 'var(--radius-lg)',
                background: 'var(--bg-secondary)',
                textAlign: 'center',
              }}>
                <div style={{ fontSize: '18px', fontWeight: 800, color: item.color }}>{item.value}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>{item.label}</div>
              </div>
            ))}
          </div>

          {/* Score trend chart */}
          {!loading && sessions.length >= 2 && (
            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <TrendingUp size={14} color="var(--primary)" />
                <strong style={{ fontSize: '13px' }}>Xu hướng điểm</strong>
                {stats?.score_trend && (
                  <span style={{
                    marginLeft: 'auto',
                    fontSize: '11px',
                    color: stats.score_trend === 'improving' ? 'var(--success)' : stats.score_trend === 'declining' ? 'var(--error)' : 'var(--text-tertiary)',
                  }}>
                    {stats.score_trend === 'improving' ? 'Tiến bộ' : stats.score_trend === 'declining' ? 'Cần ổn định' : 'Ổn định'}
                  </span>
                )}
              </div>
              <div style={{
                background: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-lg)',
                padding: '16px',
                display: 'flex',
                justifyContent: 'center',
              }}>
                <MiniScoreChart sessions={sessions} />
              </div>
            </div>
          )}

          {/* Session history */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <BookOpen size={14} color="var(--primary)" />
              <strong style={{ fontSize: '13px' }}>Lịch sử luyện tập</strong>
            </div>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-tertiary)', fontSize: '13px' }}>
                Đang tải...
              </div>
            ) : sessions.length === 0 ? (
              <div style={{
                padding: '24px',
                textAlign: 'center',
                color: 'var(--text-tertiary)',
                fontSize: '13px',
                background: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-lg)',
              }}>
                Chưa có buổi luyện tập nào.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '8px' }}>
                {sessions.slice(0, 10).map((session, idx) => (
                  <div key={session.session_id || idx} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-lg)',
                    background: 'var(--bg-secondary)',
                  }}>
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: scoreColor(session.score),
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '13px',
                      flexShrink: 0,
                    }}>
                      {session.score ? Number(session.score).toFixed(0) : '-'}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {session.questions_answered || 0} câu hỏi
                        {session.skipped > 0 && <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}> · {session.skipped} bỏ qua</span>}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                        {session.time_spent_minutes ? `${Number(session.time_spent_minutes).toFixed(0)} phút · ` : ''}
                        {new Date(session.completed_at).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                    <div style={{ fontSize: '11px', color: scoreColor(session.score), fontWeight: 600 }}>
                      {session.score ? `${Number(session.score).toFixed(1)}/10` : '-'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* CTA */}
          <button
            className="btn btn-primary"
            onClick={onStart}
            style={{ width: '100%', justifyContent: 'center', marginTop: '20px' }}
          >
            <Target size={16} />
            <span>{stats?.total_sessions > 0 ? 'Tiếp tục luyện tập' : 'Bắt đầu luyện tập'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
