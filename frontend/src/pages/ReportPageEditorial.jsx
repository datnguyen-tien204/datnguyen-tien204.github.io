import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  CheckCircle,
  Download,
  FileText,
  History,
  RefreshCw,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  User,
  Zap,
} from 'lucide-react';
import { getCVSummary, getReport, getSession, saveProgressReport } from '../services/api';
import AppShell, { PageIntro } from '../components/PlainShell';
import RadarChart from '../components/RadarChart';

function SectionCard({ title, children, icon: Icon, badge, accentColor }) {
  return (
    <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
      {accentColor && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '3px',
          background: accentColor, borderRadius: '12px 12px 0 0',
        }} />
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', marginTop: accentColor ? '8px' : '0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {Icon && <Icon size={18} style={{ color: 'var(--text-tertiary)' }} />}
          <h3 style={{ margin: 0 }}>{title}</h3>
        </div>
        {badge && <span className="badge">{badge}</span>}
      </div>
      {children}
    </div>
  );
}

function ScoreBar({ label, score, max = 10, color }) {
  const safeScore = Number(score || 0);
  const pct = Math.round((safeScore / max) * 100);
  const isGood = pct >= 70;
  const barColor = color || (isGood ? 'var(--success)' : pct >= 50 ? 'var(--warning)' : 'var(--error)');
  return (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{label}</span>
        <span style={{ fontSize: '13px', fontWeight: 700, color: barColor }}>{safeScore.toFixed(1)}<span style={{ fontSize: '11px', fontWeight: 400 }}>/{max}</span></span>
      </div>
      <div style={{ height: '6px', background: 'var(--bg-secondary)', borderRadius: '99px', overflow: 'hidden' }}>
        <div style={{
          width: `${pct}%`, height: '100%',
          background: barColor, borderRadius: '99px',
          transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)',
        }} />
      </div>
    </div>
  );
}

function GapCard({ gap }) {
  const colorMap = {
    no_result: 'var(--warning)',
    vague_action: 'var(--warning)',
    no_ownership: 'var(--warning)',
    no_metrics: 'var(--error)',
    no_star: 'var(--error)',
    generic_answer: 'var(--error)',
    off_topic: 'var(--error)',
    filler_language: 'var(--info)',
    no_challenge: 'var(--info)',
    no_learning: 'var(--info)',
  };
  const accentColor = colorMap[gap.name] || 'var(--warning)';
  const labels = {
    no_result: 'Thiếu kết quả',
    vague_action: 'Hành động mơ hồ',
    no_ownership: 'Thiếu ownership',
    no_metrics: 'Thiếu số liệu',
    no_star: 'Thiếu cấu trúc STAR',
    generic_answer: 'Câu trả lời chung chung',
    off_topic: 'Lạc đề',
    filler_language: 'Từ đệm nhiều',
    no_challenge: 'Thiếu thách thức',
    no_learning: 'Thiếu bài học',
    no_situation: 'Thiếu bối cảnh',
    no_task: 'Thiếu nhiệm vụ',
    no_action: 'Thiếu hành động',
    weak_conclusion: 'Kết luận yếu',
    contradiction: 'Mâu thuẫn',
    general: 'Điểm yếu chung',
  };
  return (
    <div style={{
      padding: '14px 16px',
      background: 'var(--bg-secondary)',
      borderRadius: 'var(--radius-md)',
      borderLeft: `3px solid ${accentColor}`,
      marginBottom: '10px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
        <span style={{
          fontSize: '11px', fontWeight: 700, padding: '2px 8px',
          borderRadius: '99px', background: `${accentColor}22`, color: accentColor,
        }}>
          {labels[gap.name] || gap.name || 'Lỗ hổng'}
        </span>
      </div>
      <p style={{ fontSize: '13px', color: 'var(--text-primary)', margin: '0 0 8px 0', lineHeight: 1.5 }}>
        {gap.description}
      </p>
      {gap.example && (
        <div style={{
          fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic',
          padding: '6px 10px', background: 'var(--bg-primary)', borderRadius: '6px', marginBottom: gap.fix ? '8px' : '0',
          borderLeft: '2px solid var(--border-medium)',
        }}>
          &ldquo;{gap.example}&rdquo;
        </div>
      )}
      {gap.fix && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', marginTop: '8px' }}>
          <Zap size={12} style={{ color: 'var(--success)', marginTop: '2px', flexShrink: 0 }} />
          <span style={{ fontSize: '12px', color: 'var(--success)', lineHeight: 1.4 }}>{gap.fix}</span>
        </div>
      )}
    </div>
  );
}

function LLMQualityPanel({ assessment }) {
  if (!assessment) return null;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
      <ScoreBar label="Kiến thức chuyên môn" score={assessment.model_knowledge} color="var(--primary-500)" />
      <ScoreBar label="Cách diễn đạt" score={assessment.model_articulation} color="var(--secondary-500)" />
      <ScoreBar label="Sự tự tin" score={assessment.model_confidence} color="var(--accent-500)" />
      <ScoreBar label="Chiều sâu phân tích" score={assessment.model_depth} color="var(--success)" />
    </div>
  );
}

