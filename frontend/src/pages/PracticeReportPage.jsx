import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle,
  Download,
  History,
  RefreshCw,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  User,
} from 'lucide-react';
import AppShell, { PageIntro } from '../components/PlainShell';
import { getPracticeReport, getSession, savePracticeReport } from '../services/api';

function scoreColor(score) {
  if (score >= 8) return 'var(--success)';
  if (score >= 6) return 'var(--warning)';
  return 'var(--error)';
}

function statusColor(status) {
  if (status === 'good') return 'var(--success)';
  if (status === 'missing') return 'var(--warning)';
  return 'var(--error)';
}

function MarkdownLite({ text }) {
  const lines = String(text || '').split('\n').filter(Boolean);
  if (!lines.length) return null;
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      {lines.map((line, idx) => {
        const match = line.match(/^\*\*(.+?)\*\*:\s*(.*)$/);
        if (!match) return <div key={idx}>{line}</div>;
        return (
          <div key={idx}>
            <strong>{match[1]}:</strong> {match[2]}
          </div>
        );
      })}
    </div>
  );
}

function AnswerBreakdown({ items = [] }) {
  if (!items.length) {
    return (
      <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-secondary)', color: 'var(--text-tertiary)' }}>
        Chưa có đủ dữ liệu để bóc tách từng câu. Hãy trả lời dài hơn với bối cảnh, hành động và kết quả.
      </div>
    );
  }
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {items.slice(0, 5).map((item, idx) => (
        <div key={`${idx}-${item.quote}`} style={{
          padding: 12,
          borderRadius: 8,
          background: 'var(--bg-secondary)',
          borderLeft: `3px solid ${statusColor(item.status)}`,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
            <strong style={{ color: statusColor(item.status), fontSize: 13 }}>{item.label || 'Nhận xét'}</strong>
            <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{item.status || 'needs_improvement'}</span>
          </div>
          {item.markdown ? (
            <MarkdownLite text={item.markdown} />
          ) : (
            <div style={{ display: 'grid', gap: 6 }}>
              <div><strong>Câu gốc:</strong> {item.quote}</div>
              <div><strong>Vấn đề:</strong> {item.reason}</div>
              {item.better_version && <div><strong>Nên nói:</strong> {item.better_version}</div>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function DetailList({ title, items = [], tone = 'neutral' }) {
  if (!items.length) return null;
  const color = tone === 'good' ? 'var(--success)' : tone === 'bad' ? 'var(--error)' : 'var(--primary-600)';
  return (
    <div>
      <div style={{ fontSize: 12, color, fontWeight: 700, marginBottom: 6 }}>{title}</div>
      <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)' }}>
        {items.map((item, idx) => <li key={idx}>{item}</li>)}
      </ul>
    </div>
  );
}

function QuestionSummary({ summary }) {
  if (!summary || Object.keys(summary).length === 0) return null;
  return (
    <div style={{ padding: 12, borderRadius: 8, background: 'rgba(59,130,246,0.08)', marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
        <strong style={{ color: 'var(--primary-600)' }}>Question-level overview</strong>
        <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{summary.answer_quality}</span>
      </div>
      <div style={{ display: 'grid', gap: 6, color: 'var(--text-secondary)' }}>
        {summary.purpose && <div><strong>Purpose:</strong> {summary.purpose}</div>}
        {summary.score_interpretation && <div><strong>Score meaning:</strong> {summary.score_interpretation}</div>}
        {summary.main_strength && <div><strong>Main strength:</strong> {summary.main_strength}</div>}
        {summary.main_gap && <div><strong>Main gap:</strong> {summary.main_gap}</div>}
        {summary.personalization_note && <div><strong>Personal note:</strong> {summary.personalization_note}</div>}
      </div>
    </div>
  );
}

function DetailedErrors({ items = [] }) {
  if (!items.length) return null;
  return (
    <div style={{ display: 'grid', gap: 10, marginBottom: 12 }}>
      <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Detailed Error Analysis</div>
      {items.slice(0, 6).map((item, idx) => (
        <div key={`${idx}-${item.error_type}`} style={{
          padding: 12,
          borderRadius: 8,
          background: 'rgba(239,68,68,0.07)',
          borderLeft: '3px solid var(--error)',
        }}>
          <div style={{ fontWeight: 700, color: 'var(--error)', marginBottom: 6 }}>{item.error_type || `Error ${idx + 1}`}</div>
          <div style={{ color: 'var(--text-secondary)', marginBottom: 5 }}><strong>Quote:</strong> {item.quote}</div>
          <div style={{ color: 'var(--text-secondary)', marginBottom: 5 }}><strong>Why it hurts:</strong> {item.why_it_hurts}</div>
          <div style={{ color: 'var(--text-secondary)', marginBottom: 5 }}><strong>How to fix:</strong> {item.how_to_fix}</div>
          {item.better_version && (
            <div style={{ color: 'var(--text-secondary)' }}><strong>Better version:</strong> {item.better_version}</div>
          )}
        </div>
      ))}
    </div>
  );
}

function ComparisonPanel({ report }) {
  const { comparison_text, score_improvement, improved_areas, regressed_areas, total_sessions_count } = report || {};
  if (!comparison_text && !score_improvement) return null;
  const isPositive = score_improvement > 0;
  const isNeutral = Math.abs(score_improvement) < 0.1;
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border-light)',
      borderRadius: 'var(--radius-xl)',
      padding: 20,
      marginBottom: 16,
      backgroundImage: 'linear-gradient(135deg, rgba(59,130,246,0.04) 0%, transparent 60%)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <History size={16} color="var(--primary-600)" />
        <strong style={{ color: 'var(--primary-600)', fontSize: 14 }}>So sánh với lần trước</strong>
        {total_sessions_count > 1 && (
          <span className="badge badge-soft" style={{ marginLeft: 'auto' }}>
            Session #{total_sessions_count}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            fontSize: 28, fontWeight: 800,
            color: isNeutral ? 'var(--text-tertiary)' : isPositive ? 'var(--success)' : 'var(--error)',
          }}>
            {isNeutral ? '~' : isPositive ? `+${score_improvement}` : score_improvement}
          </span>
          <span style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>điểm</span>
        </div>
        <p style={{ flex: 1, margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: 14 }}>
          {comparison_text}
        </p>
      </div>
      {(improved_areas?.length > 0 || regressed_areas?.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
          <div>
            {improved_areas?.length > 0 && (
              <>
                <div style={{ fontSize: 11, color: 'var(--success)', fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <TrendingUp size={11} /> Đã cải thiện
                </div>
                {improved_areas.map((a, i) => (
                  <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '4px 0', borderBottom: '1px solid var(--border-light)' }}>{a}</div>
                ))}
              </>
            )}
          </div>
          <div>
            {regressed_areas?.length > 0 && (
              <>
                <div style={{ fontSize: 11, color: 'var(--error)', fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <TrendingDown size={11} /> Cần chú ý
                </div>
                {regressed_areas.map((a, i) => (
                  <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '4px 0', borderBottom: '1px solid var(--border-light)' }}>{a}</div>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function RecurringWeaknessesPanel({ weaknesses = [] }) {
  if (!weaknesses.length) return null;
  const severityColor = { critical: 'var(--error)', moderate: 'var(--warning)', minor: 'var(--info)' };
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <AlertTriangle size={14} color="var(--warning)" />
        <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>Điểm yếu lặp lại</strong>
        <span style={{ fontSize: 11, color: 'var(--text-tertiary)', marginLeft: 'auto' }}>Cần ưu tiên khắc phục</span>
      </div>
      <div style={{ display: 'grid', gap: 8 }}>
        {weaknesses.map((w, i) => (
          <div key={i} style={{
            padding: '10px 12px',
            borderRadius: 8,
            background: 'rgba(239,68,68,0.05)',
            borderLeft: `3px solid ${severityColor[w.severity] || 'var(--warning)'}`,
            display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center',
          }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{w.weakness}</span>
            <span style={{ fontSize: 11, color: 'var(--text-tertiary)', flexShrink: 0 }}>
              x{w.frequency}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ImprovementRoadmap({ roadmap = [], average_score, questionResults = [] }) {
  if (!roadmap.length) return null;
  const priorityColors = {
    0: 'var(--error)',
    1: 'var(--warning)',
    2: 'var(--info)',
    3: 'var(--success)',
  };

  const _relatedQuestions = (focus) => {
    const focusLower = (focus || '').toLowerCase();
    if (!questionResults.length) return [];
    if (focusLower.includes('star')) {
      return questionResults.filter(q => q.gaps?.some(g => String(g).toLowerCase().includes('star')));
    }
    if (focusLower.includes('metric') || focusLower.includes('so lieu')) {
      return questionResults.filter(q => q.gaps?.some(g => String(g).toLowerCase().includes('metric') || String(g).toLowerCase().includes('so lieu')));
    }
    if (focusLower.includes('tructure') || focusLower.includes('cau truc')) {
      return questionResults.filter(q => q.gaps?.some(g => String(g).toLowerCase().includes('tructure') || String(g).toLowerCase().includes('cau truc')));
    }
    return [];
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <BookOpen size={14} color="var(--primary-600)" />
        <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>Lộ trình cải thiện</strong>
        {average_score >= 7.5 && (
          <span className="badge" style={{ marginLeft: 'auto', background: 'rgba(16,185,129,0.15)', color: 'var(--success)' }}>Sẵn sàng phỏng vấn</span>
        )}
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        {roadmap.map((item, i) => {
          const related = _relatedQuestions(item.focus);
          return (
          <div key={i} style={{
            padding: '12px 14px',
            borderRadius: 10,
            background: 'var(--bg-secondary)',
            borderLeft: `3px solid ${priorityColors[item.priority] || 'var(--primary-500)'}`,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: priorityColors[item.priority] || 'var(--primary-600)' }}>
                {item.timeline}
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{item.focus}</span>
            </div>
            <p style={{ margin: '0 0 6px 0', fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.5 }}>
              {item.drill}
            </p>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
              Metric: {item.metric}
            </div>
            {related.length > 0 && (
              <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 6 }}>
                Ap dung cho: {related.map(q => `Q${q.question_index + 1}`).join(', ')}
              </div>
            )}
          </div>
        );
        })}
      </div>
    </div>
  );
}

function CVContextPanel({ cv_summary, cv_strengths, cv_growth_areas }) {
  const hasData = (cv_summary && cv_summary.trim()) || (cv_strengths?.length > 0) || (cv_growth_areas?.length > 0);
  if (!hasData) return null;
  return (
    <div style={{
      padding: '14px 16px',
      borderRadius: 10,
      background: 'rgba(139,92,246,0.06)',
      borderLeft: '3px solid #2d8a9e',
      marginBottom: 16,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <User size={14} style={{ color: '#2d8a9e' }} />
        <strong style={{ fontSize: 13, color: '#2d8a9e' }}>CV Context</strong>
      </div>
      {cv_summary && (
        <p style={{ margin: '0 0 8px 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {cv_summary}
        </p>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--success)', fontWeight: 700, marginBottom: 4 }}>Điểm mạnh</div>
          {(cv_strengths || []).slice(0, 3).map((s, i) => (
            <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', paddingBottom: 2 }}>{s}</div>
          ))}
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--warning)', fontWeight: 700, marginBottom: 4 }}>Cần phát triển</div>
          {(cv_growth_areas || []).slice(0, 3).map((g, i) => (
            <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', paddingBottom: 2 }}>{g}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PracticeReportPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialReport = location.state?.initialReport || null;
  const [loading, setLoading] = useState(!initialReport);
  const [error, setError] = useState('');
  const [meta, setMeta] = useState(null);
  const [report, setReport] = useState(initialReport);
  const [tab, setTab] = useState('overview');

  useEffect(() => {
    if (!sessionId) return;
    let mounted = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(!initialReport);
    setError('');
    getPracticeReport(sessionId, { timeoutMs: 8000 })
      .then((practiceReport) => {
        if (!mounted) return;
        setReport(practiceReport);
        // Phase 4: Auto-save practice report to history
        savePracticeReport(sessionId).catch(() => null);
      })
      .catch((err) => {
        if (!mounted) return;
        const message = err?.message || 'Cannot load practice report.';
        if (String(message).toLowerCase().includes('not found')) {
          setError(`Không tìm thấy report cho session ${sessionId}. Session này có thể được tạo từ bản cũ trước khi fix.`);
        } else {
          setError(message);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    // Fetch meta in background so report UI can appear immediately.
    getSession(sessionId)
      .then((sessionMeta) => {
        if (!mounted) return;
        setMeta(sessionMeta);
      })
      .catch(() => {
        // For legacy/deleted sessions, report payload alone is enough for rendering.
      });
    return () => {
      mounted = false;
    };
  }, [sessionId, initialReport]);

  const quickStats = useMemo(() => ([
    { label: 'Average', value: Number(report?.average_score || 0) },
    { label: 'Answered', value: Number(report?.answered || 0) },
    { label: 'Skipped', value: Number(report?.skipped || 0) },
  ]), [report]);

  if (loading) {
    return (
      <AppShell active="interviews" topEyebrow="Practice Report">
        <div style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <RefreshCw size={18} className="spin" />
            <span>Loading practice report...</span>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell active="interviews" topEyebrow="Practice Report">
      <PageIntro
        eyebrow="Practice Results"
        title={meta?.target_role || report?.target_role || 'Practice Report'}
        subtitle={`Session ${sessionId}`}
      />

      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <button className="btn btn-secondary" onClick={() => {
          try {
            const raw = sessionStorage.getItem('lp_prac_return');
            if (raw) {
              const data = JSON.parse(raw);
              if (data && data.pathId && data.lessonId) {
                sessionStorage.removeItem('lp_prac_return');
                navigate(`/learning-paths/${data.pathId}/lesson/${data.lessonId}`);
                return;
              }
            }
          } catch {}
          navigate('/progress');
        }}>
          <ArrowLeft size={16} />
          <span>Back to Lesson</span>
        </button>
        <button className="btn btn-primary" onClick={() => window.print()}>
          <Download size={16} />
          <span>Export PDF</span>
        </button>
      </div>

      {error && (
        <div className="badge badge-error" style={{ display: 'block', padding: 12, marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-xl)',
        boxShadow: 'var(--shadow-md)',
        padding: 24,
        marginBottom: 20,
        display: 'grid',
        gridTemplateColumns: '180px 1fr',
        gap: 24,
      }}>
        <div style={{
          width: 160,
          height: 160,
          borderRadius: '50%',
          border: `10px solid ${scoreColor(Number(report?.average_score || 0))}`,
          display: 'grid',
          placeItems: 'center',
          margin: '0 auto',
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 34, fontWeight: 800 }}>{Number(report?.average_score || 0).toFixed(1)}</div>
            <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>/10</div>
          </div>
        </div>
        <div>
          <p style={{ marginTop: 4, marginBottom: 16, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {report?.overall_feedback || 'Practice completed. Review detailed feedback below.'}
          </p>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            {quickStats.map((item) => (
              <div key={item.label}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: 4 }}>
                  {item.label}
                </div>
                <div style={{ fontSize: 24, fontWeight: 700 }}>{item.value}</div>
              </div>
            ))}
            <div>
              <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: 4 }}>
                Topics
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(report?.practice_topics || []).slice(0, 6).map((topic) => (
                  <span key={topic} className="badge badge-soft">{topic}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, marginBottom: 16, background: 'var(--bg-secondary)', padding: 4, borderRadius: 12 }}>
        {[
          { id: 'overview', label: 'Tổng quan', icon: Sparkles },
          { id: 'gaps', label: 'Lỗ hổng', icon: AlertTriangle },
          { id: 'roadmap', label: 'Lộ trình', icon: BookOpen },
          { id: 'questions', label: 'Chi tiết', icon: Target },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            style={{
              flex: 1,
              padding: '10px 14px',
              borderRadius: 10,
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              background: tab === item.id ? 'var(--bg-card)' : 'transparent',
              color: tab === item.id ? 'var(--primary-600)' : 'var(--text-secondary)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
              <item.icon size={14} />
              {item.label}
            </div>
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          {/* Phase 1: Comparison with previous session */}
          <ComparisonPanel report={report} />

          {/* Within-session flow visualization */}
          {(report?.question_results || []).filter(q => q.score != null).length >= 3 && (
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 700, marginBottom: 12 }}>
                Flow cua buoi nay
              </div>
              <div style={{ display: 'flex', gap: 0, alignItems: 'center', overflowX: 'auto', paddingBottom: 4 }}>
                {(report?.question_results || []).map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: '50%',
                        background: scoreColor(Number(item.score || 0)),
                        color: 'white', fontWeight: 700, fontSize: 13,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0,
                      }}>
                        {item.score == null ? '—' : Number(item.score).toFixed(0)}
                      </div>
                      <span style={{ fontSize: 9, color: 'var(--text-tertiary)', marginTop: 3 }}>
                        Q{idx + 1}
                      </span>
                      {item.is_improved != null && idx > 0 && (
                        <span style={{ fontSize: 10, color: item.is_improved ? 'var(--success)' : 'var(--error)', marginTop: 1 }}>
                          {item.is_improved ? '↑' : '↓'}
                          {item.score_delta != null ? `${Math.abs(item.score_delta)}` : ''}
                        </span>
                      )}
                    </div>
                    {idx < (report?.question_results || []).length - 1 && (
                      <div style={{ width: 16, height: 2, background: 'var(--border)', margin: '0 2px', flexShrink: 0 }} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="card">
              <h3 style={{ marginTop: 0, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={16} color="var(--success)" /> Điểm mạnh
              </h3>
              <div style={{ display: 'grid', gap: 8 }}>
                {(report?.strengths || []).length > 0 ? (report?.strengths || []).map((item, idx) => (
                  <div key={idx} style={{ padding: 10, borderRadius: 10, background: 'rgba(16,185,129,0.08)' }}>{item}</div>
                )) : <p style={{ color: 'var(--text-tertiary)' }}>Chưa có dữ liệu.</p>}
              </div>
            </div>
            <div className="card">
              <h3 style={{ marginTop: 0, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle size={16} color="var(--primary-500)" /> Kế hoạch hành động
              </h3>
              <div style={{ display: 'grid', gap: 8 }}>
                {(report?.action_plan || []).length > 0 ? (report?.action_plan || []).map((item, idx) => (
                  <div key={idx} style={{ padding: 10, borderRadius: 10, background: 'var(--bg-secondary)' }}>
                    <strong>#{idx + 1}</strong> {item}
                  </div>
                )) : <p style={{ color: 'var(--text-tertiary)' }}>Chưa có dữ liệu.</p>}
              </div>
            </div>
          </div>

          {/* Phase 3: CV Context */}
          <CVContextPanel
            cv_summary={report?.cv_summary}
            cv_strengths={report?.cv_strengths}
            cv_growth_areas={report?.cv_growth_areas}
          />

          {/* Phase 1: Recurring Weaknesses */}
          <RecurringWeaknessesPanel weaknesses={report?.recurring_weaknesses || []} />
        </>
      )}

      {tab === 'gaps' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <RecurringWeaknessesPanel weaknesses={report?.recurring_weaknesses || []} />
          {(report?.insufficient_data_reason) && (
            <div className="card" style={{ borderLeft: '3px solid var(--warning)' }}>
              <strong>Data note:</strong> {report.insufficient_data_reason}
            </div>
          )}
          <div className="card">
            <h3 style={{ marginTop: 0, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingDown size={16} color="var(--error)" /> Điểm yếu chi tiết
            </h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {(report?.weakness_details || []).length > 0 ? (report?.weakness_details || []).map((item, idx) => (
                <div key={idx} style={{ padding: 12, borderRadius: 8, background: 'rgba(239,68,68,0.08)' }}>
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>{item.issue}</div>
                  <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}><strong>Evidence:</strong> {item.evidence}</div>
                  <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}><strong>Impact:</strong> {item.impact}</div>
                  <div style={{ color: 'var(--text-secondary)' }}><strong>Fix:</strong> {item.fix}</div>
                </div>
              )) : (report?.weaknesses || []).map((item, idx) => (
                <div key={idx} style={{ padding: 12, borderRadius: 8, background: 'rgba(239,68,68,0.08)' }}>{item}</div>
              ))}
              {!(report?.weakness_details || []).length && !(report?.weaknesses || []).length && (
                <p style={{ color: 'var(--text-tertiary)' }}>Không có dữ liệu.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'roadmap' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <ImprovementRoadmap
            roadmap={report?.improvement_roadmap || []}
            average_score={report?.average_score}
            questionResults={report?.question_results || []}
          />
          {report?.next_focus_areas?.length > 0 && (
            <div className="card">
              <h3 style={{ marginTop: 0, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Target size={16} color="var(--primary-600)" /> Khu vực cần tập trung tiếp theo
              </h3>
              <div style={{ display: 'grid', gap: 8 }}>
                {(report?.next_focus_areas || []).map((item, idx) => (
                  <div key={idx} style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%',
                      background: 'var(--gradient-primary)', color: 'white',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, fontWeight: 700, flexShrink: 0,
                    }}>
                      {idx + 1}
                    </div>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {report?.focus_suggestions?.length > 0 && (
            <div className="card">
              <h3 style={{ marginTop: 0, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={16} color="var(--warning)" /> Gợi ý tập trung
              </h3>
              <div style={{ display: 'grid', gap: 6 }}>
                {(report?.focus_suggestions || []).map((item, idx) => (
                  <div key={idx} style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '6px 0', borderBottom: '1px solid var(--border-light)' }}>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}
          {(!report?.improvement_roadmap?.length && !report?.next_focus_areas?.length && !report?.focus_suggestions?.length) && (
            <div className="card" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-tertiary)' }}>
              <BookOpen size={32} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
              <p>Chưa có đủ dữ liệu để tạo lộ trình. Hãy luyện thêm 2-3 sessions nữa.</p>
            </div>
          )}
        </div>
      )}

      {tab === 'questions' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {(report?.question_results || []).map((item, idx) => {
              const sameCat = (report?.question_results || [])
                .filter(q => q.category === item.category && q.score != null);
              const maxScore = sameCat.length > 1 ? Math.max(...sameCat.map(q => q.score)) : null;
              const isBestInSession = sameCat.length > 1 && maxScore != null && item.score === maxScore;
              return (
              <div key={`${idx}-${item.question_index}`} className="card">
              {item.from_recurring_weakness?.length > 0 && (
                <div style={{
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: 'rgba(245,158,11,0.1)',
                  borderLeft: '3px solid var(--warning)',
                  marginBottom: 10,
                  fontSize: 12,
                }}>
                  <div style={{ color: 'var(--warning)', fontWeight: 600 }}>
                    Diem yeu lap lai — can giai quyet diet diem
                  </div>
                  <div style={{ marginTop: 4, color: 'var(--text-secondary)' }}>
                    Drill: Tranh "{item.from_recurring_weakness[0]}" trong cau tra loi nay
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginBottom: 10, flexWrap: 'wrap' }}>
                <div style={{ fontWeight: 700, flex: 1 }}>
                  Cau {item.question_index + 1}: {item.question_text}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  {item.score_delta != null && (
                    <span style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: item.is_improved ? 'var(--success)' : 'var(--error)',
                    }}>
                      {item.is_improved ? `+${item.score_delta}` : `${item.score_delta}`}
                    </span>
                  )}
                  <div style={{ color: scoreColor(Number(item.score || 0)), fontWeight: 700 }}>
                    {item.score == null ? 'Bo qua' : `${Number(item.score).toFixed(1)}/10`}
                  </div>
                </div>
              </div>
              {(item.category || item.difficulty) && (
                <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
                  {item.category && <span className="badge badge-soft">{item.category}</span>}
                  {item.difficulty && <span className={`badge ${item.difficulty === 'hard' ? 'badge-error' : item.difficulty === 'medium' ? 'badge-warning' : 'badge-soft'}`}>{item.difficulty}</span>}
                  {item.phase && <span className="badge">{item.phase}</span>}
                </div>
              )}
              <div style={{ color: 'var(--text-secondary)', marginBottom: 10 }}>
                <strong>Your answer:</strong> {item.your_answer || '[empty]'}
              </div>
              <QuestionSummary summary={item.question_summary} />
              {item.personalized_feedback && (
                <div style={{ padding: 12, borderRadius: 8, background: 'rgba(16,185,129,0.08)', color: 'var(--text-secondary)', marginBottom: 12 }}>
                  <strong>Personalized feedback:</strong> {item.personalized_feedback}
                </div>
              )}
              {(item.question_contract?.evaluation_criteria || item.evaluation_criteria || item.sample_answer) && (
                <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-secondary)', marginBottom: 12 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 6 }}>What this question evaluates</div>
                  <div style={{ display: 'grid', gap: 6, color: 'var(--text-secondary)' }}>
                    {(item.question_contract?.evaluation_criteria || []).length > 0 && (
                      <div><strong>Criteria:</strong> {item.question_contract.evaluation_criteria.join(', ')}</div>
                    )}
                    {(!item.question_contract?.evaluation_criteria?.length && item.evaluation_criteria) && (
                      <div><strong>Criteria:</strong> {item.evaluation_criteria}</div>
                    )}
                    {(item.question_contract?.required_evidence || []).length > 0 && (
                      <div><strong>Needed evidence:</strong> {item.question_contract.required_evidence.join(', ')}</div>
                    )}
                    {(item.expected_answer_structure || []).length > 0 && (
                      <div><strong>Expected structure:</strong> {item.expected_answer_structure.join(' -> ')}</div>
                    )}
                    {item.sample_answer && <div><strong>Strong outline:</strong> {item.sample_answer}</div>}
                    {item.coach_notes && <div><strong>Coach note:</strong> {item.coach_notes}</div>}
                  </div>
                </div>
              )}
              {(item.score_breakdown || []).length > 0 && (
                <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Score Evidence</div>
                  {(item.score_breakdown || []).map((dim, i) => (
                    <div key={`${dim.name}-${i}`} style={{ display: 'grid', gridTemplateColumns: '140px 56px 1fr', gap: 10, alignItems: 'start', fontSize: 13 }}>
                      <strong>{dim.name}</strong>
                      <span style={{ color: scoreColor(Number(dim.score || 0)), fontWeight: 700 }}>{Number(dim.score || 0).toFixed(1)}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>{dim.evidence || 'No evidence recorded.'}</span>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 8 }}>Answer Breakdown</div>
                <AnswerBreakdown items={item.answer_breakdown || []} />
              </div>
              <DetailedErrors items={item.detailed_errors || []} />
              {item.improved_answer && (
                <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-secondary)', color: 'var(--text-secondary)', marginBottom: 12 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 6 }}>Improved Answer</div>
                  {item.improved_answer}
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <DetailList title="Nên nói như này" items={item.say_like_this || item.followup_prompts || []} tone="good" />
                <DetailList title="Không nên nói như này" items={(item.avoid_saying || []).length ? item.avoid_saying : (item.bad_answer_patterns || [])} tone="bad" />
              </div>
              {item.action_item && (
                <div style={{ padding: 12, borderRadius: 8, background: 'rgba(16,185,129,0.08)', color: 'var(--text-secondary)', marginBottom: 12 }}>
                  <strong>Next drill:</strong> {item.action_item}
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 6 }}>Strengths</div>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {(item.strengths || []).map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 6 }}>Gaps</div>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {(item.gaps || []).map((g, i) => <li key={i}>{g}</li>)}
                  </ul>
                </div>
              </div>
              {isBestInSession && (
                <div style={{
                  marginTop: 8,
                  padding: '4px 10px',
                  borderRadius: 99,
                  background: 'rgba(16,185,129,0.15)',
                  color: 'var(--success)',
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'inline-block',
                }}>
                  Cao nhat session cho {item.category}
                </div>
              )}
            </div>
          );
        })}
        </div>
      )}
    </AppShell>
  );
}
