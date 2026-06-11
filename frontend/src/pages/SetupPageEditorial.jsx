import { createElement, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  FileText,
  Loader,
  Target,
  Upload,
  Zap,
  Sparkles,
  Users,
  Mic,
  MessageSquare,
  BookOpen,
  Briefcase,
  Star,
  Code,
  Users2,
  Lightbulb,
  CheckCircle2,
} from 'lucide-react';
import { createSession, uploadDocumentCV } from '../services/api';
import { useAuth } from '../contexts/authContext';
import AppShell, { PageIntro } from '../components/PlainShell';

const ROLES = ['Backend Engineer', 'Frontend Engineer', 'Full-Stack Engineer', 'Data Engineer', 'ML Engineer', 'Product Manager', 'DevOps / SRE', 'QA Engineer', 'Business Analyst', 'UX/UI Designer', 'Other'];
const INDUSTRIES = ['Technology', 'Fintech', 'E-commerce', 'Healthcare', 'Education', 'Gaming', 'Logistics', 'Consulting', 'Other'];

// Practice mode topics
const PRACTICE_TOPICS = [
  { id: 'behavioral', label: 'Behavioral', icon: Users2, color: '#1a4a6e', desc: 'STAR method questions' },
  { id: 'technical', label: 'Technical', icon: Code, color: '#ec4899', desc: 'Technical depth & skills' },
  { id: 'situational', label: 'Situational', icon: Lightbulb, color: '#f59e0b', desc: 'Hypothetical scenarios' },
  { id: 'communication', label: 'Communication', icon: MessageSquare, color: '#10b981', desc: 'Explain & present' },
  { id: 'leadership', label: 'Leadership', icon: Star, color: '#2d8a9e', desc: 'Team & management' },
  { id: 'culture_fit', label: 'Culture Fit', icon: CheckCircle2, color: '#06b6d4', desc: 'Values & motivation' },
];

// Interview skills/questions by role
const ROLE_SKILLS = {
  'Backend Engineer': ['System Design', 'API Development', 'Database', 'Performance', 'Security', 'Testing'],
  'Frontend Engineer': ['React/Vue', 'CSS/UI', 'State Management', 'Performance', 'Accessibility', 'Testing'],
  'Full-Stack Engineer': ['System Design', 'API Development', 'Database', 'Frontend', 'DevOps', 'Testing'],
  'Data Engineer': ['SQL', 'Data Pipelines', 'ETL/ELT', 'Data Modeling', 'Spark/Big Data', 'Cloud'],
  'ML Engineer': ['ML Algorithms', 'Deep Learning', 'Model Training', 'MLOps', 'Data Processing', 'Evaluation'],
  'Product Manager': ['Product Strategy', 'User Research', 'Roadmapping', 'Stakeholder Mgmt', 'Analytics', 'Agile'],
  'DevOps / SRE': ['CI/CD', 'Kubernetes', 'Monitoring', 'Infrastructure', 'Security', 'Incident Response'],
  'QA Engineer': ['Test Planning', 'Automation', 'API Testing', 'Performance Testing', 'Security Testing', 'Reporting'],
  'Business Analyst': ['Requirements', 'Process Mapping', 'Data Analysis', 'Stakeholder Mgmt', 'Documentation', 'Tools'],
  'UX/UI Designer': ['User Research', 'Wireframing', 'Prototyping', 'Visual Design', 'Design Systems', 'Usability Testing'],
  'Other': ['General Questions', 'Role-specific', 'Industry-specific', 'Problem Solving', 'Communication', 'Growth'],
};

// Interview types for practice
const INTERVIEW_TYPES = [
  { id: 'warmup', label: 'Warmup', desc: 'Ice-breaking questions', questions: 3, duration: '5 min', icon: BookOpen },
  { id: 'single_topic', label: 'Single Topic', desc: 'Deep dive one topic', questions: 5, duration: '10 min', icon: Target },
  { id: 'multi_topic', label: 'Multi-Topic', desc: 'Cover multiple topics', questions: 8, duration: '15 min', icon: Briefcase },
  { id: 'full', label: 'Full Practice', desc: 'Complete interview simulation', questions: 12, duration: '25 min', icon: Mic },
];

