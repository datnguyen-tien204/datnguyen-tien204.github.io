import React, { useEffect, useMemo, useRef, useState } from 'react';
import './CustomZenSetupModal.css';
import { useNavigate } from 'react-router-dom';
import { BASE, getToken, req } from '../../../services/core/http';
import { BriefcaseBusiness, Check, CheckCircle2, FileBadge, GitBranch, Globe, Info, Mail, Plus, Search, Sparkles, SquareUserRound, X } from 'lucide-react';

const TYPEWRITER_PHRASES = [
  'Tailor an interview from a real JD.',
  'Practice for a specific company and role.',
  'Turn connected context into sharper questions.',
  'Build a focused mock interview in seconds.',
];

function preferredLanguage() {
  if (typeof window === 'undefined') return 'vi';
  const value = window.localStorage.getItem('app_language') || 'vi';
  return ['vi', 'en', 'zh'].includes(value) ? value : 'vi';
}

const CustomZenSetupModal = ({ isOpen, onClose }) => {
  const [mode, setMode] = useState('basic'); // 'basic' or 'advanced'
  const [prompt, setPrompt] = useState('');
  const [connectors, setConnectors] = useState([]);
  const [depth, setDepth] = useState('standard');
  const [step, setStep] = useState('input'); // 'input', 'analyzing', 'review', 'deep-dive', 'final'
  const [analysis, setAnalysis] = useState(null);
  const [skillMatrix, setSkillMatrix] = useState([]);
  const [loading, setLoading] = useState(false);
  const [appStates, setAppStates] = useState({});
  const [sources, setSources] = useState([]);
  const [selectedSources, setSelectedSources] = useState([]);
  const [gmailPickerOpen, setGmailPickerOpen] = useState(false);
  const [gmailQuery, setGmailQuery] = useState('');
  const [gmailResults, setGmailResults] = useState([]);
  const [selectedGmailEmails, setSelectedGmailEmails] = useState([]);
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailError, setGmailError] = useState('');
  const [activeProgress, setActiveProgress] = useState(0);
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [exitingStageIndex, setExitingStageIndex] = useState(null);
  const [typewriterText, setTypewriterText] = useState('');
  const [phraseIndex, setPhraseIndex] = useState(0);
  const previousStageRef = useRef(0);
  const navigate = useNavigate();

  const availableConnectors = useMemo(() => [
    { id: 'linkedin', name: 'LinkedIn', Icon: FileBadge, connectorNames: ['linkedin'] },
    { id: 'github', name: 'GitHub', Icon: GitBranch, connectorNames: ['github'] },
    { id: 'gmail', name: 'Gmail', Icon: Mail, connectorNames: ['groq_gmail', 'gmail'] },
    { id: 'outlook', name: 'Outlook', Icon: SquareUserRound, connectorNames: ['outlook'] },
    { id: 'agenthire', name: 'AgentHire', Icon: BriefcaseBusiness, connectorNames: ['agenthire'] },
  ], []);

  const depthOptions = [
    { id: 'quick', label: 'Nhanh', minutes: 15, questions: 7 },
    { id: 'standard', label: '30 min', minutes: 30, questions: 10 },
    { id: 'deep', label: '45 min', minutes: 45, questions: 15 },
  ];

  const selectedDepth = depthOptions.find((item) => item.id === depth) || depthOptions[1];
  const getTargetRole = () => {
    const fromAnalysis = analysis?.target_role || analysis?.role_analysis;
    if (fromAnalysis && String(fromAnalysis).trim()) return String(fromAnalysis).trim();
    const firstLine = prompt.split('\n').find((line) => line.trim()) || prompt;
    return firstLine.trim().slice(0, 80) || 'vị trí này';
  };
  const progressValue = step === 'input' ? 24 : (step === 'analyzing' || step === 'deep-dive') ? 58 : step === 'sources' ? 76 : 100;
  const basicStages = useMemo(() => ([
    { label: 'Đang phân rã JD thành các mảng kiến thức cần hỏi...', Icon: Sparkles, source: 'Prompt' },
    { label: 'Đang cân bằng độ sâu và số lượng câu hỏi...', Icon: FileBadge, source: 'Interview Plan' },
    { label: 'Đang dựng khung phỏng vấn cơ bản...', Icon: CheckCircle2, source: 'Zen Planner' },
  ]), []);
  const deepDiveStages = useMemo(() => {
    const stages = [
      { label: 'Đang bóc tách vai trò, công ty và tín hiệu phỏng vấn...', Icon: FileBadge, source: 'Prompt' },
      { label: 'Đang tìm Google, job board và nguồn tuyển dụng liên quan...', Icon: Search, source: 'Web Search' },
      { label: 'Đang đọc diễn đàn và review phỏng vấn để lấy tín hiệu văn hóa...', Icon: Globe, source: 'Forum Search' },
    ];
    if (connectors.includes('linkedin')) {
      stages.push({ label: 'Đang gọi LinkedIn MCP để nghiên cứu job, company và recruiter signal...', Icon: FileBadge, source: 'LinkedIn MCP' });
    }
    if (connectors.includes('github')) {
      stages.push({ label: 'Đang gọi GitHub MCP để đọc tín hiệu repo, project và technical stack...', Icon: GitBranch, source: 'GitHub MCP' });
    }
    if (connectors.includes('gmail')) {
      stages.push({ label: 'Đang gọi Gmail MCP để tìm email mời phỏng vấn và JD trao đổi...', Icon: Mail, source: 'Gmail MCP' });
    }
    if (connectors.includes('outlook')) {
      stages.push({ label: 'Đang đọc Outlook MCP để tìm lịch hẹn và thư mời phỏng vấn...', Icon: SquareUserRound, source: 'Outlook MCP' });
    }
    if (connectors.includes('agenthire')) {
      stages.push({ label: 'Đang đồng bộ AgentHire để lấy tiêu chuẩn tuyển dụng...', Icon: BriefcaseBusiness, source: 'AgentHire' });
    }
    stages.push(
      { label: 'Đang tổng hợp insight quan trọng và giữ nhãn nguồn...', Icon: Sparkles, source: 'Context Agent' },
      { label: 'Đang chọn top thông tin tốt nhất cho Master Context...', Icon: CheckCircle2, source: 'Zen Aggregator' },
    );
    return stages;
  }, [connectors]);
  const activeStages = mode === 'basic' ? basicStages : deepDiveStages;
  const currentStage = activeStages[activeStageIndex] || activeStages[0];
  const exitingStage = exitingStageIndex !== null ? activeStages[exitingStageIndex] : null;

  useEffect(() => {
    if (!isOpen || step !== 'input') return;
    let currentText = '';
    let isDeleting = false;
    let charIndex = 0;
    let timer;

    const type = () => {
      const fullText = TYPEWRITER_PHRASES[phraseIndex];
      if (isDeleting) {
        currentText = fullText.substring(0, charIndex - 1);
        charIndex -= 1;
      } else {
        currentText = fullText.substring(0, charIndex + 1);
        charIndex += 1;
      }
      setTypewriterText(currentText);

      let speed = isDeleting ? 28 : 48;
      if (!isDeleting && charIndex === fullText.length) {
        speed = 1700;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        setPhraseIndex((prev) => (prev + 1) % TYPEWRITER_PHRASES.length);
        speed = 350;
      }
      timer = setTimeout(type, speed);
    };

    timer = setTimeout(type, 300);
    return () => clearTimeout(timer);
  }, [isOpen, step, phraseIndex]);

  useEffect(() => {
    if (!isOpen || mode !== 'advanced') return;
    let cancelled = false;
    const loadConnectedApps = async () => {
      try {
        const data = await req('/mcp/connectors', { timeoutMs: 15000 });
        if (cancelled) return;
        const byName = new Map((data.connectors || []).map((item) => [item.name, item]));
        const nextStates = {};
        const selected = [];
        for (const app of availableConnectors) {
          const found = app.connectorNames.map((name) => byName.get(name)).find(Boolean);
          const connected = Boolean(found?.connected);
          const enabled = Boolean(found?.enabled);
          nextStates[app.id] = { connected, enabled };
          if (connected && (enabled || found?.enabled === undefined)) selected.push(app.id);
        }
        setAppStates(nextStates);
        setConnectors(selected);
      } catch {
        if (!cancelled) setAppStates({});
      }
    };
    loadConnectedApps();
    return () => { cancelled = true; };
  }, [availableConnectors, isOpen, mode]);

  const handleToggleConnector = (id) => {
    if (!appStates[id]?.connected) {
      openConnectedApps();
      return;
    }
    setConnectors(prev => 
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const openConnectedApps = () => {
    window.open('/profile?connectedApps=1', '_blank', 'noopener,noreferrer');
  };

  const emailToSource = (email) => ({
    insight_id: `gmail:${email.message_id || email.id}`,
    title: email.subject || 'Gmail interview email',
    summary: email.body_preview || email.snippet || '',
    source_name: email.source || 'Gmail',
    source_type: 'gmail',
    url: email.message_id ? `gmail://message/${email.message_id}` : '',
    importance: 0.95,
    metadata: {
      message_id: email.message_id || email.id,
      from: email.from,
      to: email.to,
      date: email.date,
    },
  });

  const selectedGmailSources = useMemo(
    () => selectedGmailEmails.map(emailToSource),
    [selectedGmailEmails]
  );

  const searchGmailContext = async (nextQuery = gmailQuery) => {
    setGmailLoading(true);
    setGmailError('');
    try {
      const res = await req('/zen-custom/gmail/search', {
        method: 'POST',
        body: JSON.stringify({ query: nextQuery, limit: 12 }),
        timeoutMs: 60000,
      });
      setGmailResults(res.emails || []);
    } catch (err) {
      console.error(err);
      setGmailError('Không đọc được Gmail qua Groq lúc này. Kiểm tra lại kết nối Gmail trong Profile.');
    } finally {
      setGmailLoading(false);
    }
  };

  const openGmailPicker = (event) => {
    event?.stopPropagation();
    if (!appStates.gmail?.connected) {
      openConnectedApps();
      return;
    }
    setGmailPickerOpen(true);
    if (gmailResults.length === 0) {
      searchGmailContext('');
    }
  };

  const toggleGmailEmail = (email) => {
    const key = email.message_id || email.id;
    setSelectedGmailEmails((prev) => (
      prev.some((item) => (item.message_id || item.id) === key)
        ? prev.filter((item) => (item.message_id || item.id) !== key)
        : [...prev, email]
    ));
  };

  const stageIndexFromProgress = (value) => {
    const total = Math.max(1, activeStages.length);
    return Math.min(total - 1, Math.floor((value / 100) * total));
  };

  const stageIndexByKey = (stageKey) => {
    const map = {
      intent: 0,
      decompose: 0,
      search: 1,
      market: 2,
      mcp: Math.max(3, deepDiveStages.findIndex((stage) => String(stage.source || '').includes('MCP'))),
      synthesize: Math.max(0, deepDiveStages.length - 2),
      complete: Math.max(0, deepDiveStages.length - 1),
    };
    const index = map[stageKey];
    return Number.isFinite(index) ? Math.min(Math.max(index, 0), activeStages.length - 1) : stageIndexFromProgress(activeProgress);
  };

  const readZenStream = async (path, body, onComplete) => {
    const token = getToken();
    const response = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!response.ok || !response.body) {
      const err = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(err.detail || 'Streaming request failed.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() || '';
      for (const chunk of chunks) {
        const line = chunk.split('\n').find((item) => item.startsWith('data: '));
        if (!line) continue;
        let payload;
        try {
          payload = JSON.parse(line.slice(6));
        } catch {
          continue;
        }
        if (payload.event === 'error') {
          throw new Error(payload.message || 'Source discovery failed.');
        }
        if (typeof payload.progress === 'number') {
          setActiveProgress(payload.progress);
        }
        if (payload.stage) {
          setActiveStageIndex(stageIndexByKey(payload.stage));
        }
        if (payload.event === 'complete') {
          onComplete?.(payload);
        }
      }
    }
  };

  const streamDiscoverSources = async () => {
    let finalSources = [];
    await readZenStream(
      '/zen-custom/discover-sources/stream',
      { prompt, connectors, selected_sources: selectedGmailSources, language: preferredLanguage() },
      (payload) => { finalSources = payload.sources || []; }
    );
    return finalSources;
  };

  useEffect(() => {
    if (step !== 'analyzing' && step !== 'deep-dive') {
      previousStageRef.current = 0;
      setExitingStageIndex(null);
      return;
    }
    if (activeStageIndex === previousStageRef.current) return;
    const previous = previousStageRef.current;
    previousStageRef.current = activeStageIndex;
    setExitingStageIndex(previous);
    const timer = setTimeout(() => setExitingStageIndex(null), 420);
    return () => clearTimeout(timer);
  }, [activeStageIndex, step]);

  const handleAnalyze = async () => {
    setLoading(true);
    setStep(mode === 'basic' ? 'analyzing' : 'deep-dive');
    setActiveProgress(0);
    setActiveStageIndex(0);
    previousStageRef.current = 0;
    setExitingStageIndex(null);
    let timer = null;
    
    try {
      if (mode === 'basic') {
        const res = await req('/zen-custom/analyze-basic', {
          method: 'POST',
          body: JSON.stringify({ prompt, max_questions: selectedDepth.questions }),
          timeoutMs: 45000,
        });
        setAnalysis(res);
        setStep('review');
      } else {
        const streamedSources = await streamDiscoverSources();
        const selectedKeys = new Set(selectedGmailSources.map((item) => item.insight_id));
        const discovered = streamedSources.filter((item) => !selectedKeys.has(item.insight_id));
        const nextSources = [...selectedGmailSources, ...discovered].slice(0, 20);
        setSources(nextSources);
        setSelectedSources(nextSources);
        setActiveProgress(100);
        setStep('sources');
      }
    } catch (err) {
      if (timer) clearInterval(timer);
      console.error(err);
      alert('Analysis failed. Please try again.');
      setStep('input');
    } finally {
      setLoading(false);
    }
  };

  const toggleSource = (source) => {
    const key = source.insight_id || source.url || source.title;
    setSelectedSources((prev) => (
      prev.find((item) => (item.insight_id || item.url || item.title) === key)
        ? prev.filter((item) => (item.insight_id || item.url || item.title) !== key)
        : [...prev, source]
    ));
  };

  const handleBuildContext = async () => {
    if (selectedSources.length === 0) {
      alert('Please select at least one source.');
      return;
    }
    setLoading(true);
    setStep('deep-dive');
    setActiveProgress(0);
    setActiveStageIndex(0);
    previousStageRef.current = 0;
    setExitingStageIndex(null);
    try {
      let res = null;
      await readZenStream(
        '/zen-custom/deep-dive/stream',
        { prompt, connectors, selected_sources: selectedSources, language: preferredLanguage() },
        (payload) => { res = payload.analysis; }
      );
      if (!res) throw new Error('Deep dive did not return analysis.');
      setAnalysis(res);
      setSkillMatrix(res?.skill_matrix || []);
      setActiveProgress(100);
      setStep('review');
    } catch (err) {
      console.error(err);
      alert('Analysis failed. Please try again.');
      setStep('sources');
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    setLoading(true);
    try {
      const res = await req('/zen-custom/create-session', {
        method: 'POST',
        body: JSON.stringify({
        prompt,
        mode,
        config: {
          target_role: getTargetRole(),
          max_questions: selectedDepth.questions,
          max_duration_min: selectedDepth.minutes,
          language: preferredLanguage(),
          master_context: analysis?.master_context,
          skill_matrix: skillMatrix
        }
        }),
        timeoutMs: 45000,
      });
      
      const { session_id } = res;
      navigate(`/zen-meet-interview/${session_id}`, {
        state: {
          interviewMode: 'voice',
          difficulty: 'mid-level',
          industry: 'Custom',
          role: getTargetRole(),
          customSetup: true,
        },
      });
      onClose();
    } catch (err) {
      console.error(err);
      alert('Failed to start session.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="custom-zen-modal-overlay">
      <div className="custom-zen-modal-content">
        <div className="custom-zen-progress" aria-label="Setup progress">
          <div className="custom-zen-progress-fill" style={{ width: `${progressValue}%` }} />
        </div>
        <div className="modal-header">
          <h2>Zen Interview Custom Setup</h2>
          <p className="zen-typewriter">{typewriterText}<span className="zen-typewriter-cursor">|</span></p>
        </div>

        {step === 'input' && (
          <>
            <div className="mode-toggle">
              <button 
                className={`mode-btn ${mode === 'basic' ? 'active' : ''}`}
                onClick={() => setMode('basic')}
              >
                Basic Mode
              </button>
              <button 
                className={`mode-btn ${mode === 'advanced' ? 'active' : ''}`}
                onClick={() => setMode('advanced')}
              >
                Advanced Mode
              </button>
            </div>

            <div className="setup-form">
              <div className="input-group">
                <label>Interview Goal / JD Description</label>
                <textarea 
                  className="custom-input"
                  placeholder="e.g., Senior Frontend Engineer at Google, focusing on React and System Design..."
                  rows={5}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </div>

              {mode === 'advanced' && (
                <div className="input-group connected-apps-section">
                  <div className="connected-apps-heading">
                    <div>
                      <label>Connected Apps</label>
                      <p>Choose the apps Zen can use for interview context.</p>
                    </div>
                    <button
                      type="button"
                      className="add-app-button"
                      onClick={openConnectedApps}
                      title="Add connected app"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                  <div className="connector-grid">
                    {availableConnectors.map((app) => {
                      const { id, name } = app;
                      const ConnectorIcon = app.Icon;
                      const selected = connectors.includes(id);
                      const connected = Boolean(appStates[id]?.connected);
                      const pickedCount = id === 'gmail' ? selectedGmailEmails.length : 0;
                      return (
                        <div
                          key={id}
                          role="button"
                          tabIndex={0}
                          className={`connector-card ${selected ? 'selected' : ''} ${!connected ? 'not-connected' : ''}`}
                          onClick={() => handleToggleConnector(id)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              handleToggleConnector(id);
                            }
                          }}
                        >
                          <span className="connector-icon"><ConnectorIcon size={20} strokeWidth={2} /></span>
                          <span className="connector-copy">
                            <strong>{name}</strong>
                            <small>{connected ? (pickedCount ? `${pickedCount} emails selected` : (selected ? 'Enabled for this interview' : 'Disabled for this interview')) : 'Connect in Profile'}</small>
                          </span>
                          {id === 'gmail' && (
                            <button
                              type="button"
                              className="connector-info-button"
                              onClick={openGmailPicker}
                              title="Chọn email Gmail cho bài phỏng vấn này"
                            >
                              <Info size={15} />
                            </button>
                          )}
                          <span className="connector-status">
                            {connected ? (selected ? <CheckCircle2 size={18} /> : <span className="empty-check" />) : <Plus size={17} />}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="input-group">
                <label>{mode === 'basic' ? 'Interview Depth' : 'Interview Duration'}</label>
                <div className="depth-grid">
                  {depthOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`depth-card ${depth === option.id ? 'selected' : ''}`}
                      onClick={() => setDepth(option.id)}
                    >
                      <span>{option.label}</span>
                      <small>{option.questions} questions</small>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="action-footer">
              <button className="btn-secondary" onClick={onClose}>Cancel</button>
              <button 
                className="btn-primary" 
                disabled={!prompt.trim() || loading}
                onClick={handleAnalyze}
              >
                {mode === 'basic' ? 'Analyze & Decompose' : 'Initiate Deep Dive'}
              </button>
            </div>
          </>
        )}

        {(step === 'analyzing' || step === 'deep-dive') && (
          <div className="deep-dive-container">
            <div className="modal-header">
              <h3>{mode === 'basic' ? 'Analyzing Goal...' : 'Deep Dive in Progress...'}</h3>
              <p className="typewriter-line">{mode === 'basic' ? 'Decomposing your goal into focused interview signals.' : 'Running staged search agents with source labels.'}</p>
            </div>
            <div className="zen-search-orbit">
              <button type="button" className="zen-search-core" disabled>
                {React.createElement(currentStage?.Icon || Search, { size: 30 })}
              </button>
              <div
                className="zen-orbit-ring"
                style={{
                  '--orbit-progress': `${activeProgress}%`,
                  '--ring-color': `rgba(0, 123, 255, ${Math.max(0.16, activeProgress / 100)})`,
                }}
              />
              <div className="zen-orbit-ripple" />
              <div className="zen-orbit-ripple ripple-two" />
              <div className="zen-progress-percent">{Math.round(activeProgress)}%</div>
            </div>
            <div className="active-stage-stack" aria-live="polite">
              {exitingStage && (
                <div key={`exit-${exitingStageIndex}-${exitingStage.label}`} className="stage-message exiting">
                  <span className="progress-step-icon">{React.createElement(exitingStage.Icon, { size: 18 })}</span>
                  <span className="stage-copy">
                    <strong>{exitingStage.label}</strong>
                    <small>Source: {exitingStage.source}</small>
                  </span>
                </div>
              )}
              <div key={`active-${activeStageIndex}-${currentStage?.label}`} className="stage-message entering">
                <span className="progress-step-icon">{React.createElement(currentStage?.Icon || Search, { size: 18 })}</span>
                <span className="stage-copy">
                  <strong>{currentStage?.label}</strong>
                  <small>Source: {currentStage?.source}</small>
                </span>
              </div>
            </div>
            <div className="stage-timeline" aria-label="Search stage timeline">
              {activeStages.map((stage, index) => (
                <span
                  key={`${stage.source}-${stage.label}`}
                  className={`stage-dot ${index < activeStageIndex ? 'done' : ''} ${index === activeStageIndex ? 'current' : ''}`}
                  title={`${stage.source}: ${stage.label}`}
                />
              ))}
            </div>
          </div>
        )}

        {step === 'sources' && (
          <div className="sources-review">
            <div className="step-header-flex">
              <div>
              <h3>Chọn thông tin quan trọng cho Master Context</h3>
                <p>Agent đã phân rã JD, tìm thị trường, đọc LinkedIn/MCP nếu có kết nối, rồi rút ra top insight có nhãn nguồn rõ ràng.</p>
              </div>
              <div className="source-count">{selectedSources.length}/{sources.length}</div>
            </div>
            <div className="zen-sources-grid">
              {sources.map((source, idx) => {
                const sourceKey = source.insight_id || source.url || source.title;
                const selected = selectedSources.find((item) => (item.insight_id || item.url || item.title) === sourceKey);
                return (
                  <button
                    key={sourceKey || `${source.title}-${idx}`}
                    type="button"
                    className={`zen-source-card ${selected ? 'selected' : ''}`}
                    onClick={() => toggleSource(source)}
                  >
                    <span className="zen-source-icon">
                      {(source.source_name || '').toLowerCase().includes('linkedin') ? <FileBadge size={20} /> : <Globe size={20} />}
                    </span>
                    <span className="zen-source-info">
                      <strong>{source.title || 'Untitled insight'}</strong>
                      <small>{source.summary || source.snippet || source.url}</small>
                      <em>Source: {source.source_name || source.source_type || 'Web'}</em>
                    </span>
                    <span className="source-checkbox"><Check size={17} strokeWidth={3} /></span>
                  </button>
                );
              })}
            </div>
            <div className="action-footer">
              <button className="btn-secondary" onClick={() => setStep('input')}>Back</button>
              <button className="btn-primary" onClick={handleBuildContext} disabled={loading || selectedSources.length === 0}>
                Build Master Context
              </button>
            </div>
          </div>
        )}

        {step === 'review' && (
          <div className="review-container">
            <div className="modal-header">
              <h3>Analysis Complete</h3>
              <p>{analysis?.role_analysis || analysis?.target_role || analysis?.deep_dive_summary}</p>
            </div>

            {mode === 'basic' ? (
              <div className="knowledge-areas">
                <label>Identified Knowledge Areas:</label>
                <div className="connector-grid">
                  {analysis?.knowledge_areas?.map((area, i) => (
                    <div key={i} className="connector-card">
                      <span>{area.area}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="skill-matrix">
                {skillMatrix.map((item, i) => (
                  <div key={i} className="skill-card">
                    <div className="skill-badges">
                      <span className="skill-badge">{item.category}</span>
                      <span className="skill-badge">{item.level}</span>
                    </div>
                    <h4>{item.skill}</h4>
                    <p className="skill-source">Source: {item.source}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="action-footer">
              <button className="btn-secondary" onClick={() => setStep('input')}>Back</button>
              <button className="btn-primary" onClick={handleStart}>
                Start Interview Session
              </button>
            </div>
          </div>
        )}

        {gmailPickerOpen && (
          <div className="gmail-picker-overlay" onClick={() => setGmailPickerOpen(false)}>
            <div className="gmail-picker-modal" onClick={(event) => event.stopPropagation()}>
              <div className="gmail-picker-header">
                <div>
                  <h3>Gmail interview context</h3>
                  <p>Chọn email tuyển dụng, JD hoặc lịch phỏng vấn để Zen dùng làm ngữ cảnh.</p>
                </div>
                <button type="button" className="gmail-picker-close" onClick={() => setGmailPickerOpen(false)}>
                  <X size={18} />
                </button>
              </div>

              <div className="gmail-search-row">
                <div className="gmail-search-box">
                  <Search size={17} />
                  <input
                    value={gmailQuery}
                    onChange={(event) => setGmailQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') searchGmailContext();
                    }}
                    placeholder="Search recruiter, company, role, JD..."
                  />
                </div>
                <button type="button" className="btn-primary gmail-search-button" onClick={() => searchGmailContext()} disabled={gmailLoading}>
                  {gmailLoading ? 'Searching...' : 'Search'}
                </button>
              </div>

              {gmailError && <div className="gmail-error">{gmailError}</div>}

              <div className="gmail-results-list">
                {gmailLoading && gmailResults.length === 0 ? (
                  <div className="gmail-empty-state">Đang hỏi Groq Gmail và đọc các mail liên quan...</div>
                ) : gmailResults.length === 0 ? (
                  <div className="gmail-empty-state">Chưa thấy email phù hợp. Thử tìm theo tên công ty, recruiter hoặc role.</div>
                ) : gmailResults.map((email) => {
                  const key = email.message_id || email.id;
                  const checked = selectedGmailEmails.some((item) => (item.message_id || item.id) === key);
                  return (
                    <button
                      type="button"
                      key={key}
                      className={`gmail-result-card ${checked ? 'selected' : ''}`}
                      onClick={() => toggleGmailEmail(email)}
                    >
                      <span className="gmail-result-check"><Check size={16} strokeWidth={3} /></span>
                      <span className="gmail-result-copy">
                        <strong>{email.subject || 'Untitled email'}</strong>
                        <small>{email.from || 'Unknown sender'}{email.date ? ` · ${email.date}` : ''}</small>
                        <em>{email.snippet || email.body_preview || 'No preview available'}</em>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="gmail-picker-footer">
                <span>{selectedGmailEmails.length} email selected</span>
                <button type="button" className="btn-primary" onClick={() => setGmailPickerOpen(false)}>
                  Use selected emails
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomZenSetupModal;