function OverallScoreRing({ score }) {
  const radius = 56;
  const circ = 2 * Math.PI * radius;
  const dash = circ - (score / 10) * circ;
  const color = score >= 7.5 ? 'var(--success)' : score >= 5 ? 'var(--warning)' : 'var(--error)';
  return (
    <div style={{ position: 'relative', width: '140px', height: '140px', flexShrink: 0 }}>
      <svg width="140" height="140" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--bg-secondary)" strokeWidth="10" />
        <circle
          cx="70" cy="70" r={radius} fill="none"
          stroke={color} strokeWidth="10"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1s cubic-bezier(0.4,0,0.2,1)' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: '2.2rem', fontWeight: 800, fontFamily: 'var(--font-display)', color }}>
          {score.toFixed(1)}
        </span>
        <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '-2px' }}>/10</span>
      </div>
    </div>
  );
}

function TrendIndicator({ value }) {
  if (value === undefined || value === null) return null;
  const isPositive = value > 0;
  const isNeutral = value === 0;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '3px',
      fontSize: '12px', fontWeight: 600,
      color: isNeutral ? 'var(--text-tertiary)' : isPositive ? 'var(--success)' : 'var(--error)',
    }}>
      {isPositive ? <TrendingUp size={12} /> : isNeutral ? '' : <TrendingDown size={12} />}
      {isPositive ? '+' : ''}{value.toFixed(1)}
    </span>
  );
}