const ACTIVE_PRACTICE_KEY = 'iai_active_practice_session';

function preferredLanguage() {
  if (typeof window === 'undefined') return 'vi';
  const value = window.localStorage.getItem('app_language') || 'vi';
  return ['vi', 'en', 'zh'].includes(value) ? value : 'vi';
}

function getActivePracticeSession() {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(ACTIVE_PRACTICE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const sessionId = String(parsed.sessionId || '').trim();
    const updatedAt = Number(parsed.updatedAt || 0);
    const maxStaleMs = 12 * 60 * 60 * 1000;
    if (!sessionId) return null;
    if (updatedAt > 0 && Date.now() - updatedAt > maxStaleMs) {
      window.localStorage.removeItem(ACTIVE_PRACTICE_KEY);
      return null;
    }
    return { sessionId, updatedAt };
  } catch {
    window.localStorage.removeItem(ACTIVE_PRACTICE_KEY);
    return null;
  }
}

export default function SetupPageEditorial() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const defaultMode = params.get('mode') === 'quick' ? 'quick' : params.get('mode') === 'practice' ? 'practice' : 'mock';
  const defaultLanguage = preferredLanguage();

  // Auto-select tab based on mode param
  const [tab, setTab] = useState(defaultMode === 'practice' ? 'practice' : 'full'); // 'full' or 'practice'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cvFile, setCvFile] = useState(null);
  const [cvDocId, setCvDocId] = useState('');
  const [cvUploadState, setCvUploadState] = useState('idle');
  const [cvUploadError, setCvUploadError] = useState('');
  
  // Full interview form
  const [selectedTopics, setSelectedTopics] = useState(['STAR storytelling', 'Problem solving']);
  const [form, setForm] = useState({
    candidate_name: user?.full_name || '',
    target_role: user?.target_role || ROLES[0],
    target_industry: INDUSTRIES[0],
    jd_text: '',
    language: defaultLanguage,
    max_duration_min: 45,
    max_questions: 8,
  });

  // Practice mode form
  const [practiceForm, setPracticeForm] = useState({
    target_role: ROLES[0],
    target_industry: INDUSTRIES[0],
    language: defaultLanguage,
    interview_type: 'single_topic',
    selectedTopics: ['behavioral'],
    selectedSkills: ['System Design'],
    difficulty: 'medium',
  });

  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      candidate_name: user.full_name || current.candidate_name,
      target_role: user.target_role || current.target_role,
    }));
  }, [user]);

  const setField = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const toggleTopic = (topic) => {
    setSelectedTopics((current) => (
      current.includes(topic)
        ? current.filter((item) => item !== topic)
        : [...current, topic].slice(-4)
    ));
  };

  const buildPracticeContext = () => {
    const lines = [];
    if (selectedTopics.length) {
      lines.push(`Practice focus topics: ${selectedTopics.join(', ')}`);
    }
    if (form.jd_text.trim()) {
      lines.push(form.jd_text.trim());
    }
    return lines.join('\n\n');
  };

  const handleCvFile = async (file) => {
    if (!file) return;
    setCvFile(file);
    setCvUploadState('uploading');
    setCvUploadError('');
    try {
      const result = await uploadDocumentCV(file, {
        doc_type: 'cv',
        role: form.target_role,
        industry: form.target_industry,
        candidate_name: form.candidate_name,
      });
      setCvDocId(result.doc_id);
      setCvUploadState('done');
    } catch (err) {
      setCvUploadState('error');
      setCvUploadError(err.message || 'Upload failed.');
    }
  };

  // Start Full Interview (3 agents)
  const handleStartFull = async () => {
    setError('');
    setLoading(true);
    try {
      const session = await createSession({
        ...form,
        jd_text: buildPracticeContext(),
        practice_topics: selectedTopics,
        mode: 'mock',
        max_duration_min: form.max_duration_min,
        max_questions: form.max_questions,
        cv_profile: user?.cv_profile || {},
        cv_summary: user?.cv_summary || '',
        cv_strengths: user?.cv_strengths || [],
        cv_growth_areas: user?.cv_growth_areas || [],
        cv_highlights: user?.cv_highlights || [],
        cv_doc_id: cvDocId || null,
        cv_filename: cvFile?.name || null,
      });
      navigate(`/meet/${session.session_id}`);
    } catch (err) {
      setError(err.message || 'Cannot create session.');
    } finally {
      setLoading(false);
    }
  };

  // Start Practice Mode
  const handleStartPractice = async () => {
    setError('');
    const activePractice = getActivePracticeSession();
    const isTakeoverFlow = Boolean(activePractice?.sessionId);
    if (isTakeoverFlow) {
      const confirmed = window.confirm(
        'Ban dang luyen mot bai khac. Neu tiep tuc bai moi, bai hien tai se dong ngay, khong tao bao cao, va ve trang chinh. Ban co muon tiep tuc khong?'
      );
      if (!confirmed) {
        return;
      }
    }
    setLoading(true);
    try {
      const intType = INTERVIEW_TYPES.find(t => t.id === practiceForm.interview_type);
      
      const session = await createSession({
        candidate_name: user?.full_name || 'User',
        target_role: practiceForm.target_role,
        target_industry: practiceForm.target_industry,
        language: practiceForm.language,
        mode: 'practice',
        practice_topics: practiceForm.selectedTopics,
        practice_skills: practiceForm.selectedSkills,
        difficulty: practiceForm.difficulty,
        jd_text: `Practice Topics: ${practiceForm.selectedTopics.join(', ')}\nSkills: ${practiceForm.selectedSkills.join(', ')}`,
        max_duration_min: intType?.duration?.split(' ')[0] || 10,
        max_questions: intType?.questions || 5,
        cv_profile: user?.cv_profile || {},
        cv_summary: user?.cv_summary || '',
        cv_strengths: user?.cv_strengths || [],
        cv_growth_areas: user?.cv_growth_areas || [],
        cv_highlights: user?.cv_highlights || [],
        cv_doc_id: null,
        cv_filename: null,
      });
      navigate(`/practice/${session.session_id}`, {
        state: {
          startConfig: {
            role: practiceForm.target_role,
            industry: practiceForm.target_industry,
            nQuestions: intType?.questions || 5,
            difficulty: practiceForm.difficulty || '',
            focusTopics: practiceForm.selectedTopics,
            focusSkills: practiceForm.selectedSkills,
          },
          takeover: {
            confirm: isTakeoverFlow,
            previousSessionId: activePractice?.sessionId || null,
          },
        },
      });
    } catch (err) {
      setError(err.message || 'Cannot create practice session.');
    } finally {
      setLoading(false);
    }
  };

  const updatePracticeForm = (key, value) => {
    setPracticeForm(prev => ({ ...prev, [key]: value }));
  };

  const togglePracticeTopic = (topicId) => {
    setPracticeForm(prev => ({
      ...prev,
      selectedTopics: prev.selectedTopics.includes(topicId)
        ? prev.selectedTopics.filter(t => t !== topicId)
        : [...prev.selectedTopics, topicId]
    }));
  };

  const toggleSkill = (skill) => {
    setPracticeForm(prev => ({
      ...prev,
      selectedSkills: prev.selectedSkills.includes(skill)
        ? prev.selectedSkills.filter(s => s !== skill)
        : [...prev.selectedSkills, skill]
    }));
  };

  const roleSkills = ROLE_SKILLS[practiceForm.target_role] || ROLE_SKILLS['Other'];

  return (
    <AppShell active="interviews" topEyebrow="New Interview">
      <PageIntro
        eyebrow="Setup"
        title={tab === 'full' ? 'Create Interview Session' : 'Practice Interview'}
        subtitle={tab === 'full' ? 'Configure your AI interview panel' : 'Practice with AI interviewer'}
      />

      {/* Tab Selector */}
      <div style={{ 
        display: 'flex', 
        gap: '8px', 
        marginBottom: '32px',
        padding: '4px',
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--radius-lg)',
        width: 'fit-content'
      }}>
        <button
          onClick={() => setTab('full')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 24px',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            background: tab === 'full' ? 'var(--primary)' : 'transparent',
            color: tab === 'full' ? 'white' : 'var(--text-secondary)',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <Users size={18} />
          Full Interview
        </button>
        <button
          onClick={() => setTab('practice')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 24px',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            background: tab === 'practice' ? 'var(--primary)' : 'transparent',
            color: tab === 'practice' ? 'white' : 'var(--text-secondary)',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <Mic size={18} />
          Luyện tập
        </button>
      </div>

      <div style={{ display: 'grid', gap: '32px' }}>
        {tab === 'full' ? (
          /* ========== FULL INTERVIEW TAB ========== */
          <>
            {/* Autonomous AI Panel Banner */}
            <div
              className="card animate-fadeIn"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '20px',
                padding: '20px 24px',
                background: 'linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(139,92,246,0.05) 100%)',
                border: '1px solid rgba(99,102,241,0.2)',
              }}
            >
              <div style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #1a4a6e, #2d8a9e)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Users size={26} color="white" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '15px', marginBottom: '4px' }}>
                  AI Interview Panel · Tự động hoàn toàn
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  3 agents (HR · Technical · Manager) luân phiên hỏi · Không cần bấm nút · Tự ra câu hỏi
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                {['HR', 'Tech', 'Mgr'].map((role, i) => (
                  <div key={role} style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: ['#1a4a6e', '#ec4899', '#f59e0b'][i],
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
                    fontWeight: 700,
                    color: 'white',
                  }}>
                    {role.charAt(0)}
                  </div>
                ))}
              </div>
            </div>

            {/* Main Form */}
            <form className="card animate-fadeIn stagger-1" onSubmit={(e) => { e.preventDefault(); handleStartFull(); }} style={{ display: 'grid', gap: '28px' }}>
              <div className="grid-2">
                <div className="form-group">
                  <label className="label">Your name</label>
                  <input className="input" value={form.candidate_name} onChange={setField('candidate_name')} placeholder="Nguyen Van A" />
                </div>
                <div className="form-group">
                  <label className="label">Language</label>
                  <select className="input select" value={form.language} onChange={setField('language')}>
                    <option value="vi">Tieng Viet</option>
                    <option value="en">English</option>
                    <option value="zh">中文</option>
                  </select>
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="label">Target role</label>
                  <select className="input select" value={form.target_role} onChange={setField('target_role')}>
                    {ROLES.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Industry</label>
                  <select className="input select" value={form.target_industry} onChange={setField('target_industry')}>
                    {INDUSTRIES.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Focus Topics */}
              <div>
                <label className="label">Practice focus (select up to 4)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '12px' }}>
                  {['STAR storytelling', 'Problem solving', 'Technical depth', 'Leadership', 'Communication', 'Culture fit', 'Project impact'].map((topic) => {
                    const active = selectedTopics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleTopic(topic)}
                        style={{
                          padding: '10px 20px',
                          fontSize: '14px',
                          fontWeight: 600,
                          border: '2px solid',
                          borderColor: active ? '#1a4a6e' : 'var(--border-light)',
                          borderRadius: 'var(--radius-full)',
                          background: active ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                          color: active ? '#1a4a6e' : 'var(--text-secondary)',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CV Upload */}
              <div>
                <label className="label">CV (optional)</label>
                <button
                  type="button"
                  className="card"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    padding: '20px',
                    border: '2px dashed var(--border-light)',
                    background: 'var(--bg-secondary)',
                    cursor: 'pointer',
                    width: '100%',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {cvUploadState === 'uploading' ? (
                    <div className="loading-spinner" />
                  ) : (
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '12px',
                      background: 'var(--gradient-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <Upload size={24} color="white" />
                    </div>
                  )}
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 600, marginBottom: '4px' }}>
                      {cvFile?.name || 'Upload your CV'}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {cvUploadState === 'done' ? 'Upload successful!' : 'PDF, Word, or image supported'}
                    </div>
                  </div>
                </button>
                {cvUploadError && (
                  <div className="badge badge-error" style={{ marginTop: '12px' }}>{cvUploadError}</div>
                )}
                <input ref={fileInputRef} type="file" hidden accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" onChange={(event) => handleCvFile(event.target.files?.[0])} />
              </div>

              <div className="form-group">
                <label className="label">
                  <FileText size={16} style={{ marginRight: '8px' }} />
                  Job Description (optional)
                </label>
                <textarea
                  className="input textarea"
                  value={form.jd_text}
                  onChange={setField('jd_text')}
                  placeholder="Paste JD here for targeted questions..."
                  rows={4}
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="label">
                    <Clock size={16} style={{ marginRight: '8px' }} />
                    Duration (minutes)
                  </label>
                  <input className="input" type="number" min={10} max={90} value={form.max_duration_min} onChange={(event) => setForm((current) => ({ ...current, max_duration_min: Number(event.target.value || 0) }))} />
                </div>
                <div className="form-group">
                  <label className="label">Max questions</label>
                  <input className="input" type="number" min={3} max={20} value={form.max_questions} onChange={(event) => setForm((current) => ({ ...current, max_questions: Number(event.target.value || 0) }))} />
                </div>
              </div>

              {error && <div className="badge badge-error" style={{ padding: '12px' }}>{error}</div>}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px' }}>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
                  Full interview with 3 AI agents
                </p>
                <button className="btn btn-primary btn-lg" type="submit" disabled={loading}>
                  {loading ? (
                    <Loader size={18} className="spin" />
                  ) : (
                    <>
                      <span>Start AI Panel</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        ) : (
          /* ========== PRACTICE TAB ========== */
          <>
            {/* Practice Mode Header */}
            <div
              className="card animate-fadeIn"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '20px',
                padding: '20px 24px',
                background: 'linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(6,182,212,0.05) 100%)',
                border: '1px solid rgba(16,185,129,0.2)',
              }}
            >
              <div style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #10b981, #06b6d4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Mic size={26} color="white" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '15px', marginBottom: '4px' }}>
                  Practice Mode · Luyện tập 1-1
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  AI interviewer đơn lẻ · Chọn chủ đề · Theo dõi tiến độ · Nhận feedback chi tiết
                </div>
              </div>
            </div>

            {/* Practice Form - Google Meet Style */}
            <form className="card animate-fadeIn stagger-1" onSubmit={(e) => { e.preventDefault(); handleStartPractice(); }} style={{ display: 'grid', gap: '28px' }}>
              
              {/* Interview Type Selection */}
              <div>
                <label className="label" style={{ marginBottom: '12px' }}>Interview Type</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                  {INTERVIEW_TYPES.map((type) => {
                    const isActive = practiceForm.interview_type === type.id;
                    return (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => updatePracticeForm('interview_type', type.id)}
                        style={{
                          padding: '16px',
                          borderRadius: 'var(--radius-lg)',
                          border: isActive ? '2px solid #10b981' : '1px solid var(--border-light)',
                          background: isActive ? 'rgba(16,185,129,0.08)' : 'var(--bg-card)',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.2s',
                        }}
                      >
                        <div style={{ marginBottom: '8px', display: 'flex', justifyContent: 'center' }}>
                          {createElement(type.icon, { size: 24, color: isActive ? '#10b981' : 'var(--text-secondary)' })}
                        </div>
                        <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '4px' }}>{type.label}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px' }}>{type.desc}</div>
                        <div style={{ fontSize: '11px', color: isActive ? '#10b981' : 'var(--text-secondary)', fontWeight: 500 }}>
                          {type.questions} Q · {type.duration}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Role & Industry */}
              <div className="grid-2">
                <div className="form-group">
                  <label className="label">Target role</label>
                  <select 
                    className="input select" 
                    value={practiceForm.target_role} 
                    onChange={(e) => {
                      updatePracticeForm('target_role', e.target.value);
                      updatePracticeForm('selectedSkills', []);
                    }}
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Industry</label>
                  <select 
                    className="input select" 
                    value={practiceForm.target_industry} 
                    onChange={(e) => updatePracticeForm('target_industry', e.target.value)}
                  >
                    {INDUSTRIES.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Language */}
              <div className="grid-2" style={{ gridTemplateColumns: '1fr 2fr' }}>
                <div className="form-group">
                  <label className="label">Language</label>
                  <select 
                    className="input select" 
                    value={practiceForm.language} 
                    onChange={(e) => updatePracticeForm('language', e.target.value)}
                  >
                    <option value="vi">Tiếng Việt</option>
                    <option value="en">English</option>
                    <option value="zh">中文</option>
                    <option value="mixed">Mixed</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Difficulty</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {['easy', 'medium', 'hard'].map((diff) => {
                      const isActive = practiceForm.difficulty === diff;
                      const colors = { easy: '#10b981', medium: '#f59e0b', hard: '#ef4444' };
                      return (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => updatePracticeForm('difficulty', diff)}
                          style={{
                            flex: 1,
                            padding: '10px',
                            borderRadius: 'var(--radius-md)',
                            border: isActive ? `2px solid ${colors[diff]}` : '1px solid var(--border-light)',
                            background: isActive ? `${colors[diff]}15` : 'transparent',
                            color: isActive ? colors[diff] : 'var(--text-secondary)',
                            fontWeight: 600,
                            cursor: 'pointer',
                            textTransform: 'capitalize',
                          }}
                        >
                          {diff === 'easy' ? 'Dễ' : diff === 'medium' ? 'Trung bình' : 'Khó'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Topic Selection */}
              <div>
                <label className="label" style={{ marginBottom: '12px' }}>Topics (chọn 1 hoặc nhiều)</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                  {PRACTICE_TOPICS.map((topic) => {
                    const isActive = practiceForm.selectedTopics.includes(topic.id);
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => togglePracticeTopic(topic.id)}
                        style={{
                          padding: '16px',
                          borderRadius: 'var(--radius-lg)',
                          border: isActive ? `2px solid ${topic.color}` : '1px solid var(--border-light)',
                          background: isActive ? `${topic.color}10` : 'var(--bg-card)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          transition: 'all 0.2s',
                        }}
                      >
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          background: `${topic.color}20`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          {createElement(topic.icon, { size: 20, color: topic.color })}
                        </div>
                        <div style={{ textAlign: 'left' }}>
                          <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '2px' }}>{topic.label}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{topic.desc}</div>
                        </div>
                        {isActive && (
                          <div style={{
                            marginLeft: 'auto',
                            width: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            background: topic.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <CheckCircle2 size={12} color="white" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Skills Selection */}
              <div>
                <label className="label" style={{ marginBottom: '12px' }}>
                  Skills/Questions ({practiceForm.selectedSkills.length} selected)
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {roleSkills.map((skill) => {
                    const isActive = practiceForm.selectedSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        style={{
                          padding: '8px 16px',
                          fontSize: '13px',
                          fontWeight: 500,
                          border: '1px solid',
                          borderColor: isActive ? '#10b981' : 'var(--border-light)',
                          borderRadius: 'var(--radius-full)',
                          background: isActive ? 'rgba(16,185,129,0.1)' : 'transparent',
                          color: isActive ? '#10b981' : 'var(--text-secondary)',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Summary */}
              <div 
                className="card" 
                style={{ 
                  padding: '16px 20px', 
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-light)',
                }}
              >
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Tóm tắt:</strong>{' '}
                  {INTERVIEW_TYPES.find(t => t.id === practiceForm.interview_type)?.label} ·{' '}
                  {practiceForm.selectedTopics.length} topics ·{' '}
                  {practiceForm.selectedSkills.length} skills ·{' '}
                  {practiceForm.target_role} ·{' '}
                  {practiceForm.language === 'vi' ? 'Tiếng Việt' : practiceForm.language === 'en' ? 'English' : practiceForm.language === 'zh' ? '中文' : 'Mixed'}
                </div>
              </div>

              {error && <div className="badge badge-error" style={{ padding: '12px' }}>{error}</div>}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px' }}>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
                  Practice with AI interviewer · Get detailed feedback
                </p>
                <button className="btn btn-primary btn-lg" type="submit" disabled={loading}>
                  {loading ? (
                    <Loader size={18} className="spin" />
                  ) : (
                    <>
                      <Mic size={18} />
                      <span>Start Practice</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </AppShell>
  );
}
