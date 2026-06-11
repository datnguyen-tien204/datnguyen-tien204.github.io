import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  FileText,
  Loader,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { getProgressReport, getProgressSummary } from '../services/api';
import RadarChart from '../components/RadarChart';
import { useAuth } from '../contexts/authContext';
import AppShell, { PageIntro } from '../components/AppShell';

const DAY_SERIES_COLORS = ['#0a0a0a', '#525252', '#a3a3a3', '#d4d4d4'];

function formatDate(value) {
  if (!value) return '---';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
  }).format(new Date(value));
}

function toDayKey(value) {
  if (!value) return '';
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function averageBy(list, field) {
  if (!list.length) return 0;
  return list.reduce((sum, item) => sum + Number(item?.[field] || 0), 0) / list.length;
}

function buildDayGroups(sessions) {
  const grouped = new Map();
  sessions.forEach((session) => {
    const dayKey = toDayKey(session.created_at);
    if (!dayKey) return;
    if (!grouped.has(dayKey)) grouped.set(dayKey, []);
    grouped.get(dayKey).push(session);
  });

  return [...grouped.entries()]
    .map(([dayKey, records]) => {
      const ordered = [...records].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      const latest = ordered[0] || {};
      return {
        dayKey,
        label: formatDate(latest.created_at),
        createdAt: latest.created_at,
        sessions: ordered,
        count: ordered.length,
        overall_score: averageBy(ordered, 'overall_score'),
        star_score: averageBy(ordered, 'star_score'),
        nlp_score: averageBy(ordered, 'nlp_score'),
        eye_score: averageBy(ordered, 'eye_score'),
        posture_score: averageBy(ordered, 'posture_score'),
        filler_score: averageBy(ordered, 'filler_score'),
      };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function metricDataFor(source) {
  return [
    { label: 'STAR', value: Number(source?.star_score || 0) },
    { label: 'Content', value: Number(source?.nlp_score || 0) },
    { label: 'Eye Contact', value: Number(source?.eye_score || 0) * 10 },
    { label: 'Posture', value: Number(source?.posture_score || 0) * 10 },
    { label: 'Clarity', value: Number(source?.filler_score || 0) * 10 },
  ];
}

export default function ProgressPageEditorial() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [selectedDays, setSelectedDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);
  const [error, setError] = useState('');

  const sessions = useMemo(() => summary?.sessions || [], [summary]);
  const dayGroups = useMemo(() => buildDayGroups(sessions), [sessions]);

  useEffect(() => {
    getProgressSummary(50)
      .then((data) => setSummary(data))
      .catch((err) => setError(err.message || 'Cannot load progress.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (dayGroups.length && selectedDays.length === 0) {
      setSelectedDays(dayGroups.slice(0, 2).map(g => g.dayKey));
    }
  }, [dayGroups, selectedDays.length]);

  const handleGenerateReport = async () => {
    setReportLoading(true);
    try {
      await getProgressReport(50);
    } catch (err) {
      setError(err.message || 'Cannot generate report.');
    } finally {
      setReportLoading(false);
    }
  };

  const selectedDayGroups = useMemo(
    () => dayGroups.filter((g) => selectedDays.includes(g.dayKey)),
    [dayGroups, selectedDays],
  );

  const primaryDay = selectedDayGroups[0] || null;
  const comparisonDay = selectedDayGroups[1] || null;

  const toggleDay = (dayKey) => {
    setSelectedDays((current) => {
      if (current.includes(dayKey)) {
        return current.length === 1 ? current : current.filter((k) => k !== dayKey);
      }
      const merged = [...current, dayKey];
      const order = new Map(dayGroups.map((g, i) => [g.dayKey, i]));
      return merged.sort((a, b) => (order.get(a) ?? 999) - (order.get(b) ?? 999)).slice(0, 4);
    });
  };

  if (loading) {
    return (
      <AppShell active="progress" topEyebrow="Progress">
        <div style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '24px 32px' }}>
            <Loader size={20} className="spin" />
            <span>Loading progress data...</span>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell active="progress" topEyebrow="Progress">
      <PageIntro
        eyebrow="Performance Tracking"
        title={`${user?.full_name || 'Your'} Progress`}
        subtitle="Track your interview performance over time"
      />
      {error && (
        <div className="badge badge-error" style={{ display: 'block', padding: '10px 12px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {/* Stats Grid */}
      <div className="stats-grid" style={{ marginBottom: '32px' }}>
        <div className="stat-card">
          <div className="stat-value">{summary?.total_sessions || 0}</div>
          <div className="stat-label">Total Sessions</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{(summary?.avg_overall_score || 0).toFixed(1)}</div>
          <div className="stat-label">Average Score</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{(summary?.best_overall_score || 0).toFixed(1)}</div>
          <div className="stat-label">Best Score</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: (summary?.score_improvement || 0) >= 0 ? 'var(--success)' : 'var(--error)' }}>
            {(summary?.score_improvement || 0) >= 0 ? '+' : ''}{(summary?.score_improvement || 0).toFixed(1)}
          </div>
          <div className="stat-label">Improvement</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px' }}>
        {/* Main Content */}
        <div style={{ display: 'grid', gap: '24px' }}>
          {/* Radar Chart */}
          <div className="card animate-fadeIn">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Performance Radar</h3>
                <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--text-secondary)' }}>
                  Compare selected days
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {selectedDayGroups.map((group, i) => (
                  <span key={group.dayKey} className="badge" style={{ background: `${DAY_SERIES_COLORS[i]}14`, color: DAY_SERIES_COLORS[i] }}>
                    {group.label}
                  </span>
                ))}
              </div>
            </div>
            <RadarChart
              data={metricDataFor(primaryDay || {})}
              primaryColor="var(--bg-inverse)"
              secondaryColor="var(--accent-subtle)"
              centerLabel="Score"
              centerValue={primaryDay?.overall_score || 0}
              centerValueSuffix="/10"
            />
          </div>

          {/* Recent Sessions */}
          <div className="card animate-fadeIn">
            <h3 style={{ marginBottom: '20px' }}>Recent Sessions</h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              {sessions.slice(0, 6).map((session) => (
                <div
                  key={session.session_id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px',
                    background: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-md)',
                    transition: 'transform 0.15s ease',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'translateX(4px)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'translateX(0)'}
                >
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: '4px' }}>{session.target_role || 'Interview'}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {formatDate(session.created_at)} · {session.mode === 'quick' ? 'Quick' : 'Full'} · {session.questions_asked_count || 0} questions
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{(session.overall_score || 0).toFixed(1)}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>/10</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'grid', gap: '20px' }}>
          {/* Day Selector */}
          <div className="card animate-fadeIn">
            <h4 style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Select Days to Compare
            </h4>
            <div style={{ display: 'grid', gap: '8px' }}>
              {dayGroups.slice(0, 8).map((group) => {
                const isSelected = selectedDays.includes(group.dayKey);
                return (
                  <button
                    key={group.dayKey}
                    onClick={() => toggleDay(group.dayKey)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      background: isSelected ? 'var(--bg-inverse)' : 'var(--bg-secondary)',
                      color: isSelected ? 'var(--text-inverse)' : 'var(--text-primary)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: 500,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span>{group.label}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '13px', opacity: 0.7 }}>{group.count} sessions</span>
                      <span style={{ fontWeight: 700 }}>{group.overall_score.toFixed(1)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Improvement */}
          {primaryDay && comparisonDay && (
            <div className="card animate-fadeIn">
              <h4 style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Improvement
              </h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {(() => {
                  const delta = primaryDay.overall_score - comparisonDay.overall_score;
                  const isPositive = delta >= 0;
                  return (
                    <>
                      <div style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        background: isPositive ? 'var(--success-bg)' : 'var(--error-bg)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        {isPositive ? <ArrowUpRight size={24} style={{ color: 'var(--success)' }} /> : <ArrowDownRight size={24} style={{ color: 'var(--error)' }} />}
                      </div>
                      <div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                          {isPositive ? '+' : ''}{delta.toFixed(1)}
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                          vs previous session
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="card animate-fadeIn">
            <h4 style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Quick Actions
            </h4>
            <div style={{ display: 'grid', gap: '10px' }}>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => window.location.href = '/setup'}>
                <Plus size={16} />
                <span>New Interview</span>
              </button>
              <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={handleGenerateReport} disabled={reportLoading || sessions.length < 2}>
                {reportLoading ? <Loader size={16} className="spin" /> : <FileText size={16} />}
                <span>{reportLoading ? 'Generating...' : 'Generate Report'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
