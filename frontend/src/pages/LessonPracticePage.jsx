import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Loader, Mic, Sparkles } from 'lucide-react';
import { getLesson, getLearningPathDetail } from '../services/learning_path/api_learning_path';
import { createSession } from '../services/dashboard/api_dashboard';
import { useAuth } from '../contexts/authContext';

const BRAND_BLUE = '#0056d2';

const LANGUAGES = [
  { id: 'vi', label: 'Tiếng Việt' },
  { id: 'en', label: 'English' },
  { id: 'zh', label: '中文' },
];

function preferredLanguage() {
  if (typeof window === 'undefined') return 'vi';
  const value = window.localStorage.getItem('app_language') || 'vi';
  return ['vi', 'en', 'zh'].includes(value) ? value : 'vi';
}

const DIFFICULTIES = [
  { id: 'easy', label: 'Dễ', color: '#10b981' },
  { id: 'medium', label: 'Trung bình', color: '#f59e0b' },
  { id: 'hard', label: 'Khó', color: '#ef4444' },
];

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function summarizeContentItem(content) {
  const type = content?.content_type || '';
  if (type === 'research_graph') return '';
  const data = content?.content_data || {};
  const parts = [];

  if (data.title) parts.push(`Title: ${data.title}`);
  if (data.summary) parts.push(`Summary: ${data.summary}`);
  if (data.text) parts.push(`Text: ${data.text}`);
  if (data.question) parts.push(`Reflection: ${data.question}`);
  if (Array.isArray(data.questions)) {
    const questions = data.questions
      .map((item) => typeof item === 'string' ? item : item?.text || item?.question)
      .filter(Boolean)
      .slice(0, 4);
    if (questions.length) parts.push(`Questions: ${questions.join(' | ')}`);
  }
  if (Array.isArray(data.key_points)) parts.push(`Key points: ${data.key_points.slice(0, 6).join(', ')}`);
  if (Array.isArray(data.learning_objectives)) parts.push(`Objectives: ${data.learning_objectives.slice(0, 6).join(', ')}`);
  if (Array.isArray(data.transcript)) {
    const transcript = data.transcript
      .map((line) => typeof line === 'string' ? line : line?.text)
      .filter(Boolean)
      .slice(0, 12)
      .join(' ');
    if (transcript) parts.push(`Transcript excerpt: ${transcript}`);
  }

  const text = cleanText(parts.join(' | '));
  return text ? `[${type || 'content'}] ${text.slice(0, 900)}` : '';
}

function buildStagePracticeContext({ pathId, path, section, stage, lessonDetails }) {
  const sectionTitle = section?.title || `Stage ${stage}`;
  const lines = [
    `Learning path stage interview practice`,
    `Path: ${path?.name || pathId}`,
    `Target role: ${path?.target_role || 'Backend Engineer'}`,
    `Track category: ${path?.category || 'interview practice'}`,
    `Stage: ${stage}`,
    `Section: ${sectionTitle}`,
    `Instruction: Ask interview questions only from the lessons in this stage/section. Do not drift to later stages.`,
  ];

  lessonDetails.forEach((detail, index) => {
    const lesson = detail?.lesson || {};
    lines.push(`Lesson ${index + 1}: ${lesson.title || 'Untitled lesson'}`);
    if (lesson.description) lines.push(`Lesson description: ${lesson.description}`);
    const contentSummaries = (detail?.contents || [])
      .map(summarizeContentItem)
      .filter(Boolean)
      .slice(0, 5);
    if (contentSummaries.length) {
      lines.push(`Lesson learning material: ${contentSummaries.join('\n')}`);
    }
  });

  return lines.join('\n').slice(0, 6500);
}

function formatType(type = '') {
  const labels = {
    video_url: 'Video',
    practice_exercise: 'Practice',
    quick_quiz: 'Quiz',
    reflection_prompt: 'Reflection',
    summary_note: 'Reading',
    video_theory: 'Video',
    practice_only: 'Practice',
    summary_synthesis: 'Summary',
  };
  return labels[type] || type.replaceAll('_', ' ') || 'Content';
}

