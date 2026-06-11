import React, { useState, useEffect, useRef } from 'react';
import { X, Search, Globe, Video, Check, ChevronRight, Sparkles, Loader2, Info, Lightbulb, Zap, Rocket, Circle } from 'lucide-react';
import { req } from '../../services/core/http';
import './CustomPathModal.css';

const MOTIVATIONAL_PHRASES = [
  "Bạn muốn chinh phục kiến thức nào hôm nay?",
  "Hãy để AI thiết kế lộ trình sự nghiệp cho riêng bạn.",
  "Mục tiêu tiếp theo của bạn là gì?",
  "Biến mọi chủ đề khó nhằn thành bài học dễ hiểu.",
  "Chạm tay vào giấc mơ nghề nghiệp với lộ trình thông minh."
];

export default function CustomPathModal({ isOpen, onClose }) {
  const [step, setStep] = useState(0);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [typewriterText, setTypewriterText] = useState('');
  const [phraseIndex, setPhraseIndex] = useState(0);
  
  // Progress states for Step 1
  const [searchProgress, setSearchProgress] = useState(0);
  const [searchStatus, setSearchStatus] = useState('Đang phân tích yêu cầu...');

  // Data states
  const [sources, setSources] = useState([]);
  const [selectedSources, setSelectedSources] = useState([]);
  const [researchGraph, setResearchGraph] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [outline, setOutline] = useState(null);
  const [selectedToc, setSelectedToc] = useState({});
  const [openInfo, setOpenInfo] = useState('');
  const [courseName, setCourseName] = useState('');
  const [courseVisibility, setCourseVisibility] = useState('private');
  const [finalPathId, setFinalPathId] = useState(null);
  const [shareCode, setShareCode] = useState('');
  const [setupProgress, setSetupProgress] = useState(0);
  const [setupStatus, setSetupStatus] = useState('Đang chuẩn bị setup khóa học...');

  const progressInterval = useRef(null);
  const pollingStopped = useRef(false);

  // Typewriter effect
  useEffect(() => {
    if (!isOpen || step !== 0) return;
    let currentText = "";
    let isDeleting = false;
    let charIndex = 0;
    let timer;
    const type = () => {
      const fullText = MOTIVATIONAL_PHRASES[phraseIndex];
      if (isDeleting) {
        currentText = fullText.substring(0, charIndex - 1);
        charIndex--;
      } else {
        currentText = fullText.substring(0, charIndex + 1);
        charIndex++;
      }
      setTypewriterText(currentText);
      let typeSpeed = isDeleting ? 30 : 60;
      if (!isDeleting && charIndex === fullText.length) {
        typeSpeed = 2000;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        setPhraseIndex((prev) => (prev + 1) % MOTIVATIONAL_PHRASES.length);
        typeSpeed = 500;
      }
      timer = setTimeout(type, typeSpeed);
    };
    timer = setTimeout(type, 500);
    return () => clearTimeout(timer);
  }, [isOpen, step, phraseIndex]);

  useEffect(() => {
    if (!isOpen) pollingStopped.current = true;
    return () => { pollingStopped.current = true; };
  }, [isOpen]);

  if (!isOpen) return null;

  // --- Actions ---

  const startProgressSimulation = () => {
    setSearchProgress(0);
    setSearchStatus('Đang phân tích và bóc tách yêu cầu...');
    let current = 0;
    progressInterval.current = setInterval(() => {
      if (current < 30) {
        current += Math.random() * 5;
        if (current >= 30) {
          current = 30;
          setSearchStatus('Đang truy xuất dữ liệu từ Web & YouTube...');
        }
      } else if (current < 95) {
        current += Math.random() * 2;
      }
      setSearchProgress(Math.min(current, 99));
    }, 400);
  };

  const stopProgressSimulation = (success = true) => {
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
    if (success) setSearchProgress(100);
  };

  const handleStartAnalysis = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setStep(1);
    setError('');
    setSources([]);
    setSelectedSources([]);
    setResearchGraph(null);
    setAnalysis(null);
    pollingStopped.current = false;
    setSearchProgress(3);
    setSearchStatus('Đang khởi động deep graph search...');
    try {
      const started = await req('/custom-generator/deep-analyze', {
        method: 'POST',
        body: JSON.stringify({ prompt }),
        timeoutMs: 30000
      });
      let job = started;
      for (let attempt = 0; attempt < 180; attempt += 1) {
        if (pollingStopped.current) return;
        await new Promise((resolve) => setTimeout(resolve, attempt < 4 ? 900 : 1500));
        job = await req(`/custom-generator/jobs/${started.job_id}`, { timeoutMs: 30000 });
        setSearchProgress(Number(job.progress || 0));
        setSearchStatus(job.phase || 'Đang nghiên cứu nguồn...');
        if (job.status === 'completed') {
          const nextSources = job.sources || [];
          setSources(nextSources);
          setSelectedSources(nextSources);
          setResearchGraph(job.research_graph || null);
          setAnalysis(job.analysis || null);
          setStep(2);
          return;
        }
        if (job.status === 'failed') {
          throw new Error(job.error || 'Deep graph search thất bại.');
        }
      }
      throw new Error('Deep graph search quá lâu. Vui lòng thử lại.');
    } catch (err) {
      setError(err?.message || 'Không thể phân tích yêu cầu. Vui lòng thử lại.');
      setStep(0);
    } finally {
      setLoading(false);
    }
  };

  const handleSynthesize = async () => {
    if (selectedSources.length === 0) {
      setError('Vui lòng chọn ít nhất một nguồn tài liệu.');
      return;
    }
    setLoading(true);
    setStep(3);
    setError('');
    try {
      const resp = await req('/custom-generator/synthesize', { 
        method: 'POST',
        body: JSON.stringify({ prompt, selected_sources: selectedSources, research_graph: researchGraph || {} }),
        timeoutMs: 120000
      });
      const nextOutline = normalizeOutline(resp);
      setOutline(nextOutline);
      setCourseName(nextOutline.name || '');
      setCourseVisibility(nextOutline.visibility || 'private');
      setSelectedToc(makeInitialTocSelection(nextOutline));
      setOpenInfo('');
      setStep(4);
    } catch (err) {
      setError(err?.message || 'Lỗi khi tổng hợp bài học.');
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCourse = async () => {
    const outlineToCreate = {
      ...filterOutlineBySelection(outline, selectedToc),
      name: (courseName || outline?.name || '').trim(),
      visibility: courseVisibility,
    };
    if (!outlineToCreate?.lessons?.length) {
      setError('Vui lòng chọn ít nhất một phần trong mục lục.');
      return;
    }
    setLoading(true);
    setStep(5);
    setError('');
    setSetupProgress(3);
    setSetupStatus('Đang chuẩn bị setup khóa học...');
    try {
      const started = await req('/custom-generator/create-setup', {
        method: 'POST',
        body: JSON.stringify({ outline: outlineToCreate }),
        timeoutMs: 30000,
      });
      let job = started;
      for (let attempt = 0; attempt < 240; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, attempt < 5 ? 1000 : 1800));
        job = await req(`/custom-generator/create-jobs/${started.job_id}`, { timeoutMs: 30000 });
        setSetupProgress(Number(job.progress || 0));
        setSetupStatus(job.phase || 'Đang tải video và lưu khóa học...');
        if (job.status === 'completed') {
          setFinalPathId(job.path_id);
          setShareCode(job.share_code || '');
          setStep(6);
          return;
        }
        if (job.status === 'failed') {
          throw new Error(job.error || 'Setup khóa học thất bại.');
        }
      }
      throw new Error('Setup khóa học quá lâu. Vui lòng thử lại.');
    } catch (err) {
      setError(err?.message || 'Lỗi khi lưu khóa học.');
      setStep(4);
    } finally {
      setLoading(false);
    }
  };

  const toggleSource = (source) => {
    if (selectedSources.find(s => s.url === source.url)) {
      setSelectedSources(selectedSources.filter(s => s.url !== source.url));
    } else {
      setSelectedSources([...selectedSources, source]);
    }
  };

  const toggleLesson = (lessonIndex) => {
    const lesson = outline?.lessons?.[lessonIndex];
    if (!lesson) return;
    setSelectedToc((prev) => {
      const lessonKey = `l-${lessonIndex}`;
      const nextLessonValue = !prev[lessonKey];
      const next = { ...prev, [lessonKey]: nextLessonValue };
      (lesson.subsections || []).forEach((_, subIndex) => {
        next[`l-${lessonIndex}-s-${subIndex}`] = nextLessonValue;
      });
      return next;
    });
  };

  const toggleSubsection = (lessonIndex, subIndex) => {
    const lesson = outline?.lessons?.[lessonIndex];
    if (!lesson) return;
    setSelectedToc((prev) => {
      const subKey = `l-${lessonIndex}-s-${subIndex}`;
      const next = { ...prev, [subKey]: !prev[subKey] };
      next[`l-${lessonIndex}`] = (lesson.subsections || []).some((_, idx) => next[`l-${lessonIndex}-s-${idx}`]);
      return next;
    });
  };

  const toggleInfo = (key) => {
    setOpenInfo((current) => current === key ? '' : key);
  };

  // --- Render Helpers ---

  const renderCircularProgress = () => {
    const radius = 60;
    const stroke = 8;
    const normalizedRadius = radius - stroke * 2;
    const circumference = normalizedRadius * 2 * Math.PI;
    const strokeDashoffset = circumference - (searchProgress / 100) * circumference;
    
    // Calculate dynamic opacity (min 0.2, max 1.0)
    const dynamicOpacity = 0.2 + (searchProgress / 100) * 0.8;

    return (
      <div className="circular-progress-wrap" style={{ opacity: dynamicOpacity }}>
        <svg height={radius * 2} width={radius * 2}>
          <circle stroke="#f3f4f6" fill="transparent" strokeWidth={stroke} r={normalizedRadius} cx={radius} cy={radius} />
          <circle stroke="url(#progress-gradient)" fill="transparent" strokeWidth={stroke} strokeDasharray={circumference + ' ' + circumference} style={{ strokeDashoffset }} strokeLinecap="round" r={normalizedRadius} cx={radius} cy={radius} className="progress-circle-bar" />
          <defs><linearGradient id="progress-gradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#86efac" /><stop offset="100%" stopColor="#10a37f" /></linearGradient></defs>
        </svg>
        <div className="search-icon-center"><Search size={36} color="#10a37f" strokeWidth={2.5} /></div>
        <div className="pulse-ripple"></div>
        <div className="pulse-ripple delay-1"></div>
        <div className="pulse-ripple delay-2"></div>
        <div className="progress-percent-abs">{Math.round(searchProgress)}%</div>
      </div>
    );
  };

  const stepsInfo = [
    { name: 'Khởi tạo', percent: 5 },
    { name: 'Tìm kiếm', percent: 30 },
    { name: 'Chọn nguồn', percent: 50 },
    { name: 'Tổng hợp', percent: 75 },
    { name: 'Xem trước', percent: 90 },
    { name: 'Hoàn tất', percent: 100 }
  ];
  const currentStepInfo = stepsInfo[step] || stepsInfo[stepsInfo.length - 1];

  function normalizeOutline(raw) {
    const sourceGraph = raw?.research_graph || researchGraph || {};
    const sectionLessons = Array.isArray(raw?.sections) && raw.sections.length
      ? raw.sections.flatMap((section, sectionIndex) => (
          (section.lessons || []).map((lesson) => ({
            ...lesson,
            _sectionTitle: section.title,
            _sectionDescription: section.description,
            _sectionIndex: sectionIndex,
          }))
        ))
      : [];
    const lessons = sectionLessons.length ? sectionLessons : (Array.isArray(raw?.lessons) ? raw.lessons : []);
    return {
      ...raw,
      research_graph: sourceGraph,
      lessons: lessons.map((lesson) => {
        const keyPoints = Array.isArray(lesson.key_points) ? lesson.key_points : [];
        const subsections = Array.isArray(lesson.subsections) && lesson.subsections.length
          ? lesson.subsections
          : keyPoints.slice(0, 4).map((point) => ({
              title: point,
              summary: lesson.content_summary || lesson.description || '',
              estimated_minutes: Math.max(5, Math.round((lesson.estimated_minutes || 15) / Math.max(1, keyPoints.length || 3))),
              key_points: [point],
            }));
        return {
          ...lesson,
          source_ids: Array.isArray(lesson.source_ids) ? lesson.source_ids : [],
          practice_questions: Array.isArray(lesson.practice_questions) ? lesson.practice_questions : [],
          focus_keywords: Array.isArray(lesson.focus_keywords) ? lesson.focus_keywords : [],
          subsections: subsections.slice(0, 4).map((sub) => ({
            title: sub.title || 'Nội dung học',
            summary: sub.summary || sub.description || lesson.content_summary || lesson.description || '',
            estimated_minutes: sub.estimated_minutes || 5,
            key_points: Array.isArray(sub.key_points) ? sub.key_points : [],
          })),
        };
      }),
    };
  }

  function makeInitialTocSelection(nextOutline) {
    const selected = {};
    (nextOutline?.lessons || []).forEach((lesson, lessonIndex) => {
      selected[`l-${lessonIndex}`] = true;
      (lesson.subsections || []).forEach((_, subIndex) => {
        selected[`l-${lessonIndex}-s-${subIndex}`] = true;
      });
    });
    return selected;
  }

  function filterOutlineBySelection(currentOutline, selection) {
    if (!currentOutline) return currentOutline;
    const lessons = (currentOutline.lessons || [])
      .map((lesson, lessonIndex) => {
        const subsections = (lesson.subsections || []).filter((_, subIndex) => selection[`l-${lessonIndex}-s-${subIndex}`]);
        if (!selection[`l-${lessonIndex}`] || subsections.length === 0) return null;
        return {
          ...lesson,
          subsections,
          key_points: subsections.flatMap((sub) => sub.key_points?.length ? sub.key_points : [sub.title]).filter(Boolean),
          content_summary: [lesson.content_summary, ...subsections.map((sub) => `${sub.title}: ${sub.summary}`)].filter(Boolean).join('\n\n'),
        };
      })
      .filter(Boolean);
    const sections = Array.isArray(currentOutline.sections) && currentOutline.sections.length
      ? currentOutline.sections.map((section, sectionIndex) => ({
          ...section,
          lessons: lessons.filter((lesson) => lesson._sectionIndex === sectionIndex),
        })).filter((section) => section.lessons.length > 0)
      : [];
    return { ...currentOutline, lessons, sections };
  }

  function sourceScore(source) {
    const raw = Number(source.quality_score || 0) * 0.45
      + Number(source.relevance_score || 0) * 0.4
      + Number(source.freshness_score || 0) * 0.15;
    return Math.round(Math.max(0, Math.min(1, raw || 0)) * 100);
  }

  function groupedLessonsForPreview() {
    const map = new Map();
    (outline?.lessons || []).forEach((lesson, lessonIndex) => {
      const title = lesson._sectionTitle || lesson.title || 'Course Content';
      if (!map.has(title)) {
        map.set(title, {
          title,
          description: lesson._sectionDescription || '',
          sectionIndex: lesson._sectionIndex ?? map.size,
          items: [],
        });
      }
      map.get(title).items.push({ lesson, lessonIndex });
    });
    return Array.from(map.values());
  }

  return (
    <div className="custom-lp-overlay" onClick={onClose}>
      <div className="custom-lp-modal" onClick={e => e.stopPropagation()}>
        <div className="custom-lp-progress-wrapper">
          <div className="custom-lp-progress-container">
            <div className="custom-lp-progress-bar" style={{ width: `${currentStepInfo.percent}%` }} />
          </div>
        </div>
        
        <div className="custom-lp-header">
          <div className="header-logo">
            <div className="logo-icon"><Rocket size={20} color="#fff" /></div>
            <h2>Lộ trình Học tập Thông minh</h2>
          </div>
          <button className="custom-lp-close" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="custom-lp-content">
          <div className="custom-lp-inner-container">
            {error && (
              <div className="custom-lp-error-alert dynamic-shake">
                <Info size={18} />
                <span>{error}</span>
              </div>
            )}

            {step === 0 && (
              <div className="custom-lp-step0">
                <h1 className="step0-title">{typewriterText}<span className="typewriter-cursor">|</span></h1>
                <p className="step0-subtitle">Nhập mục tiêu sự nghiệp. AI Agent sẽ quét Web & YouTube để tạo lộ trình tối ưu.</p>
                
                <div className="step0-input-box">
                  <textarea 
                    className="step0-textarea"
                    placeholder="Ví dụ: Tôi muốn học cách phỏng vấn vị trí Backend Engineering tại Panasonic..."
                    value={prompt}
                    onChange={e => setPrompt(e.target.value)}
                    autoFocus
                  />
                  <div className="step0-spark">
                    <Sparkles size={20} color="#10a37f" />
                  </div>
                </div>

                <div className="quick-suggestions">
                  <span>Gợi ý:</span>
                  <button onClick={() => setPrompt("Luyện phỏng vấn Backend Engineering")}>Backend</button>
                  <button onClick={() => setPrompt("Học Python cho Data Analysis")}>Data Analysis</button>
                  <button onClick={() => setPrompt("Luyện phỏng vấn System Design")}>System Design</button>
                  <button onClick={() => setPrompt("Frontend với React & Next.js")}>React Next.js</button>
                </div>

                <div className="step0-motivation-list">
                  <div className="motivation-item">
                    <Zap size={22} color="#10a37f" />
                    <div><strong>Nhanh chóng</strong><p>Có lộ trình sau vài giây</p></div>
                  </div>
                  <div className="motivation-item">
                    <Globe size={22} color="#10a37f" />
                    <div><strong>Đa dạng</strong><p>Video, Tài liệu & Bài tập</p></div>
                  </div>
                  <div className="motivation-item">
                    <Lightbulb size={22} color="#10a37f" />
                    <div><strong>Cá nhân</strong><p>Dành riêng cho bạn</p></div>
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="custom-lp-loading-step centered-full">
                {renderCircularProgress()}
                <div className="loading-text-flip-container">
                  <h3 key={searchStatus} className="loading-title-main float-in-animation">{searchStatus}</h3>
                </div>
                <p className="loading-desc-main">AI đang tổng hợp dữ liệu toàn cầu để xây dựng kiến thức tốt nhất cho mục tiêu của bạn.</p>
              </div>
            )}

            {step === 2 && (
              <div className="custom-lp-sources-step">
                <div className="step-header-flex">
                  <h3>Nguồn tài liệu được đề xuất</h3>
                  <div className="source-count">{selectedSources.length}/{sources.length}</div>
                </div>
                <div className="custom-lp-sources-grid">
                  {sources.map((source, idx) => (
                    <button
                      key={source.url || idx} 
                      type="button"
                      className={`source-card ripple ${selectedSources.find(s => s.url === source.url) ? 'selected' : ''}`}
                      onClick={() => toggleSource(source)}
                    >
                      {source.thumbnail && (
                        <img className="source-thumb" src={source.thumbnail} alt="" loading="lazy" />
                      )}
                      <div className="source-icon">
                        {source.source_type === 'youtube' ? <Video size={22} color="#ff0000" /> : <Globe size={22} color="#10a37f" />}
                      </div>
                      <div className="source-info">
                        <h4>{source.title}</h4>
                        <p>{source.snippet}</p>
                        <div className="source-meta-row">
                          <span>{source.domain || source.provider || source.source_type}</span>
                          {source.duration ? <span>{source.duration}</span> : null}
                          <span>{sourceScore(source)} điểm</span>
                        </div>
                      </div>
                      <span className="source-checkbox" aria-hidden="true">
                        <Check size={18} strokeWidth={3} />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="custom-lp-loading-step centered-full">
                <div className="brain-loading">
                  <Sparkles size={40} color="#10a37f" className="sparkle-float" />
                  <div className="brain-grid">
                    {[...Array(9)].map((_, i) => <div key={i} className="grid-dot"></div>)}
                  </div>
                </div>
                <h3 className="loading-title-main">Đang biên soạn lộ trình...</h3>
                <p className="loading-desc-main">Sắp xếp các học phần theo thứ tự logic và chuẩn bị bài tập thực hành.</p>
              </div>
            )}

            {step === 5 && (
              <div className="custom-lp-loading-step centered-full setup-progress-step">
                <div
                  className="setup-progress-ring"
                  style={{
                    background: `conic-gradient(#10a37f 0deg, #99f6e4 ${Math.round(setupProgress * 3.6)}deg, #e2e8f0 ${Math.round(setupProgress * 3.6)}deg)`,
                  }}
                >
                  <div className="setup-progress-value">{Math.round(setupProgress)}%</div>
                </div>
                <h3 className="loading-title-main">{setupStatus}</h3>
                <p className="loading-desc-main">
                  Đang tải video phỏng vấn, đẩy lên MinIO và chèn nội dung vào khóa học. Hoàn tất toàn bộ rồi mới chuyển tiếp.
                </p>
                <div className="setup-progress-bar">
                  <div style={{ width: `${Math.max(0, Math.min(100, setupProgress))}%` }} />
                </div>
              </div>
            )}

            {step === 4 && outline && (
              <div className="custom-lp-preview-step">
                <div className="preview-hero">
                  <div className="preview-category-tag">{outline.category}</div>
                  <label className="course-name-editor">
                    <span>Tên khóa học</span>
                    <input
                      value={courseName}
                      onChange={(event) => setCourseName(event.target.value)}
                      placeholder="Đặt tên khóa học"
                    />
                  </label>
                  <div className="course-visibility-editor">
                    <span>Quyền hiển thị</span>
                    <div className="visibility-options">
                      {[
                        { value: 'private', label: 'Private', desc: 'Chỉ bạn xem được' },
                        { value: 'unlisted', label: 'Share link', desc: 'Không lên catalog, chia sẻ bằng link' },
                        { value: 'public', label: 'Public', desc: 'Hiện trong catalog' },
                      ].map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          className={`visibility-option ${courseVisibility === option.value ? 'active' : ''}`}
                          onClick={() => setCourseVisibility(option.value)}
                        >
                          <strong>{option.label}</strong>
                          <small>{option.desc}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                  <p>{outline.description}</p>
                </div>
                <div className="toc-shell">
                  <div className="toc-header">
                    <div>
                      <h3>Mục lục khóa học</h3>
                      <p>{groupedLessonsForPreview().length} phần chính, chọn các bài bạn muốn đưa vào lộ trình.</p>
                      {analysis?.company || analysis?.interview_type ? (
                        <p className="toc-research-note">
                          Graph search: {analysis.company || 'general'} · {analysis.interview_type || 'interview'} · {researchGraph?.source_count || sources.length} nguồn
                        </p>
                      ) : null}
                    </div>
                    <div className="toc-selected-count">
                      {Object.entries(selectedToc).filter(([key, value]) => key.includes('-s-') && value).length} mục con
                    </div>
                  </div>
                  <div className="toc-list">
                    {groupedLessonsForPreview().map((group) => (
                      <div key={`${group.title}-${group.sectionIndex}`} className="toc-section-group">
                        <div className="toc-section-heading">
                          <strong>{group.sectionIndex + 1}. {group.title}</strong>
                          {group.description ? <span>{group.description}</span> : null}
                        </div>
                        {group.items.map(({ lesson, lessonIndex }) => {
                          const lessonKey = `l-${lessonIndex}`;
                          const lessonInfoOpen = openInfo === lessonKey;
                      return (
                        <div key={`${lesson.title}-${lessonIndex}`} className="toc-section">
                          <div className="toc-row toc-row-parent">
                            <button
                              type="button"
                              className={`toc-check ${selectedToc[lessonKey] ? 'checked' : ''}`}
                              onClick={() => toggleLesson(lessonIndex)}
                              aria-label={`Chọn ${lesson.title}`}
                            >
                              {selectedToc[lessonKey] ? <Check size={15} strokeWidth={3} /> : <Circle size={13} />}
                            </button>
                            <div className="toc-index">{group.sectionIndex + 1}.{group.items.findIndex((item) => item.lessonIndex === lessonIndex) + 1}</div>
                            <div className="toc-main">
                              <h4>{lesson.title}</h4>
                              <p>{lesson.description}</p>
                            </div>
                            <div className="toc-meta">{lesson.estimated_minutes || 15} phút</div>
                            <button
                              type="button"
                              className={`toc-info ${lessonInfoOpen ? 'active' : ''}`}
                              onClick={() => toggleInfo(lessonKey)}
                              aria-label="Xem tóm tắt phần học"
                            >
                              <Info size={16} />
                            </button>
                          </div>
                          {lessonInfoOpen && (
                            <div className="toc-summary toc-summary-parent">
                              {lesson.content_summary || lesson.description}
                            </div>
                          )}
                          <div className="toc-children">
                            {(lesson.subsections || []).slice(0, 4).map((sub, subIndex) => {
                              const subKey = `l-${lessonIndex}-s-${subIndex}`;
                              const subInfoOpen = openInfo === subKey;
                              return (
                                <div key={`${sub.title}-${subIndex}`} className="toc-child-wrap">
                                  <div className="toc-row toc-row-child">
                                    <button
                                      type="button"
                                      className={`toc-check ${selectedToc[subKey] ? 'checked' : ''}`}
                                      onClick={() => toggleSubsection(lessonIndex, subIndex)}
                                      aria-label={`Chọn ${sub.title}`}
                                    >
                                      {selectedToc[subKey] ? <Check size={14} strokeWidth={3} /> : <Circle size={12} />}
                                    </button>
                                    <div className="toc-branch" />
                                    <div className="toc-child-index">{group.sectionIndex + 1}.{group.items.findIndex((item) => item.lessonIndex === lessonIndex) + 1}.{subIndex + 1}</div>
                                    <div className="toc-main">
                                      <h5>{sub.title}</h5>
                                      <p>{sub.summary}</p>
                                    </div>
                                    <div className="toc-meta">{sub.estimated_minutes || 5} phút</div>
                                    <button
                                      type="button"
                                      className={`toc-info ${subInfoOpen ? 'active' : ''}`}
                                      onClick={() => toggleInfo(subKey)}
                                      aria-label="Xem nội dung mục con"
                                    >
                                      <Info size={15} />
                                    </button>
                                  </div>
                                  {subInfoOpen && (
                                    <div className="toc-summary toc-summary-child">
                                      {sub.summary}
                                      {sub.key_points?.length > 0 && (
                                        <ul>
                                          {sub.key_points.map((point, pointIndex) => <li key={`${point}-${pointIndex}`}>{point}</li>)}
                                        </ul>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="custom-lp-loading-step centered-full success-step">
                <div className="success-rocket-wrap"><Rocket size={50} color="#fff" /></div>
                <h3>Lộ trình đã sẵn sàng!</h3>
                <p>Khám phá ngay để bắt đầu hành trình của bạn.</p>
                {shareCode && (
                  <div className="share-code-box">
                    <span>Share code</span>
                    <strong>{shareCode}</strong>
                  </div>
                )}
                <button className="btn-finish" onClick={() => window.location.href = `/course/${finalPathId}`}>Bắt đầu ngay <ChevronRight size={20} /></button>
              </div>
            )}
          </div>
        </div>

        <div className="custom-lp-footer">
          <div className="footer-left">
            {step > 0 && step < 6 && step !== 1 && step !== 3 && step !== 5 && (
               <button className="btn-back" onClick={() => setStep(prev => prev - 2)}>Quay lại</button>
            )}
          </div>
          <div className="footer-right">
            {step === 0 && (
              <button className="btn-next btn-glow" onClick={handleStartAnalysis} disabled={!prompt.trim() || loading}>
                {loading ? <Loader2 className="spin" size={20} /> : 'Tiếp tục'} {!loading && <ChevronRight size={20} />}
              </button>
            )}
            {step === 2 && (
              <button className="btn-next btn-glow" onClick={handleSynthesize} disabled={selectedSources.length === 0 || loading}>
                {loading ? <Loader2 className="spin" size={20} /> : 'Tạo lộ trình'} {!loading && <Sparkles size={20} />}
              </button>
            )}
            {step === 4 && (
              <button className="btn-next" onClick={handleCreateCourse} disabled={outline?.lessons?.length === 0 || loading}>
                {loading ? <Loader2 className="spin" size={20} /> : 'Hoàn tất'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
