import { useState } from 'react';
import {
  AlertTriangle,
  History,
  TrendingDown,
  TrendingUp,
  BookOpen,
  Printer,
  CheckCircle2,
} from 'lucide-react';

const scoreColor = (s) =>
  s >= 7.5 ? 'var(--success)' : s >= 5 ? 'var(--warning)' : 'var(--error)';

function ScoreRing({ score }) {
  const color = scoreColor(score);
  return (
    <div style={{
      width: 120, height: 120, borderRadius: '50%',
      background: '#fff',
      boxShadow: `0 0 0 8px color-mix(in oklab, ${color} 15%, transparent), 0 10px 25px -5px color-mix(in oklab, ${color} 30%, transparent)`,
      border: `6px solid ${color}`,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
      transition: 'transform 0.3s ease'
    }}>
      <span style={{ fontSize: 32, fontWeight: 900, color, letterSpacing: '-0.02em' }}>{score.toFixed(1)}</span>
      <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 700 }}>/ 10</span>
    </div>
  );
}

function ScoreBar({ label, score }) {
  const color = scoreColor(score);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
        <span style={{ fontSize: 13, fontWeight: 700, color }}>{score.toFixed(1)}</span>
      </div>
      <div style={{ height: 6, background: 'var(--bg-secondary)', borderRadius: 99 }}>
        <div style={{ width: `${score * 10}%`, height: '100%', background: color, borderRadius: 99 }} />
      </div>
    </div>
  );
}

function MarkdownLite({ text }) {
  if (!text) return null;
  
  // Simple regex to handle **bold** and newlines
  const parts = String(text).split(/(\*\*.*?\*\*|\n)/g);
  
  return (
    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
      {parts.map((part, i) => {
        if (part === '\n') return <br key={i} />;
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} style={{ color: 'var(--text-primary)' }}>{part.slice(2, -2)}</strong>;
        }
        return part;
      })}
    </div>
  );
}