// ── Week Group (same as lesson page) ─────────────────────────────────────────
function WeekGroup({
  section,
  group,
  pathId,
  currentLessonId,
  isOpen,
  isLocked,
  checkpointEnabled,
  checkpointCompleted,
  checkpointActive,
  stageIndex,
  onToggle,
  onCheckpointClick,
}) {
  const lessons = group.lessons || [];

  return (
    <div className={`lp-prac-week-item ${isLocked ? 'locked' : ''}`}>
      <button className="lp-prac-week-header" onClick={onToggle} disabled={isLocked}>
        <div className="lp-prac-week-meta">
          <span className="lp-week-label">{section?.title || 'Week'}</span>
          {isLocked ? <span className="lp-week-locked">Locked</span> : null}
        </div>
        <div className="lp-prac-week-right">
          {lessons.every((l) => l.is_completed) && lessons.length > 0 ? (
            <span className="lp-week-complete-check"><CheckCircle size={14} /></span>
          ) : null}
          <svg
            className={`lp-prac-chevron ${isOpen && !isLocked ? 'open' : ''}`}
            width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          >
            <path d="M18 15l-6-6-6 6" />
          </svg>
        </div>
      </button>

      <div className={`lp-prac-lesson-list ${isOpen && !isLocked ? 'open' : ''}`}>
        {lessons.map((item) => {
          const lesson = item.lesson || {};
          const isActive = lesson.lesson_id === currentLessonId;
          const isCompleted = Boolean(item.is_completed);
          return (
            <button
              key={lesson.lesson_id}
              className={`lp-prac-lesson-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
              onClick={() => {
                if (lesson.lesson_id !== currentLessonId) {
                  window.location.href = `/learning-paths/${pathId}/lesson/${lesson.lesson_id}`;
                }
              }}
              disabled={isLocked}
            >
              <div className="lp-prac-lesson-check">
                {isCompleted ? (
                  <CheckCircle size={14} />
                ) : isActive ? (
                  <div className="lp-prac-lesson-check-dot" />
                ) : (
                  <div className="lp-prac-lesson-check-empty" />
                )}
              </div>
              <div className="lp-prac-lesson-info">
                <span className="lp-lesson-name">{lesson.title}</span>
                <span className="lp-lesson-meta">
                  {formatType(lesson.lesson_type)} · {lesson.estimated_minutes || 15} min
                </span>
              </div>
            </button>
          );
        })}
        <button
          className={`lp-prac-lesson-item lp-section-practice-item ${checkpointActive ? 'active' : ''} ${checkpointCompleted ? 'completed' : checkpointEnabled ? 'open' : 'locked'}`}
          onClick={() => onCheckpointClick?.(stageIndex)}
          disabled={!checkpointEnabled}
        >
          <div className="lp-prac-lesson-check">
            {checkpointCompleted ? <CheckCircle size={14} /> : <div className="lp-prac-lesson-check-empty" />}
          </div>
          <div className="lp-prac-lesson-info">
            <span className="lp-lesson-name">Stage Interview Practice</span>
            <span className="lp-lesson-meta">Interview practice · Section checkpoint</span>
          </div>
        </button>
      </div>
    </div>
  );
}

export default function LessonPracticePage() {
  const navigate = useNavigate();
  const { pathId, lessonId, stage } = useParams();
  const { user } = useAuth();

  const [pathDetail, setPathDetail] = useState(null);
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [sectionChecks, setSectionChecks] = useState(() => {
    try {
      const raw = localStorage.getItem(`lpLesson:${pathId}:sectionChecks`);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  });
  const [openSections, setOpenSections] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [language, setLanguage] = useState(() => preferredLanguage());
  const [difficulty, setDifficulty] = useState('medium');

  // Load path detail and lesson
  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [detail, lessonData] = await Promise.all([
          getLearningPathDetail(pathId),
          getLesson(pathId, lessonId),
        ]);
        if (active) {
          setPathDetail(detail);
          setLesson(lessonData);
          // Auto-open the section containing current lesson
          const sectionId = lessonData?.lesson?.section_id || 'default';
          setOpenSections((prev) => ({ ...prev, [sectionId]: true }));
        }
      } catch {
        if (active) setError('Không tải được thông tin.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [pathId, lessonId]);

  const path = pathDetail?.path || {};
  const lessons = pathDetail?.lessons || [];
  const sections = pathDetail?.sections || [];
  const completedCount = pathDetail?.completed_lessons || 0;
  const totalLessons = pathDetail?.total_lessons || lessons.length;
  const progressPercent = Math.round(
    pathDetail?.progress?.completion_percent ?? (totalLessons ? (completedCount / totalLessons) * 100 : 0)
  );

  const currentSectionId = lesson?.lesson?.section_id || 'default';
  const activeStageIndex = Math.max(0, (parseInt(stage, 10) || 1) - 1);

  // Group lessons by section
  const groupedSections = (() => {
    const bySection = new Map();
    sections.forEach((section) => {
      bySection.set(section.section_id, { section, lessons: [] });
    });
    if (bySection.size === 0) {
      bySection.set('default', {
        section: { section_id: 'default', title: 'Course Content', section_order: 0 },
        lessons: [],
      });
    }
    lessons.forEach((item) => {
      const sectionId = item?.lesson?.section_id || 'default';
      if (!bySection.has(sectionId)) {
        bySection.set(sectionId, {
          section: { section_id: sectionId, title: sectionId, section_order: 999 },
          lessons: [],
        });
      }
      bySection.get(sectionId).lessons.push(item);
    });
    return Array.from(bySection.values())
      .filter((group) => group.lessons.length > 0)
      .sort((a, b) => (a.section.section_order || 0) - (b.section.section_order || 0));
  })();

  const gatedGroupedSections = (() => {
    let previousSectionsComplete = true;
    return groupedSections.map((group, idx) => {
      const sectionId = group.section.section_id;
      const sectionComplete = Boolean(sectionChecks[sectionId]) || group.lessons.every((item) => item.is_completed);
      const isActiveStage = idx === activeStageIndex;
      const lockedSection = !isActiveStage && !previousSectionsComplete;
      previousSectionsComplete = previousSectionsComplete && sectionComplete;
      return { ...group, lockedSection };
    });
  })();

  const handleStartPractice = useCallback(async () => {
    setError('');
    setStarting(true);
    try {
      const stageNumber = Math.max(1, parseInt(stage, 10) || 1);
      const stageGroup = groupedSections[stageNumber - 1] || groupedSections.find((group) => (
        group.section.section_id === currentSectionId
      )) || groupedSections[0];
      const stageLessons = stageGroup?.lessons || [];
      const lessonDetails = await Promise.all(
        stageLessons.map(async (item) => {
          const stageLessonId = item?.lesson?.lesson_id;
          if (!stageLessonId) return null;
          if (stageLessonId === lessonId && lesson) return lesson;
          try {
            return await getLesson(pathId, stageLessonId);
          } catch {
            return { lesson: item.lesson, contents: [] };
          }
        })
      );
      const validLessonDetails = lessonDetails.filter(Boolean);
      const stageTitle = stageGroup?.section?.title || `Stage ${stageNumber}`;
      const stageRole = path?.target_role || user?.target_role || 'Backend Engineer';
      const stageCategory = path?.category || 'behavioral';
      const stageIndustry = path?.target_industry || 'Technology';
      const lessonTitles = validLessonDetails
        .map((detail) => cleanText(detail?.lesson?.title))
        .filter(Boolean);
      const focusTopics = [stageCategory, stageTitle, ...lessonTitles].slice(0, 8);
      const focusSkills = lessonTitles.slice(0, 8);
      const stageContext = buildStagePracticeContext({
        pathId,
        path,
        section: stageGroup?.section,
        stage: stageNumber,
        lessonDetails: validLessonDetails,
      });

      const session = await createSession({
        candidate_name: user?.full_name || 'User',
        target_role: stageRole,
        target_industry: stageIndustry,
        language,
        mode: 'practice',
        session_type: 'lesson',
        topic_id: stageGroup?.section?.section_id || currentSectionId,
        topic_name: stageTitle,
        practice_topics: focusTopics,
        practice_skills: focusSkills,
        difficulty,
        jd_text: stageContext,
        max_duration_min: 10,
        max_questions: 5,
        cv_profile: user?.cv_profile || {},
        cv_summary: user?.cv_summary || '',
        cv_strengths: user?.cv_strengths || [],
        cv_growth_areas: user?.cv_growth_areas || [],
        cv_highlights: user?.cv_highlights || [],
        cv_doc_id: null,
        cv_filename: null,
      });

      const sessionId = session.session_id;
      const sectionId = lesson?.lesson?.section_id || 'default';
      sessionStorage.setItem('lp_prac_return', JSON.stringify({
        pathId,
        lessonId,
        sessionId,
        sectionId,
        timestamp: Date.now(),
      }));

      navigate(`/practice/${sessionId}`, {
        state: {
          startConfig: {
            role: stageRole,
            industry: stageIndustry,
            nQuestions: 5,
            difficulty,
            focusTopics,
            focusSkills,
          },
        },
      });
    } catch (err) {
      setError(err.message || 'Không thể bắt đầu buổi luyện tập.');
    } finally {
      setStarting(false);
    }
  }, [language, difficulty, user, navigate, lesson, pathId, lessonId, stage, groupedSections, currentSectionId, path]);

  const langLabel = LANGUAGES.find(l => l.id === language)?.label || 'Tiếng Việt';
  const diffLabel = DIFFICULTIES.find(d => d.id === difficulty)?.label || 'Trung bình';
  const roleLabel = path?.target_role || user?.target_role || 'Backend Engineer';

  if (loading) {
    return (
      <div className="lp-prac-root">
        <div className="lp-prac-center">
          <Loader className="lp-prac-spin" size={32} />
          <span>Đang tải...</span>
        </div>
        <style>{lpPracStyles}</style>
      </div>
    );
  }

  return (
    <div className="lp-prac-root">
      {/* ── TOPBAR ── */}
      <header className="lp-prac-topbar">
        <button className="lp-prac-back-btn" onClick={() => navigate(`/learning-paths/${pathId}/lesson/${lessonId}`)} title="Back to lesson">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>

        <div className="lp-prac-logo">
          <Sparkles size={20} color={BRAND_BLUE} />
          <span className="lp-prac-logo-text">Stage {stage}: {lesson?.lesson?.title || 'Practice'}</span>
        </div>

        <div className="lp-prac-topbar-center">
          <span className="lp-prac-progress-label">{completedCount}/{totalLessons} learning items</span>
          <div className="lp-prac-progress-bar-wrap">
            <div className="lp-prac-progress-bar-fill" style={{ width: `${progressPercent}%`, background: path.color || BRAND_BLUE }} />
          </div>
          <span className="lp-prac-progress-percent">{progressPercent}%</span>
          <div className="lp-prac-stars">
            {[1, 2, 3].map((i) => (
              <span key={i} className={`lp-prac-star ${i > Math.floor(progressPercent / 34) ? 'empty' : ''}`}>★</span>
            ))}
          </div>
          <button className="lp-prac-chevron-down" title="More options">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 10.94L2.53 5.47l1.06-1.06L8 8.82l4.41-4.41 1.06 1.06z" />
            </svg>
          </button>
        </div>

        <div className="lp-prac-topbar-actions">
          <button className="lp-prac-icon-btn" title="Help">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" />
            </svg>
          </button>
        </div>
      </header>

      {/* ── BODY ── */}
      <div className="lp-prac-body">
        {/* ── SIDEBAR ── */}
        <aside className={`lp-prac-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
          <div className="lp-prac-sidebar-head">
            <span className="lp-prac-sidebar-title">{path.name}</span>
            <button className="lp-prac-sidebar-toggle" onClick={() => setSidebarOpen(s => !s)} title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                {sidebarOpen ? (
                  <path d="M15 18l-6-6 6-6" />
                ) : (
                  <path d="M9 18l6-6-6-6" />
                )}
              </svg>
            </button>
          </div>

          <nav className="lp-prac-sidebar-nav">
            {gatedGroupedSections.map((group, idx) => (
              <WeekGroup
                key={group.section.section_id}
                section={group.section}
                group={group}
                pathId={pathId}
                currentLessonId={null}
                isOpen={Boolean(openSections[group.section.section_id])}
                isLocked={group.lockedSection}
                checkpointActive={idx === parseInt(stage, 10) - 1}
                checkpointCompleted={Boolean(sectionChecks[group.section.section_id])}
                checkpointEnabled={!group.lockedSection}
                stageIndex={idx}
                onToggle={() => setOpenSections((current) => ({
                  ...current,
                  [group.section.section_id]: !current[group.section.section_id],
                }))}
                onCheckpointClick={(stageIdx) => {
                  if (gatedGroupedSections[stageIdx]?.lockedSection) return;
                  navigate(`/learning-paths/${pathId}/lesson/${lessonId}/practice/${stageIdx + 1}`);
                }}
              />
            ))}
          </nav>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="lp-prac-main">
          <div className="lp-prac-card">
            {/* Title */}
            <div className="lp-prac-title-area">
              <div className="lp-prac-eyebrow">
                <Mic size={14} />
                Interview Practice · Stage {stage}
              </div>
              <h1 className="lp-prac-title">{lesson?.lesson?.title || 'Bài luyện tập phỏng vấn'}</h1>
            </div>

            {/* Controls */}
            <div className="lp-prac-controls">
              {/* Language */}
              <div className="lp-prac-row">
                <label className="lp-prac-label">Ngôn ngữ</label>
                <div className="lp-prac-lang-pills">
                  {LANGUAGES.map(lang => (
                    <button
                      key={lang.id}
                      className={`lp-prac-lang-pill ${language === lang.id ? 'active' : ''}`}
                      onClick={() => setLanguage(lang.id)}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty */}
              <div className="lp-prac-row">
                <label className="lp-prac-label">Độ khó</label>
                <div className="lp-prac-diff-pills">
                  {DIFFICULTIES.map(diff => (
                    <button
                      key={diff.id}
                      className={`lp-prac-diff-pill ${difficulty === diff.id ? 'active' : ''}`}
                      style={difficulty === diff.id ? { '--diff-color': diff.color } : {}}
                      onClick={() => setDifficulty(diff.id)}
                    >
                      {diff.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="lp-prac-summary">
              <div className="lp-prac-summary-icon">
                <Sparkles size={22} color={BRAND_BLUE} />
              </div>
              <div className="lp-prac-summary-text">
                <div className="lp-prac-summary-head">Single Topic · 1 topic · 1 skill</div>
                <div className="lp-prac-summary-sub">{roleLabel} · {langLabel} · {diffLabel}</div>
              </div>
            </div>

            {/* Error */}
            {error ? <div className="lp-prac-error">{error}</div> : null}

            {/* Start Button */}
            <button
              className="lp-prac-start-btn"
              onClick={handleStartPractice}
              disabled={starting}
            >
              {starting ? (
                <>
                  <div className="lp-prac-btn-spinner" />
                  Đang bắt đầu...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Practice with AI interviewer
                </>
              )}
            </button>

            <p className="lp-prac-hint">Nhận phản hồi chi tiết sau buổi luyện tập</p>
          </div>
        </main>
      </div>

      <style>{lpPracStyles}</style>
    </div>
  );
}

const lpPracStyles = `
@import url('https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@300;400;500;600;700&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

.lp-prac-root {
  font-family: 'Source Sans 3', sans-serif;
  background: #f0f4ff;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* Topbar */
.lp-prac-topbar {
  height: 52px;
  background: #fff;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  padding: 0 16px;
  gap: 12px;
  flex-shrink: 0;
  z-index: 100;
}

.lp-prac-back-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #6b6b6b;
  display: flex;
  align-items: center;
  padding: 6px;
  border-radius: 6px;
  transition: background 0.15s;
}
.lp-prac-back-btn:hover { background: #f0f0f0; }

.lp-prac-logo {
  display: flex;
  align-items: center;
  gap: 8px;
}

.lp-prac-logo-text {
  font-size: 15px;
  font-weight: 700;
  color: #111;
  max-width: 200px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lp-prac-topbar-center {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.lp-prac-progress-label {
  font-size: 13px;
  color: #6b6b6b;
  white-space: nowrap;
}

.lp-prac-progress-percent {
  min-width: 34px;
  font-size: 13px;
  font-weight: 700;
  color: #1f1f1f;
  text-align: right;
}

.lp-prac-progress-bar-wrap {
  width: 160px;
  height: 6px;
  background: #e0e0e0;
  border-radius: 3px;
  overflow: hidden;
}

.lp-prac-progress-bar-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.4s ease;
}

.lp-prac-stars { display: flex; align-items: center; gap: 3px; }
.lp-prac-star { font-size: 18px; color: #ffc107; }
.lp-prac-star.empty { color: #ddd; }

.lp-prac-chevron-down {
  background: none;
  border: none;
  cursor: pointer;
  color: #6b6b6b;
  display: flex;
  align-items: center;
  padding: 4px;
  border-radius: 4px;
}
.lp-prac-chevron-down:hover { background: #f0f0f0; }

.lp-prac-topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.lp-prac-icon-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #6b6b6b;
  display: flex;
  align-items: center;
  padding: 6px;
  border-radius: 50%;
  transition: background 0.15s;
}
.lp-prac-icon-btn:hover { background: #f0f0f0; }

/* Body */
.lp-prac-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* Sidebar */
.lp-prac-sidebar {
  background: #fff;
  border-right: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex-shrink: 0;
  transition: width 0.25s ease;
  width: 280px;
}

.lp-prac-sidebar.closed {
  width: 0;
  border-right: none;
}

.lp-prac-sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}

.lp-prac-sidebar-title {
  font-size: 15px;
  font-weight: 700;
  color: #1f1f1f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lp-prac-sidebar-toggle {
  background: none;
  border: none;
  cursor: pointer;
  color: #4a4a4a;
  display: flex;
  align-items: center;
  padding: 4px;
  border-radius: 4px;
  flex-shrink: 0;
  transition: background 0.15s;
}
.lp-prac-sidebar-toggle:hover { background: #f0f0f0; }

.lp-prac-sidebar-nav {
  flex: 1;
  overflow-y: auto;
}
.lp-prac-sidebar-nav::-webkit-scrollbar { width: 4px; }
.lp-prac-sidebar-nav::-webkit-scrollbar-thumb { background: #ddd; border-radius: 2px; }

/* Week Item */
.lp-prac-week-item { border-bottom: 1px solid #e0e0e0; }
.lp-prac-week-item.locked { opacity: 0.62; }

.lp-prac-week-header {
  width: 100%;
  border: none;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  cursor: pointer;
  user-select: none;
  transition: background 0.15s;
  font-family: inherit;
  text-align: left;
}
.lp-prac-week-header:hover { background: #f5f5f5; }

.lp-prac-week-meta { display: flex; flex-direction: column; gap: 2px; }
.lp-week-label { font-size: 13px; font-weight: 600; color: #1f1f1f; }
.lp-week-locked {
  width: fit-content;
  padding: 2px 6px;
  border-radius: 4px;
  background: #f3f4f6;
  color: #6b7280;
  font-size: 11px;
  font-weight: 700;
}

.lp-prac-week-right { display: flex; align-items: center; gap: 6px; }
.lp-week-complete-check { color: #059669; display: flex; align-items: center; }

.lp-prac-chevron {
  transition: transform 0.25s ease;
  color: #6b6b6b;
  display: flex;
  align-items: center;
}
.lp-prac-chevron.open { transform: rotate(180deg); }

/* Lesson List */
.lp-prac-lesson-list {
  overflow: hidden;
  max-height: 0;
  transition: max-height 0.35s ease;
}
.lp-prac-lesson-list.open { max-height: 2000px; }

.lp-prac-lesson-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 16px;
  cursor: pointer;
  transition: background 0.15s;
  position: relative;
  width: 100%;
  text-align: left;
  background: none;
  border: none;
  font-family: inherit;
}
.lp-prac-lesson-item:hover { background: #f0f5ff; }
.lp-prac-lesson-item:disabled { cursor: not-allowed; opacity: 0.56; }
.lp-prac-lesson-item.active { background: #e8f1fd; }
.lp-section-practice-item {
  border-top: 1px dashed #e5e7eb;
  background: #fbfdff;
}
.lp-section-practice-item .lp-lesson-name { font-weight: 700; }

.lp-prac-lesson-check {
  width: 18px;
  height: 18px;
  border: 2px solid #ccc;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.lp-prac-lesson-item.active .lp-prac-lesson-check {
  border-color: ${BRAND_BLUE};
  background: ${BRAND_BLUE};
}
.lp-prac-lesson-check-empty {
  width: 8px;
  height: 8px;
  background: transparent;
  border-radius: 50%;
}
.lp-prac-lesson-check-dot {
  width: 8px;
  height: 8px;
  background: #fff;
  border-radius: 50%;
}
.lp-prac-lesson-item.completed .lp-prac-lesson-check {
  border-color: #059669;
  background: #059669;
}

.lp-prac-lesson-info { flex: 1; min-width: 0; }
.lp-lesson-name { font-size: 13px; font-weight: 500; color: #1f1f1f; line-height: 1.3; display: block; }
.lp-prac-lesson-item.active .lp-lesson-name { color: ${BRAND_BLUE}; font-weight: 600; }
.lp-lesson-meta { font-size: 11px; color: #6b6b6b; margin-top: 2px; display: block; }

/* Main */
.lp-prac-main {
  flex: 1;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 32px 24px;
  overflow-y: auto;
}

/* Card */
.lp-prac-card {
  background: #fff;
  border-radius: 16px;
  padding: 36px 40px;
  width: 100%;
  max-width: 480px;
  box-shadow: 0 4px 24px rgba(0, 86, 210, 0.08), 0 1px 4px rgba(0, 0, 0, 0.06);
  border: 1px solid #e5ecff;
}

/* Title */
.lp-prac-title-area { margin-bottom: 28px; }
.lp-prac-eyebrow {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  color: ${BRAND_BLUE};
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
}
.lp-prac-title {
  font-size: 22px;
  font-weight: 700;
  color: #111;
  line-height: 1.25;
}

/* Controls */
.lp-prac-controls {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-bottom: 24px;
}
.lp-prac-row { display: flex; flex-direction: column; gap: 8px; }
.lp-prac-label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  letter-spacing: 0.2px;
}

/* Language pills */
.lp-prac-lang-pills { display: flex; gap: 8px; }
.lp-prac-lang-pill {
  padding: 8px 16px;
  border-radius: 20px;
  border: 1.5px solid #d1d5db;
  background: #fff;
  color: #4b5563;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}
.lp-prac-lang-pill:hover { border-color: ${BRAND_BLUE}; color: ${BRAND_BLUE}; }
.lp-prac-lang-pill.active { border-color: ${BRAND_BLUE}; background: ${BRAND_BLUE}; color: #fff; }

/* Difficulty pills */
.lp-prac-diff-pills { display: flex; gap: 8px; }
.lp-prac-diff-pill {
  flex: 1;
  padding: 9px 8px;
  border-radius: 8px;
  border: 1.5px solid #d1d5db;
  background: #fff;
  color: #4b5563;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
  text-align: center;
}
.lp-prac-diff-pill:hover { border-color: var(--diff-color, ${BRAND_BLUE}); color: var(--diff-color, ${BRAND_BLUE}); }
.lp-prac-diff-pill.active { border-color: var(--diff-color, ${BRAND_BLUE}); background: var(--diff-color, ${BRAND_BLUE}); color: #fff; }

/* Summary */
.lp-prac-summary {
  display: flex;
  align-items: center;
  gap: 14px;
  background: #f8faff;
  border: 1px solid #e0e8ff;
  border-radius: 10px;
  padding: 14px 16px;
  margin-bottom: 20px;
}
.lp-prac-summary-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: #e8f0ff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.lp-prac-summary-text { flex: 1; }
.lp-prac-summary-head { font-size: 14px; font-weight: 600; color: #1f1f1f; }
.lp-prac-summary-sub { font-size: 12px; color: #6b7280; margin-top: 2px; }

/* Error */
.lp-prac-error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  padding: 10px 14px;
  color: #dc2626;
  font-size: 13px;
  margin-bottom: 16px;
}

/* Start button */
.lp-prac-start-btn {
  width: 100%;
  height: 50px;
  border-radius: 10px;
  border: none;
  background: ${BRAND_BLUE};
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s;
  margin-bottom: 10px;
}
.lp-prac-start-btn:hover:not(:disabled) {
  background: #0046b0;
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(0, 86, 210, 0.3);
}
.lp-prac-start-btn:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }

.lp-prac-btn-spinner {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  animation: lp-prac-spin 0.7s linear infinite;
}

.lp-prac-hint { text-align: center; font-size: 13px; color: #9ca3af; }

/* Loading */
.lp-prac-center {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #6b7280;
  font-size: 15px;
}

.lp-prac-spin {
  animation: lp-prac-spin 0.8s linear infinite;
  color: ${BRAND_BLUE};
}

@keyframes lp-prac-spin { to { transform: rotate(360deg); } }

/* Responsive */
@media (max-width: 520px) {
  .lp-prac-card { padding: 28px 20px; }
  .lp-prac-lang-pills, .lp-prac-diff-pills { flex-wrap: wrap; }
  .lp-prac-lang-pill, .lp-prac-diff-pill { flex: 1; min-width: calc(50% - 4px); text-align: center; }
}
`;
