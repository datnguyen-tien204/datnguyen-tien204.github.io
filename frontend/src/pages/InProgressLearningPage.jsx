import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3, PlayCircle, RefreshCw } from 'lucide-react';
import {
  getLearningPathInProgress,
  getLesson,
  saveLessonProgress,
  saveVideoProgress,
} from '../services/api';

function minutesLabel(minutes = 0) {
  const m = Number(minutes || 0);
  return `${m} min`;
}

export default function InProgressLearningPage() {
  const { courseId, sectionSlug } = useParams();
  const navigate = useNavigate();

  const [payload, setPayload] = useState(null);
  const [lessonDetail, setLessonDetail] = useState(null);
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadPath = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getLearningPathInProgress(courseId, sectionSlug || '');
      setPayload(data);

      const selectedSection =
        data.sections?.find((s) => s.slug === (sectionSlug || data.current_section_slug)) ||
        data.sections?.[0];
      const firstLesson = selectedSection?.lessons?.[0]?.lesson_id || null;
      setActiveLessonId(data.current_lesson_id || firstLesson);
    } catch (err) {
      setError(err.message || 'Failed to load in-progress learning data');
    } finally {
      setLoading(false);
    }
  }, [courseId, sectionSlug]);

  useEffect(() => {
    loadPath();
  }, [loadPath]);

  useEffect(() => {
    let cancelled = false;

    const loadLesson = async () => {
      if (!activeLessonId || !courseId) {
        setLessonDetail(null);
        return;
      }
      try {
        const detail = await getLesson(courseId, activeLessonId);
        if (!cancelled) {
          setLessonDetail(detail);
        }
      } catch {
        if (!cancelled) {
          setLessonDetail(null);
        }
      }
    };

    loadLesson();
    return () => {
      cancelled = true;
    };
  }, [courseId, activeLessonId]);

  const allLessons = useMemo(() => {
    const rows = [];
    (payload?.sections || []).forEach((section) => {
      (section.lessons || []).forEach((lesson) => {
        rows.push({ ...lesson, sectionSlug: section.slug, sectionTitle: section.title });
      });
    });
    return rows;
  }, [payload]);

  const activeLesson = allLessons.find((l) => l.lesson_id === activeLessonId) || null;

  const activeIndex = useMemo(
    () => allLessons.findIndex((l) => l.lesson_id === activeLessonId),
    [allLessons, activeLessonId],
  );

  const goToLesson = (lessonId, slug) => {
    setActiveLessonId(lessonId);
    if (slug) {
      navigate(`/learning-paths/in-progress/${courseId}/${slug}`, { replace: true });
    }
  };

  const goNext = () => {
    if (activeIndex < 0 || activeIndex >= allLessons.length - 1) return;
    const next = allLessons[activeIndex + 1];
    goToLesson(next.lesson_id, next.sectionSlug);
  };

  const goPrev = () => {
    if (activeIndex <= 0) return;
    const prev = allLessons[activeIndex - 1];
    goToLesson(prev.lesson_id, prev.sectionSlug);
  };

  const markCompleted = async () => {
    if (!activeLessonId) return;
    setSaving(true);
    try {
      await saveLessonProgress(courseId, activeLessonId, {
        video_completed: true,
        status: 'completed',
      });
      await saveVideoProgress(courseId, activeLessonId, {
        current_time_seconds: 1,
        duration_seconds: 1,
        playback_speed: 1,
        watch_time_seconds: 1,
        is_completed: true,
      });
      await loadPath();
    } catch (err) {
      setError(err.message || 'Failed to save lesson progress');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-[var(--primary)] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] p-6">
        <button
          onClick={() => navigate('/learning-paths')}
          className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--primary)]"
        >
          <ArrowLeft size={16} /> Back
        </button>
        <div className="mt-6 p-4 rounded-xl border border-red-400/30 bg-red-500/10 text-red-200">{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <div className="max-w-7xl mx-auto p-4 md:p-6 grid md:grid-cols-[320px_1fr] gap-6">
        <aside className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4">
          <button
            onClick={() => navigate('/learning-paths')}
            className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--primary)]"
          >
            <ArrowLeft size={16} /> Back to Learning Paths
          </button>

          <h1 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">{payload?.path?.name || 'Learning Path'}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{payload?.completed_lessons || 0}/{payload?.total_lessons || 0} lessons completed</p>

          <div className="mt-3 h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500"
              style={{ width: `${Math.round(payload?.completion_percent || 0)}%` }}
            />
          </div>

          <div className="mt-6 space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {(payload?.sections || []).map((section) => (
              <div key={section.section_id}>
                <h3 className="text-xs uppercase tracking-wide text-[var(--text-tertiary)] mb-2">{section.title}</h3>
                <div className="space-y-2">
                  {(section.lessons || []).map((lesson) => {
                    const isActive = lesson.lesson_id === activeLessonId;
                    return (
                      <button
                        key={lesson.lesson_id}
                        onClick={() => goToLesson(lesson.lesson_id, section.slug)}
                        className={`w-full text-left rounded-xl border px-3 py-2 transition ${
                          isActive
                            ? 'border-[var(--primary)] bg-[var(--primary)]/10'
                            : 'border-[var(--border)] bg-[var(--bg-secondary)] hover:border-[var(--primary)]/40'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {lesson.is_completed ? (
                            <CheckCircle2 size={16} className="mt-0.5 text-emerald-400" />
                          ) : (
                            <PlayCircle size={16} className="mt-0.5 text-[var(--text-tertiary)]" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[var(--text-primary)] line-clamp-2">{lesson.title}</p>
                            <p className="text-xs text-[var(--text-tertiary)] mt-1">{lesson.lesson_type} • {minutesLabel(lesson.estimated_minutes)}</p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        <main className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 md:p-6">
          {activeLesson ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-[var(--text-tertiary)]">{activeLesson.sectionTitle}</p>
                  <h2 className="text-2xl font-semibold text-[var(--text-primary)] mt-1">{activeLesson.title}</h2>
                </div>
                <button
                  onClick={loadPath}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RefreshCw size={14} /> Refresh
                </button>
              </div>

              <div className="mt-4 inline-flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                <Clock3 size={14} /> {minutesLabel(activeLesson.estimated_minutes)}
              </div>

              <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-4">
                <h3 className="font-semibold text-[var(--text-primary)]">Lesson Content</h3>
                <p className="text-sm text-[var(--text-secondary)] mt-2">
                  {lessonDetail?.description || 'Select a lesson to view its full content and activities.'}
                </p>
                {Array.isArray(lessonDetail?.contents) && lessonDetail.contents.length > 0 && (
                  <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                    {lessonDetail.contents.filter((content) => content.content_type !== 'research_graph').map((content) => (
                      <li key={content.content_id} className="rounded-lg border border-[var(--border)] px-3 py-2 bg-[var(--bg-card)]">
                        <span className="font-medium text-[var(--text-primary)]">{content.content_type}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  onClick={goPrev}
                  disabled={activeIndex <= 0}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  onClick={goNext}
                  disabled={activeIndex < 0 || activeIndex >= allLessons.length - 1}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] disabled:opacity-40"
                >
                  Next
                </button>
                <button
                  onClick={markCompleted}
                  disabled={saving}
                  className="ml-auto inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--primary)] text-white disabled:opacity-60"
                >
                  <CheckCircle2 size={16} />
                  {saving ? 'Saving...' : 'Mark Completed'}
                </button>
              </div>
            </>
          ) : (
            <div className="text-[var(--text-secondary)]">No lesson available.</div>
          )}
        </main>
      </div>
    </div>
  );
}