function ProgressHistoryPanel({ report }) {
  const { total_sessions_count, is_first_session, score_improvement, comparison_text, recurring_weaknesses, next_focus_areas } = report || {};
  if (is_first_session || total_sessions_count === undefined) return null;
  return (
    <div style={{
      padding: '16px 20px',
      borderRadius: 'var(--radius-lg)',
      background: 'rgba(59,130,246,0.04)',
      border: '1px solid var(--border-light)',
      marginBottom: '16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <History size={14} style={{ color: 'var(--primary-600)' }} />
        <strong style={{ fontSize: 13, color: 'var(--primary-600)' }}>Tiến độ dài hạn</strong>
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-tertiary)' }}>
          Session #{total_sessions_count}
        </span>
      </div>
      {comparison_text && (
        <p style={{ margin: '0 0 10px 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {comparison_text}
        </p>
      )}
      {score_improvement !== undefined && score_improvement !== 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Cải thiện:</span>
          <TrendIndicator value={score_improvement} />
        </div>
      )}
      {recurring_weaknesses?.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 11, color: 'var(--warning)', fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
            <AlertTriangle size={11} /> Điểm yếu lặp lại
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {recurring_weaknesses.slice(0, 4).map((w, i) => (
              <span key={i} style={{
                fontSize: 11, padding: '2px 8px', borderRadius: '99px',
                background: 'rgba(239,68,68,0.08)', color: 'var(--error)',
              }}>
                {w.weakness} (x{w.frequency})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CVContextReportPanel({ cv_summary, cv_strengths, cv_growth_areas }) {
  const hasData = (cv_summary && cv_summary.trim()) || (cv_strengths?.length > 0) || (cv_growth_areas?.length > 0);
  if (!hasData) return null;
  return (
    <div style={{
      padding: '14px 16px',
      borderRadius: 'var(--radius-md)',
      background: 'rgba(139,92,246,0.06)',
      borderLeft: '3px solid #2d8a9e',
      marginBottom: '16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <User size={14} style={{ color: '#2d8a9e' }} />
        <strong style={{ fontSize: 13, color: '#2d8a9e' }}>Hồ sơ ứng viên (CV)</strong>
      </div>
      {cv_summary && (
        <p style={{ margin: '0 0 8px 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {cv_summary}
        </p>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--success)', fontWeight: 700, marginBottom: 4 }}>Điểm mạnh từ CV</div>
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

export default function ReportPageEditorial() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [cv, setCV] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    let active = true;
    Promise.all([
      getReport(sessionId).catch(() => null),
      getCVSummary(sessionId).catch(() => null),
      getSession(sessionId).catch(() => null),
    ])
      .then(([rep, cvSum, session]) => {
        if (!active) return;
        setReport(rep);
        setCV(cvSum);
        setMeta(session);
        setLoading(false);
        if (rep) saveProgressReport(rep).catch(() => null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Cannot load report.');
        setLoading(false);
      });
    return () => { active = false; };
  }, [sessionId]);

  const overall = Number(report?.overall_score || 0);
  const lqm = report?.llm_quality_assessment;
  const weaknessDetails = report?.weakness_details || [];
  const strengths = report?.strengths || [];
  const actionPlan = report?.action_plan || [];
  const dimensions = useMemo(() => report?.dimensions || [], [report?.dimensions]);
  const radarData = useMemo(() => {
    if (dimensions.length) {
      return dimensions.map((item) => ({
        label: item.name,
        value: Number(item.score || 0),
      }));
    }
    return [
      { label: 'Communication', value: Number((cv?.avg_gaze_score ?? 0) * 10) },
      { label: 'STAR Method', value: Number(report?.star_avg_score ?? 0) },
      { label: 'Content', value: Number(report?.nlp_avg_score ?? 0) },
    ];
  }, [cv, report, dimensions]);

  if (loading) {
    return (
      <AppShell active="progress" topEyebrow="Report">
        <div style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '24px 32px' }}>
            <RefreshCw size={20} className="spin" />
            <span>Generating interview report...</span>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell active="progress" topEyebrow="Report">
      <PageIntro
        eyebrow="Interview Results"
        title={meta?.target_role || 'Interview Report'}
        subtitle={`Session with ${meta?.candidate_name || 'Candidate'} — ${report?.session_duration_min || 'N/A'} min`}
      />

      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/progress')}>
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>
        <button className="btn btn-primary" onClick={() => window.print()}>
          <Download size={16} />
          <span>Export PDF</span>
        </button>
      </div>

      {error && <div className="badge badge-error" style={{ padding: '12px', marginBottom: '16px', display: 'block' }}>{error}</div>}

      {/* Hero: Overall Score + Quick Stats */}
      <div style={{
        background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)', padding: '32px',
        border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-md)',
        marginBottom: '24px', display: 'flex', gap: '40px', alignItems: 'center',
        flexWrap: 'wrap',
      }}>
        <OverallScoreRing score={overall} />
        <div style={{ flex: 1, minWidth: '200px' }}>
          <p style={{
            fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.6,
            fontStyle: overall >= 7 ? 'normal' : overall >= 5 ? 'normal' : 'normal',
          }}>
            {report?.overall_feedback || 'Interview completed. Review the detailed feedback below.'}
          </p>
          <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
                Duration
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                {report?.session_duration_min || 0}<span style={{ fontSize: '13px', fontWeight: 400, color: 'var(--text-tertiary)' }}> min</span>
              </div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
                Questions
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                {report?.total_questions_asked || meta?.questions_asked_count || 0}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
                Phases
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                {(report?.phases_completed || []).length} / 4
              </div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
                Phases
              </div>
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '2px' }}>
                {['warmup', 'behavioral', 'deep', 'closing'].map(p => {
                  const done = (report?.phases_completed || []).includes(p);
                  return (
                    <span key={p} style={{
                      fontSize: '11px', padding: '2px 8px', borderRadius: '99px', fontWeight: 600,
                      background: done ? 'rgba(16,185,129,0.15)' : 'var(--bg-secondary)',
                      color: done ? 'var(--success)' : 'var(--text-tertiary)',
                      textTransform: 'capitalize',
                    }}>
                      {p}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Phase 3: CV Context + Phase 1: Progress */}
      <CVContextReportPanel
        cv_summary={report?.cv_summary || cv?.summary}
        cv_strengths={report?.cv_strengths || cv?.cv_strengths}
        cv_growth_areas={report?.cv_growth_areas || cv?.cv_growth_areas}
      />

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: 'var(--bg-secondary)', padding: '4px', borderRadius: 'var(--radius-lg)' }}>
        {[
          { key: 'overview', label: 'Tổng quan', icon: Sparkles },
          { key: 'gaps', label: 'Lỗ hổng', icon: AlertTriangle },
          { key: 'llm', label: 'LLM Quality', icon: Brain },
          { key: 'dims', label: 'Chiều đánh giá', icon: Target },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              flex: 1, padding: '10px 16px', borderRadius: 'var(--radius-md)',
              border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
              background: activeTab === tab.key ? 'var(--bg-card)' : 'transparent',
              color: activeTab === tab.key ? 'var(--primary-600)' : 'var(--text-secondary)',
              boxShadow: activeTab === tab.key ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Overview */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
          <div style={{ display: 'grid', gap: '20px' }}>
            {/* Phase 1: Progress History */}
            <ProgressHistoryPanel report={report} />

            <SectionCard title="Performance Overview" icon={Sparkles} accentColor="var(--primary-500)">
              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: '32px', alignItems: 'center' }}>
                <RadarChart
                  data={radarData}
                  primaryColor="var(--bg-inverse)"
                  secondaryColor="var(--accent-subtle)"
                  centerLabel="Score"
                  centerValue={overall}
                  centerValueSuffix="/10"
                />
                <div>
                  {dimensions.slice(0, 4).map((dim, idx) => (
                    <ScoreBar key={dim.name || `dimension-${idx}`} label={dim.name || 'Dimension'} score={dim.score} />
                  ))}
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Key Strengths" icon={TrendingUp} badge={strengths.length} accentColor="var(--success)">
              <div style={{ display: 'grid', gap: '10px' }}>
                {strengths.length > 0 ? strengths.slice(0, 3).map((item, i) => (
                  <div key={i} style={{
                    display: 'flex', gap: '12px', padding: '12px 14px',
                    background: 'rgba(16,185,129,0.08)', borderRadius: 'var(--radius-sm)',
                    borderLeft: '3px solid var(--success)',
                  }}>
                    <TrendingUp size={16} style={{ color: 'var(--success)', flexShrink: 0, marginTop: '2px' }} />
                    <span style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{item}</span>
                  </div>
                )) : (
                  <p style={{ fontSize: '14px', color: 'var(--text-tertiary)', textAlign: 'center', padding: '16px' }}>
                    No strengths identified yet.
                  </p>
                )}
              </div>
            </SectionCard>
          </div>

          <div style={{ display: 'grid', gap: '20px' }}>
            <SectionCard title="Action Plan" icon={CheckCircle} badge="3 steps" accentColor="var(--primary-500)">
              <div style={{ display: 'grid', gap: '12px' }}>
                {actionPlan.slice(0, 3).map((item, i) => (
                  <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    <div style={{
                      width: '26px', height: '26px', borderRadius: '50%',
                      background: 'var(--gradient-primary)', color: 'var(--text-inverse)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '12px', fontWeight: 700, flexShrink: 0,
                    }}>
                      {i + 1}
                    </div>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', paddingTop: '5px', lineHeight: 1.5 }}>
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Quick Summary" icon={Target}>
              <div style={{ display: 'grid', gap: '8px' }}>
                <ScoreBar label="NLP Avg Score" score={report?.nlp_avg_score || 0} color="var(--info)" />
                <ScoreBar label="STAR Avg Score" score={report?.star_avg_score || 0} color="var(--secondary-500)" />
                {lqm && (
                  <ScoreBar label="LLM Quality" score={lqm.overall_score} color="var(--primary-500)" />
                )}
              </div>
            </SectionCard>
          </div>
        </div>
      )}

      {/* Tab: Gaps */}
      {activeTab === 'gaps' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
          <SectionCard
            title="Lỗ Hổng Chi Tiết"
            icon={AlertTriangle}
            badge={weaknessDetails.length || '0'}
            accentColor="var(--warning)"
          >
            {weaknessDetails.length > 0 ? (
              weaknessDetails.map((gap, i) => (
                <GapCard key={i} gap={gap} />
              ))
            ) : (
              <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-tertiary)' }}>
                <AlertTriangle size={32} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                <p style={{ fontSize: '14px' }}>Không có lỗ hổng nghiêm trọng được phát hiện.</p>
              </div>
            )}
          </SectionCard>

          <div style={{ display: 'grid', gap: '20px' }}>
            <SectionCard title="Weaknesses Summary" icon={TrendingDown} badge={(report?.weaknesses || []).length} accentColor="var(--error)">
              <div style={{ display: 'grid', gap: '8px' }}>
                {(report?.weaknesses || []).slice(0, 3).map((item, i) => (
                  <div key={i} style={{
                    display: 'flex', gap: '10px', padding: '10px 12px',
                    background: 'rgba(239,68,68,0.06)', borderRadius: 'var(--radius-sm)',
                    borderLeft: '3px solid var(--error)',
                  }}>
                    <TrendingDown size={14} style={{ color: 'var(--error)', flexShrink: 0, marginTop: '1px' }} />
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{item}</span>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Fix Priority" icon={Zap} accentColor="var(--success)">
              <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginBottom: '12px' }}>
                Ưu tiên khắc phục từ trên xuống dưới:
              </p>
              {actionPlan.slice(0, 3).map((item, i) => (
                <div key={i} style={{
                  display: 'flex', gap: '10px', alignItems: 'flex-start',
                  padding: '10px', marginBottom: '8px',
                  background: 'rgba(16,185,129,0.06)', borderRadius: 'var(--radius-sm)',
                }}>
                  <span style={{
                    width: '20px', height: '20px', borderRadius: '50%', background: 'var(--gradient-success)',
                    color: 'white', fontSize: '11px', fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    {i + 1}
                  </span>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{item}</span>
                </div>
              ))}
            </SectionCard>
          </div>
        </div>
      )}

      {/* Tab: LLM Quality */}
      {activeTab === 'llm' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
          <div style={{ display: 'grid', gap: '20px' }}>
            <SectionCard title="LLM Quality Assessment" icon={Brain} accentColor="var(--primary-500)">
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.6 }}>
                Đánh giá kỹ năng trình bày và ứng xử trong buổi phỏng vấn của ứng viên.
              </p>
              <LLMQualityPanel assessment={lqm} />
              {lqm && (
                <div style={{
                  marginTop: '20px', padding: '14px 16px',
                  background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)',
                }}>
                  {lqm.strength_notes && (
                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--success)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
                        LLM Strengths
                      </div>
                      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                        {lqm.strength_notes}
                      </p>
                    </div>
                  )}
                  {lqm.gap_notes && (
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--warning)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
                        LLM Areas to Improve
                      </div>
                      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                        {lqm.gap_notes}
                      </p>
                    </div>
                  )}
                </div>
              )}
              {!lqm && (
                <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-tertiary)' }}>
                  <Brain size={32} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                  <p style={{ fontSize: '14px' }}>LLM quality assessment not available.</p>
                </div>
              )}
            </SectionCard>

            <SectionCard title="Dimension Scores" icon={Target} accentColor="var(--secondary-500)">
              {dimensions.map((dim, idx) => (
                <ScoreBar key={dim.name || `dimension-score-${idx}`} label={dim.name || 'Dimension'} score={dim.score} />
              ))}
            </SectionCard>
          </div>

          <div style={{ display: 'grid', gap: '20px' }}>
            <SectionCard title="Overall LLM Score" icon={Zap} accentColor="var(--primary-500)">
              <div style={{ textAlign: 'center', padding: '8px 0' }}>
                <OverallScoreRing score={lqm?.overall_score || overall} />
                <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '8px' }}>
                  Kỹ năng phỏng vấn
                </p>
              </div>
            </SectionCard>

            <SectionCard title="All Dimension Feedback" icon={Target}>
              <div style={{ display: 'grid', gap: '10px' }}>
                {dimensions.map((dim, idx) => {
                  const safeDimScore = Number(dim.score || 0);
                  return (
                  <div key={dim.name || `dimension-feedback-${idx}`} style={{
                    padding: '10px 12px', background: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-sm)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600 }}>{dim.name || 'Dimension'}</span>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: safeDimScore >= 7 ? 'var(--success)' : safeDimScore >= 5 ? 'var(--warning)' : 'var(--error)' }}>
                        {safeDimScore.toFixed(1)}/10
                      </span>
                    </div>
                    {dim.feedback && (
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                        {dim.feedback}
                      </p>
                    )}
                  </div>
                );
                })}
              </div>
            </SectionCard>
          </div>
        </div>
      )}

      {/* Tab: Dimensions */}
      {activeTab === 'dims' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
            {dimensions.map((dim, idx) => {
              const safeDimScore = Number(dim.score || 0);
              return (
              <SectionCard
                key={dim.name || `dimension-card-${idx}`}
                title={dim.name || 'Dimension'}
                icon={Target}
                accentColor={
                  safeDimScore >= 7 ? 'var(--success)' :
                  safeDimScore >= 5 ? 'var(--warning)' : 'var(--error)'
                }
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <span style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: safeDimScore >= 7 ? 'var(--success)' : safeDimScore >= 5 ? 'var(--warning)' : 'var(--error)' }}>
                    {safeDimScore.toFixed(1)}
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>/10</span>
                </div>
                <div style={{ height: '4px', background: 'var(--bg-secondary)', borderRadius: '99px', overflow: 'hidden', marginBottom: '12px' }}>
                  <div style={{
                    width: `${safeDimScore * 10}%`, height: '100%',
                    background: safeDimScore >= 7 ? 'var(--success)' : safeDimScore >= 5 ? 'var(--warning)' : 'var(--error)',
                    borderRadius: '99px',
                  }} />
                </div>
                {dim.feedback && (
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
                    {dim.feedback}
                  </p>
                )}
                {!dim.feedback && (
                  <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', margin: 0, fontStyle: 'italic' }}>
                    No detailed feedback for this dimension.
                  </p>
                )}
              </SectionCard>
            );
            })}
          </div>
        </div>
      )}

      {/* CTA */}
      <div style={{
        background: 'var(--gradient-primary)', borderRadius: 'var(--radius-xl)',
        padding: '28px 32px', marginTop: '32px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap',
        gap: '16px',
      }}>
        <div>
          <h3 style={{ margin: 0, marginBottom: '4px', color: 'white', fontFamily: 'var(--font-display)' }}>
            Ready for another session?
          </h3>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.75)', fontSize: '14px' }}>
            Practice makes perfect. Start a new interview session.
          </p>
        </div>
        <button
          className="btn btn-success btn-lg"
          onClick={() => navigate('/setup')}
          style={{ boxShadow: '0 4px 20px rgba(16,185,129,0.4)' }}
        >
          <FileText size={18} />
          <span>Start New Interview</span>
        </button>
      </div>
    </AppShell>
  );
}