function AnswerBreakdown({ items = [] }) {
  if (!items.length) return (
    <div style={{ padding: 12, borderRadius: 8, background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontSize: 12, border: '1px solid var(--border-light)' }}>
      Chưa có đủ dữ liệu để bóc tách.
    </div>
  );
  
  const getTheme = (s) => {
    if (s === 'good' || s === 'Điểm tốt') return { color: 'var(--success)', bg: 'color-mix(in oklab, var(--success) 8%, white)', border: 'color-mix(in oklab, var(--success) 20%, white)', label: '✓ Điểm tốt' };
    return { color: 'var(--error)', bg: 'color-mix(in oklab, var(--error) 8%, white)', border: 'color-mix(in oklab, var(--error) 20%, white)', label: '⚠ Cần sửa' };
  };

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {items.map((item, idx) => {
        const theme = getTheme(item.status);
        return (
          <div key={idx} style={{
            padding: 14, borderRadius: 16, background: theme.bg,
            border: `1px solid ${theme.border}`,
            borderLeft: `5px solid ${theme.color}`,
          }}>
            <div style={{ marginBottom: 6 }}>
              <strong style={{ color: theme.color, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.02em' }}>{theme.label}</strong>
            </div>
            {item.markdown ? (
              <MarkdownLite text={item.markdown} />
            ) : (
              <div style={{ display: 'grid', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
                {item.quote && <div><strong style={{ color: 'var(--text-primary)' }}>Câu gốc:</strong> "{item.quote}"</div>}
                {item.reason && <div><strong style={{ color: 'var(--error)' }}>Vấn đề:</strong> {item.reason}</div>}
                {item.better_version && <div><strong style={{ color: 'var(--success)' }}>Nên nói:</strong> {item.better_version}</div>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function DetailList({ title, items = [], tone = 'neutral' }) {
  if (!items.length) return null;
  const color = tone === 'good' ? 'var(--success)' : tone === 'bad' ? 'var(--error)' : 'var(--ocean)';
  return (
    <div>
      <div style={{ fontSize: 11, color, fontWeight: 800, marginBottom: 6, textTransform: 'uppercase' }}>{title}</div>
      <ul style={{ margin: 0, paddingLeft: 16, color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.5 }}>
        {items.map((item, idx) => <li key={idx} style={{ marginBottom: 4 }}>{item}</li>)}
      </ul>
    </div>
  );
}

function DetailedErrors({ items = [] }) {
  if (!items.length) return null;
  
  const errorMap = {
    'generic_answer': 'Câu trả lời chung chung',
    'no_star': 'Không theo cấu trúc STAR',
    'vague_action': 'Hành động chưa rõ ràng',
    'no_ownership': 'Thiếu tính chủ động/trách nhiệm',
    'missing_evidence': 'Thiếu dẫn chứng thực tế',
    'poor_communication': 'Kỹ năng diễn đạt hạn chế',
    'filler_words': 'Sử dụng nhiều từ đệm',
    'lack_of_detail': 'Thiếu chi tiết cụ thể',
    'irrelevant_info': 'Thông tin không liên quan',
  };

  return (
    <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
      {items.slice(0, 4).map((item, idx) => (
        <div key={idx} style={{
          padding: 12, borderRadius: 12,
          background: 'color-mix(in oklab, var(--error) 4%, white)', border: '1px solid color-mix(in oklab, var(--error) 12%, white)',
          borderLeft: '4px solid var(--error)',
        }}>
          <div style={{ fontWeight: 800, color: 'var(--error)', marginBottom: 4, fontSize: 12, textTransform: 'uppercase' }}>
            {errorMap[item.error_type] || item.error_type}
          </div>
          <MarkdownLite text={item.how_to_fix} />
        </div>
      ))}
    </div>
  );
}

function QuestionSummaryBox({ summary }) {
  if (!summary || !Object.keys(summary).length) return null;
  return (
    <div style={{ padding: 12, borderRadius: 12, background: 'rgba(99,102,241,0.04)', marginBottom: 16, border: '1px solid rgba(99,102,241,0.08)' }}>
      <div style={{ display: 'grid', gap: 6, fontSize: 13, color: '#475569' }}>
        {summary.purpose && <div><strong style={{ color: 'var(--ocean)' }}>Mục đích:</strong> {summary.purpose}</div>}
        {summary.main_gap && <div><strong style={{ color: 'var(--ocean)' }}>Lỗ hổng chính:</strong> {summary.main_gap}</div>}
      </div>
    </div>
  );
}

export default function ZenReportViewer({ report, session }) {
  const [activeTab, setActiveTab] = useState('overview');

  if (!report) return null;

  const overall = Number(report.overall_score || 0);
  const totalQ = report.total_questions_asked || 0;
  const durationMin = report.session_duration_min || 0;
  const phases = report.phases_completed || [];
  const dimensions = report.dimensions || [];
  const strengths = report.strengths || [];
  const weaknesses = report.weaknesses || [];
  const actionPlan = report.action_plan || [];
  const questionFeedback = report.question_feedback || report.per_question_deep_dive || [];
  const weaknessDetails = report.weakness_details || [];

  const tabs = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'questions', label: `Chi tiết câu hỏi` },
    { id: 'feedback', label: 'Lộ trình & Hành động' },
  ];

  return (
    <div style={{ 
      background: 'var(--bg-card)', color: 'var(--text-primary)',
      borderRadius: 32, overflow: 'hidden',
      border: '1px solid var(--border-light)',
      boxShadow: 'var(--shadow-elevated)',
      width: '100%',
      maxWidth: 1000,
      margin: '0 auto',
      position: 'relative'
    }} className="zen-report-container">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .zen-report-container { 
            box-shadow: none !important; 
            border: none !important; 
            max-width: 100% !important; 
            margin: 0 !important;
            border-radius: 0 !important;
          }
          .report-content { 
            max-height: none !important; 
            overflow: visible !important; 
          }
          .tab-content { display: block !important; margin-bottom: 40px; }
          .print-header { margin-bottom: 30px; }
          .print-section-title { 
            font-size: 24px; 
            font-weight: 800; 
            margin: 40px 0 20px; 
            padding-bottom: 10px;
            border-bottom: 2px solid var(--ocean);
            display: block !important;
          }
          body { background: white !important; }
        }
        .print-section-title { display: none; }
      `}</style>
      
      <div style={{ padding: '32px' }}>
        {/* Modern Header */}
        <div style={{ 
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', 
          marginBottom: 32, borderBottom: '1px solid var(--border-light)', paddingBottom: 24 
        }} className="print-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <div style={{ padding: '6px 12px', background: 'var(--bg-secondary)', color: 'var(--ocean)', borderRadius: 8, fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Zen Interview Session
              </div>
              <span style={{ color: 'var(--text-tertiary)', fontSize: 13, fontWeight: 500 }}>
                {new Date(report.created_at).toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: 28, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              {session?.target_role || 'Phỏng vấn thử'}
            </h2>
          </div>

          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ textAlign: 'right', padding: '0 16px', borderRight: '1px solid var(--border-light)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Thời lượng</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>{Math.round(durationMin)} <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>phút</span></div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Số câu hỏi</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>{totalQ} <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>câu</span></div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 24, background: 'var(--bg-secondary)', padding: 6, borderRadius: 18, border: '1px solid var(--border-light)' }} className="no-print">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
              flex: 1, padding: '12px 20px', borderRadius: 14, border: 'none', cursor: 'pointer',
              fontWeight: 800, fontSize: 14,
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              background: activeTab === t.id ? 'var(--bg-primary)' : 'transparent',
              color: activeTab === t.id ? 'var(--ocean)' : 'var(--text-secondary)',
              boxShadow: activeTab === t.id ? 'var(--shadow-soft)' : 'none'
            }}>{t.label}</button>
          ))}
        </div>

        {/* Content */}
        <div style={{ maxHeight: '75vh', overflowY: 'auto', paddingRight: 12, paddingBottom: 20 }} className="report-content">
          <div className="print-section-title">I. Tổng quan kết quả</div>
          {(activeTab === 'overview' || typeof window !== 'undefined' && window.matchMedia && window.matchMedia('print').matches) && (
            <div style={{ display: 'grid', gap: 28 }} className="tab-content">
              {/* Overall Score & Feedback */}
              <div style={{
                background: 'var(--gradient-deep)',
                borderRadius: 28, padding: '32px 40px', display: 'flex', gap: 40, alignItems: 'center',
                color: 'var(--text-inverse)', boxShadow: 'var(--shadow-elevated)',
                position: 'relative', overflow: 'hidden'
              }}>
                <div style={{ position: 'absolute', top: 0, right: 0, width: '40%', height: '100%', background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.05) 100%)' }} />
                <ScoreRing score={overall} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'inline-flex', padding: '6px 12px', background: 'rgba(255,255,255,0.15)', borderRadius: 10, fontSize: 11, fontWeight: 800, textTransform: 'uppercase', marginBottom: 16, letterSpacing: '0.05em' }}>Kết quả tổng quát</div>
                  <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>{report.overall_feedback}</p>
                </div>
              </div>

              {/* Dimension Analysis */}
              {dimensions.length > 0 && (
                <div style={{ background: 'var(--bg-card)', borderRadius: 24, padding: 28, border: '1px solid var(--border-light)', boxShadow: 'var(--shadow-sm)' }}>
                  <h3 style={{ margin: '0 0 24px', fontSize: 17, fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 4, height: 18, background: 'var(--ocean)', borderRadius: 4 }} />
                    Phân tích năng lực chi tiết
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px 40px' }}>
                    {dimensions.map(d => (
                      <div key={d.name}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 600 }}>{d.name}</span>
                          <span style={{ fontSize: 14, fontWeight: 800, color: scoreColor(Number(d.score)) }}>{Number(d.score).toFixed(1)}</span>
                        </div>
                        <div style={{ height: 10, background: 'var(--bg-secondary)', borderRadius: 99, overflow: 'hidden' }}>
                          <div style={{ 
                            width: `${Number(d.score) * 10}%`, 
                            height: '100%', 
                            background: `linear-gradient(90deg, ${scoreColor(Number(d.score))}, ${scoreColor(Number(d.score))})`, 
                            borderRadius: 99,
                            opacity: 0.8
                          }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Detailed Weaknesses with Evidence */}
              {weaknessDetails.length > 0 && (
                <div style={{ background: '#ffffff', borderRadius: 24, padding: 28, border: '1px solid #f1f5f9' }}>
                  <h3 style={{ margin: '0 0 20px', fontSize: 17, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 4, height: 18, background: '#ef4444', borderRadius: 4 }} />
                    Lỗ hổng & Dẫn chứng cụ thể
                  </h3>
                  <div style={{ display: 'grid', gap: 14 }}>
                    {weaknessDetails.map((w, i) => (
                      <div key={i} style={{ 
                        padding: 20, borderRadius: 20, background: '#fffcfc', 
                        border: '1px solid #fee2e2', display: 'flex', gap: 16
                      }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#fee2e2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 800 }}>!</div>
                        <div>
                          <div style={{ fontWeight: 800, color: '#991b1b', fontSize: 15, marginBottom: 6 }}>{w.issue}</div>
                          <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 12, padding: '10px 16px', background: 'var(--bg-primary)', borderRadius: 12, border: '1px dashed var(--error)' }}>
                            <strong style={{ color: 'var(--error)' }}>Trích dẫn:</strong> "{w.evidence}"
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#059669', fontWeight: 700 }}>
                            <span style={{ padding: '4px 10px', background: '#dcfce7', borderRadius: 6 }}>Giải pháp:</span> {w.fix}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Strengths & Weaknesses Quick View */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                <div style={{ background: '#ffffff', borderRadius: 24, padding: 28, border: '1px solid #f1f5f9' }}>
                  <h4 style={{ margin: '0 0 20px', fontSize: 16, fontWeight: 800, color: '#10b981', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <TrendingUp size={18} />
                    </div>
                    Điểm mạnh nổi bật
                  </h4>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {strengths.map((s, i) => (
                      <div key={i} style={{ 
                        padding: '14px 18px', borderRadius: 16, background: '#f0fdf4', 
                        color: '#166534', fontSize: 14, fontWeight: 600, border: '1px solid #dcfce7',
                        display: 'flex', alignItems: 'center', gap: 12
                      }}>
                        <div style={{ width: 22, height: 22, borderRadius: '50%', background: '#10b981', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>✓</div>
                        {s}
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ background: '#ffffff', borderRadius: 24, padding: 28, border: '1px solid #f1f5f9' }}>
                  <h4 style={{ margin: '0 0 20px', fontSize: 16, fontWeight: 800, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <AlertTriangle size={18} />
                    </div>
                    Cần tập trung cải thiện
                  </h4>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {weaknesses.map((w, i) => (
                      <div key={i} style={{ 
                        padding: '14px 18px', borderRadius: 16, background: '#fffbeb', 
                        color: '#92400e', fontSize: 14, fontWeight: 600, border: '1px solid #fef3c7',
                        display: 'flex', alignItems: 'center', gap: 12
                      }}>
                        <div style={{ width: 22, height: 22, borderRadius: '50%', background: '#f59e0b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>!</div>
                        {w}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="print-section-title">II. Chi tiết từng câu hỏi</div>
          {(activeTab === 'questions' || typeof window !== 'undefined' && window.matchMedia && window.matchMedia('print').matches) && (
            <div style={{ display: 'grid', gap: 24 }} className="tab-content">
              {questionFeedback.map((item, idx) => (
                <div key={idx} style={{ background: '#ffffff', borderRadius: 24, padding: 28, border: '1px solid #f1f5f9', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <div style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--bg-secondary)', color: 'var(--ocean)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, flexShrink: 0 }}>
                        {idx + 1}
                      </div>
                      <h3 style={{ margin: 0, fontSize: 18, color: 'var(--text-primary)', fontWeight: 800, lineHeight: 1.4 }}>{item.question}</h3>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-tertiary)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 2 }}>Điểm số</div>
                      <span style={{ color: scoreColor(Number(item.answer_score || 0)), fontWeight: 900, fontSize: 24 }}>{Number(item.answer_score).toFixed(1)}</span>
                    </div>
                  </div>
                  <QuestionSummaryBox summary={item.question_summary} />
                  
                  {item.transcript_preview && (
                    <div style={{ padding: 16, borderRadius: 16, background: 'var(--bg-secondary)', border: '1px solid var(--border-light)', marginBottom: 20, fontSize: 14, color: 'var(--text-secondary)', fontStyle: 'italic', borderLeft: '5px solid var(--text-tertiary)', lineHeight: 1.6 }}>
                      <strong style={{ color: 'var(--text-primary)', fontStyle: 'normal', display: 'block', marginBottom: 4 }}>Câu trả lời của bạn:</strong> 
                      "{item.transcript_preview}"
                    </div>
                  )}
                  
                  {item.detailed_errors && item.detailed_errors.length > 0 && (
                    <DetailedErrors items={item.detailed_errors} />
                  )}

                  {item.answer_breakdown && item.answer_breakdown.length > 0 && (
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 800, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Phân tích chi tiết câu trả lời</div>
                      <AnswerBreakdown items={item.answer_breakdown} />
                    </div>
                  )}

                  {item.personalized_feedback && (
                    <div style={{ padding: 20, borderRadius: 20, background: 'var(--bg-secondary)', border: '1px solid var(--border-light)', marginBottom: 20, fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.6 }}>
                      <strong style={{ color: 'var(--ocean)' }}>Nhận xét từ Mentor:</strong> {item.personalized_feedback}
                    </div>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <DetailList title="Nên nói" items={item.say_like_this || []} tone="good" />
                    <DetailList title="Tránh nói" items={item.avoid_saying || []} tone="bad" />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="print-section-title">III. Lộ trình phát triển</div>
          {(activeTab === 'feedback' || typeof window !== 'undefined' && window.matchMedia && window.matchMedia('print').matches) && (
            <div style={{ display: 'grid', gap: 24 }} className="tab-content">
              {report.improvement_roadmap?.length > 0 && (
                <div style={{ background: '#ffffff', borderRadius: 24, padding: 28, border: '1px solid #f1f5f9' }}>
                  <h3 style={{ margin: '0 0 24px', fontSize: 17, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 4, height: 18, background: 'var(--ocean)', borderRadius: 4 }} />
                    Lộ trình cải thiện (Roadmap)
                  </h3>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {report.improvement_roadmap.slice(0, 4).map((item, i) => (
                      <div key={i} style={{ padding: 20, borderRadius: 20, background: '#f8fafc', border: '1px solid #f1f5f9' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                          <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--ocean)', padding: '4px 12px', background: 'var(--bg-primary)', borderRadius: 8 }}>{item.timeline}</span>
                          <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>{item.focus}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: 15, color: '#1e293b', fontWeight: 600, lineHeight: 1.5 }}>{item.drill}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {actionPlan.length > 0 && (
                <div style={{ background: '#ffffff', borderRadius: 16, padding: 20, border: '1px solid #f1f5f9' }}>
                  <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 800 }}>Hành động ưu tiên</h3>
                  {actionPlan.map((p, i) => (
                    <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 10, fontSize: 13, color: '#334155', fontWeight: 500 }}>
                      <span style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--ocean)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, flexShrink: 0 }}>{i + 1}</span>
                      <span style={{ paddingTop: 2 }}>{p}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12, borderTop: '1px solid #f1f5f9', paddingTop: 20 }}>
          <button 
            onClick={() => window.print()}
            style={{ 
              padding: '10px 20px', borderRadius: 12, background: '#f1f5f9', color: '#64748b', 
              border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, 
              display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#e2e8f0'}
            onMouseLeave={e => e.currentTarget.style.background = '#f1f5f9'}
          >
            <Printer size={16} /> In báo cáo
          </button>
          
          {(report.pdf_url || report.session_id) && (
            <a
              href={report.pdf_url || `/api/v1/report/download/${report.session_id}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '10px 20px', borderRadius: 12, background: 'var(--ocean)', color: '#fff',
                textDecoration: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700,
                display: 'flex', alignItems: 'center', gap: 8,
                boxShadow: 'var(--shadow-soft)',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <BookOpen size={16} /> Tải PDF
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
