import { useState } from 'react';
import { X, Plus, Loader, Sparkles } from 'lucide-react';
import { createPracticeTopic, generateTopicContext } from '../../services/api';

const CATEGORIES = [
  { id: 'behavioral', label: 'Behavioral', color: '#6366f1', desc: 'STAR, teamwork, conflict' },
  { id: 'technical', label: 'Technical', color: '#ec4899', desc: 'System design, coding' },
  { id: 'situational', label: 'Situational', color: '#f59e0b', desc: 'Scenario-based questions' },
  { id: 'communication', label: 'Communication', color: '#10b981', desc: 'Presentation, articulation' },
  { id: 'leadership', label: 'Leadership', color: '#8b5cf6', desc: 'Management, decision making' },
  { id: 'culture_fit', label: 'Culture Fit', color: '#06b6d4', desc: 'Values, motivation' },
  { id: 'custom', label: 'Custom', color: '#6366f1', desc: 'Your own topic' },
];

const ROLES = ['Backend Engineer', 'Frontend Engineer', 'Full-Stack Engineer', 'Data Engineer', 'ML Engineer', 'Product Manager', 'DevOps / SRE', 'QA Engineer', 'Business Analyst', 'UX/UI Designer', 'Other'];

export default function CreateTopicModal({ isOpen, onClose, onCreated }) {
  const [step, setStep] = useState('input'); // 'input' | 'generating' | 'preview' | 'done'
  const [form, setForm] = useState({
    name: '',
    description: '',
    searchKeywords: [],
    targetRole: '',
    category: 'behavioral',
    difficulty: 'medium',
  });
  const [keywordInput, setKeywordInput] = useState('');
  const [error, setError] = useState('');
  const [generated, setGenerated] = useState(null);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleAddKeyword = () => {
    const kw = keywordInput.trim();
    if (kw && !form.searchKeywords.includes(kw)) {
      setForm(prev => ({ ...prev, searchKeywords: [...prev.searchKeywords, kw] }));
    }
    setKeywordInput('');
  };

  const handleRemoveKeyword = (kw) => {
    setForm(prev => ({ ...prev, searchKeywords: prev.searchKeywords.filter(k => k !== kw) }));
  };

  const handleGenerate = async () => {
    if (!form.name.trim()) {
      setError('Vui lòng nhập tên chủ đề');
      return;
    }
    setError('');
    setStep('generating');

    try {
      const result = await generateTopicContext({
        name: form.name,
        description: form.description,
        search_keywords: form.searchKeywords,
        target_role: form.targetRole,
        target_industry: 'Technology',
        difficulty: form.difficulty,
      });

      setGenerated(result);
      setStep('preview');
    } catch (err) {
      setError(err.message || 'Tạo nội dung thất bại. Vui lòng thử lại.');
      setStep('input');
    }
  };

  const handleConfirm = async () => {
    setSaving(true);
    setError('');
    try {
      const topic = await createPracticeTopic({
        name: form.name,
        description: form.description,
        search_keywords: form.searchKeywords,
        target_role: form.targetRole,
        category: form.category,
        difficulty: form.difficulty,
      });
      setStep('done');
      setTimeout(() => {
        onCreated(topic);
      }, 800);
    } catch (err) {
      setError(err.message || 'Tạo chủ đề thất bại');
      setStep('preview');
    } finally {
      setSaving(false);
    }
  };

  const selectedCat = CATEGORIES.find(c => c.id === form.category) || CATEGORIES[0];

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
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: 'var(--shadow-xl)',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '20px 24px',
          borderBottom: '1px solid var(--border)',
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px' }}>Tạo chủ đề tuỳ chỉnh</h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-tertiary)' }}>
              Dùng AI Search để tạo nội dung luyện tập riêng cho bạn
            </p>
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

        {/* Step indicator */}
        <div style={{
          display: 'flex',
          padding: '16px 24px',
          gap: '8px',
          borderBottom: '1px solid var(--border)',
        }}>
          {['Nhập thông tin', 'Tạo nội dung', 'Xem trước'].map((label, idx) => {
            const steps = ['input', 'generating', 'preview', 'done'];
            const currentIdx = steps.indexOf(step);
            const isActive = idx === currentIdx;
            const isDone = idx < currentIdx;
            return (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                <div style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  background: isDone ? 'var(--success)' : isActive ? 'var(--primary)' : 'var(--bg-secondary)',
                  color: isDone || isActive ? 'white' : 'var(--text-tertiary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 700,
                  flexShrink: 0,
                }}>
                  {isDone ? '✓' : idx + 1}
                </div>
                <span style={{
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)',
                  whiteSpace: 'nowrap',
                }}>
                  {label}
                </span>
                {idx < 2 && (
                  <div style={{
                    flex: 1,
                    height: '2px',
                    background: isDone ? 'var(--success)' : 'var(--border)',
                    borderRadius: '99px',
                  }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Content */}
        <div style={{ padding: '24px' }}>
          {error && (
            <div style={{
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(239,68,68,0.1)',
              color: 'var(--error)',
              fontSize: '13px',
              marginBottom: '16px',
            }}>
              {error}
            </div>
          )}

          {/* Step 1: Input */}
          {step === 'input' && (
            <div style={{ display: 'grid', gap: '20px' }}>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                  Tên chủ đề *
                </label>
                <input
                  className="input"
                  placeholder="VD: STAR - Conflict Resolution"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                />
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                  Mô tả
                </label>
                <textarea
                  className="input textarea"
                  placeholder="Mô tả ngắn về chủ đề này..."
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                  Chủ đề cha
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setForm(prev => ({ ...prev, category: cat.id }))}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        border: `2px solid ${form.category === cat.id ? cat.color : 'var(--border)'}`,
                        background: form.category === cat.id ? `${cat.color}10` : 'transparent',
                        color: form.category === cat.id ? cat.color : 'var(--text-secondary)',
                        cursor: 'pointer',
                        textAlign: 'center',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                  Vai trò
                </label>
                <select
                  className="input select"
                  value={form.targetRole}
                  onChange={(e) => setForm(prev => ({ ...prev, targetRole: e.target.value }))}
                >
                  <option value="">Chung chung</option>
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                  Độ khó
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['easy', 'medium', 'hard'].map((diff) => {
                    const colors = { easy: '#10b981', medium: '#f59e0b', hard: '#ef4444' };
                    const labels = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };
                    return (
                      <button
                        key={diff}
                        onClick={() => setForm(prev => ({ ...prev, difficulty: diff }))}
                        style={{
                          flex: 1,
                          padding: '10px',
                          borderRadius: 'var(--radius-md)',
                          border: `2px solid ${form.difficulty === diff ? colors[diff] : 'var(--border)'}`,
                          background: form.difficulty === diff ? `${colors[diff]}15` : 'transparent',
                          color: form.difficulty === diff ? colors[diff] : 'var(--text-secondary)',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {labels[diff]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                  Từ khoá tìm kiếm
                </label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <input
                    className="input"
                    placeholder="Nhập từ khoá và Enter..."
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddKeyword())}
                    style={{ flex: 1 }}
                  />
                  <button className="btn btn-secondary" onClick={handleAddKeyword}>
                    <Plus size={16} />
                  </button>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {form.searchKeywords.map((kw) => (
                    <span
                      key={kw}
                      onClick={() => handleRemoveKeyword(kw)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '99px',
                        background: `${selectedCat.color}15`,
                        color: selectedCat.color,
                        fontSize: '12px',
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      {kw} ×
                    </span>
                  ))}
                </div>
                <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '6px' }}>
                  VD: teamwork, conflict resolution, STAR method, problem solving
                </p>
              </div>

              <button
                className="btn btn-primary"
                onClick={handleGenerate}
                disabled={!form.name.trim()}
                style={{ justifyContent: 'center' }}
              >
                <Sparkles size={16} />
                <span>Tạo với AI Search</span>
              </button>
            </div>
          )}

          {/* Step 2: Generating */}
          {(step === 'generating') && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '16px',
              padding: '48px 0',
            }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: 'var(--gradient-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Sparkles size={28} color="white" />
              </div>
              <div style={{ fontSize: '16px', fontWeight: 600 }}>AI đang tìm kiếm...</div>
              <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', textAlign: 'center', maxWidth: '320px' }}>
                Đang tìm kiếm câu hỏi và tips phỏng vấn phù hợp với "{form.name}"
              </div>
              <Loader size={20} className="spin" style={{ color: 'var(--primary)' }} />
            </div>
          )}

          {/* Step 3: Preview */}
          {step === 'preview' && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <div style={{
                padding: '16px',
                borderRadius: 'var(--radius-lg)',
                background: 'var(--bg-secondary)',
                borderLeft: `3px solid ${selectedCat.color}`,
              }}>
                <div style={{ fontWeight: 700, marginBottom: '8px', fontSize: '15px' }}>
                  {form.name}
                </div>
                {form.description && (
                  <p style={{ margin: '0 0 8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    {form.description}
                  </p>
                )}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {form.searchKeywords.map(kw => (
                    <span key={kw} style={{
                      padding: '2px 8px',
                      borderRadius: '99px',
                      background: 'var(--bg-card)',
                      fontSize: '11px',
                      color: 'var(--text-tertiary)',
                    }}>{kw}</span>
                  ))}
                </div>
              </div>

              {generated?.rag_context && (
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-primary)' }}>
                    Nội dung được tạo:
                  </div>
                  <div style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-secondary)',
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.6,
                    maxHeight: '200px',
                    overflowY: 'auto',
                    whiteSpace: 'pre-wrap',
                  }}>
                    {generated.rag_context.slice(0, 500)}
                    {generated.rag_context.length > 500 && '...'}
                  </div>
                </div>
              )}

              {generated?.suggested_questions?.length > 0 && (
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                    Câu hỏi gợi ý ({generated.suggested_questions.length}):
                  </div>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    {generated.suggested_questions.slice(0, 5).map((q, idx) => (
                      <div key={idx} style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-secondary)',
                        fontSize: '13px',
                        color: 'var(--text-secondary)',
                      }}>
                        <span style={{ color: 'var(--primary)', fontWeight: 600, marginRight: '8px' }}>Q{idx + 1}</span>
                        {q}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => setStep('input')}
                  style={{ flex: 1 }}
                >
                  Quay lại
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handleConfirm}
                  disabled={saving}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  {saving ? <Loader size={16} className="spin" /> : (
                    <>
                      <Plus size={16} />
                      <span>Xác nhận tạo</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Done */}
          {step === 'done' && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '16px',
              padding: '48px 0',
            }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'rgba(16,185,129,0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Sparkles size={32} color="var(--success)" />
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700 }}>Chủ đề đã được tạo!</div>
              <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', textAlign: 'center' }}>
                Bạn có thể bắt đầu luyện tập ngay bây giờ.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
