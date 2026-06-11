import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSubscription, PaywallModal } from '../contexts/subscriptionContext';
import {
  ArrowLeft, BookOpen, CheckCircle, Clock, Edit2, Loader,
  PlayCircle, Star, Users, X, Plus, Video, Brain,
  MessageSquare, Code, Lightbulb, GraduationCap, ChevronRight, Lock,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import {
  getLearningPathDetail,
  getLesson,
  saveLessonProgress,
  saveVideoProgress,
  startLessonPractice,
  getLessonReviews,
  getLessonReviewStats,
  createLessonReview,
  voteReviewHelpful,
  unvoteReviewHelpful,
} from '../services/api';

const LESSON_TYPE_CONFIG = {
  video_theory: { label: 'Lý thuyết', icon: Video, color: '#1a4a6e' },
  practice_only: { label: 'Thực hành', icon: Brain, color: '#ec4899' },
  summary_synthesis: { label: 'Tổng hợp', icon: GraduationCap, color: '#f59e0b' },
};

const STATUS_CONFIG = {
  not_started: { label: 'Chưa bắt đầu', color: 'var(--text-tertiary)' },
  in_progress: { label: 'Đang học', color: '#f59e0b' },
  completed: { label: 'Đã hoàn thành', color: 'var(--success)' },
  locked: { label: 'Khóa', color: 'var(--text-tertiary)' },
};

function LessonItem({ lessonSummary, isActive, onClick, index, srStatus }) {
  const { lesson, progress, is_unlocked, is_completed } = lessonSummary;
  const typeCfg = LESSON_TYPE_CONFIG[lesson.lesson_type] || LESSON_TYPE_CONFIG.video_theory;
  const TypeIcon = typeCfg.icon;
  const status = is_completed ? 'completed' : is_unlocked ? (progress?.status || 'not_started') : 'locked';

  return (
    <div
      onClick={is_unlocked ? onClick : undefined}
      style={{
        display: 'flex', alignItems: 'center', gap: '12px',
        padding: '12px 16px', borderRadius: 'var(--radius-lg)',
        background: isActive ? `${typeCfg.color}15` : 'transparent',
        border: isActive ? `1px solid ${typeCfg.color}40` : '1px solid transparent',
        cursor: is_unlocked ? 'pointer' : 'not-allowed',
        opacity: is_unlocked ? 1 : 0.5,
        transition: 'all 0.2s',
      }}
    >
      {/* Order number / status */}
      <div style={{
        width: '32px', height: '32px', borderRadius: '50%',
        background: is_completed ? 'var(--success)' : `${typeCfg.color}20`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        {is_completed ? (
          <CheckCircle size={16} color="white" />
        ) : (
          <span style={{ fontSize: '12px', fontWeight: 700, color: typeCfg.color }}>
            {index + 1}
          </span>
        )}
      </div>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {lesson.title}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
          <TypeIcon size={10} color={typeCfg.color} />
          <span style={{ fontSize: '10px', color: typeCfg.color }}>{typeCfg.label}</span>
          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
            · {lesson.estimated_minutes || 15} phút
          </span>
        </div>
      </div>

      {/* Prereq indicator */}
      {lesson.prereq_lesson_id && !is_unlocked && (
        <div style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
          <Lock size={12} />
        </div>
      )}

      {/* Due for Review badge */}
      {srStatus?.is_due && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '4px',
          padding: '2px 8px', borderRadius: '99px',
          background: '#f59e0b20', color: '#f59e0b',
          fontSize: '10px', fontWeight: 600,
        }}>
          <Brain size={10} />
          Can review ({srStatus.due_count})
        </div>
      )}

      {is_unlocked && (
        <ChevronRight size={16} color="var(--text-tertiary)" />
      )}
    </div>
  );
}

function LessonContentViewer({ lesson, contents, progress, onComplete, onStartPractice, onSaveVideo, lessonId }) {
  const typeCfg = LESSON_TYPE_CONFIG[lesson.lesson_type] || LESSON_TYPE_CONFIG.video_theory;

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      {/* Lesson header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span style={{
            padding: '3px 10px', borderRadius: '99px', fontSize: '11px',
            fontWeight: 600, background: `${typeCfg.color}15`, color: typeCfg.color,
          }}>
            {typeCfg.label}
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
            {lesson.estimated_minutes || 15} phút
          </span>
        </div>
        <h2 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 8px', color: 'var(--text-primary)' }}>
          {lesson.title}
        </h2>
        {lesson.description && (
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
            {lesson.description}
          </p>
        )}
      </div>

      {/* Contents */}
      {contents.map((content) => {
        const ct = content.content_type;

        if (ct === 'video_url') {
          const data = content.content_data || {};
          const [lastPos, setLastPos] = useState(progress?.video_last_position_seconds || 0);
          const [playSpeed, setPlaySpeed] = useState(progress?.video_playback_speed || 1.0);
          const [watchedPct, setWatchedPct] = useState(
            progress?.video_completed ? 100 : (progress?.video_watch_time > 0 && data.duration_seconds > 0
              ? Math.min(100, (progress.video_watch_time / data.duration_seconds) * 100)
              : 0)
          );
          const [autoMarked, setAutoMarked] = useState(progress?.video_completed || false);
          const lastSaveRef = useRef(0);

          useEffect(() => {
            if (!progress) return;
            if (progress.video_last_position_seconds > 0) setLastPos(progress.video_last_position_seconds);
            if (progress.video_playback_speed > 0) setPlaySpeed(progress.video_playback_speed);
          }, [progress]);

          const handleSpeedChange = async (speed) => {
            setPlaySpeed(speed);
            if (onSaveVideo) {
              await onSaveVideo(lessonId, {
                current_time_seconds: lastPos,
                duration_seconds: data.duration_seconds || 0,
                playback_speed: speed,
                watch_time_seconds: lastPos,
                is_completed: autoMarked,
              });
            }
          };

          const handleVideoTimeUpdate = async (e) => {
            const iframe = e.target;
            if (!iframe || !iframe.contentWindow) return;
            const currentTime = lastSaveRef.current + 1;
            if (currentTime - lastSaveRef.current < 10) return;
            lastSaveRef.current = currentTime;
            const duration = data.duration_seconds || 0;
            const pct = duration > 0 ? (currentTime / duration) * 100 : 0;
            setWatchedPct(pct);
            if (pct >= 90 && !autoMarked) {
              setAutoMarked(true);
              setWatchedPct(100);
              onComplete && onComplete('video');
            }
            if (onSaveVideo) {
              await onSaveVideo(lessonId, {
                current_time_seconds: currentTime,
                duration_seconds: duration,
                playback_speed: playSpeed,
                watch_time_seconds: currentTime,
                is_completed: pct >= 90,
              });
            }
          };

          const speedOptions = [0.75, 1.0, 1.25, 1.5, 2.0];

          return (
            <div key={content.content_id} className="card" style={{ padding: '0', overflow: 'hidden' }}>
              <div style={{
                padding: '12px 16px', background: 'var(--bg-secondary)',
                borderBottom: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', gap: '8px',
              }}>
                <Video size={16} color="#1a4a6e" />
                <span style={{ fontSize: '13px', fontWeight: 600 }}>{data.title || 'Video bai hoc'}</span>
                {data.duration_seconds > 0 && (
                  <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginLeft: 'auto' }}>
                    {Math.round(data.duration_seconds / 60)} phut
                  </span>
                )}
                <div style={{ display: 'flex', gap: '4px', marginLeft: 'auto' }}>
                  {speedOptions.map((spd) => (
                    <button
                      key={spd}
                      onClick={() => handleSpeedChange(spd)}
                      style={{
                        padding: '2px 6px', borderRadius: '4px', border: '1px solid',
                        borderColor: playSpeed === spd ? 'var(--primary)' : 'var(--border)',
                        background: playSpeed === spd ? 'var(--primary)' : 'transparent',
                        color: playSpeed === spd ? 'white' : 'var(--text-secondary)',
                        fontSize: '11px', cursor: 'pointer', fontWeight: 600,
                      }}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ height: '4px', background: 'var(--bg-secondary)' }}>
                <div style={{
                  height: '100%', width: `${watchedPct}%`,
                  background: 'linear-gradient(90deg, #1a4a6e, #2d8a9e)',
                  transition: 'width 0.5s ease',
                }} />
              </div>

              {data.url ? (
                <div style={{ aspectRatio: '16/9', position: 'relative' }}>
                  {data.url.includes('youtube') || data.url.includes('youtu.be') ? (
                    <iframe
                      src={`${data.url.replace('watch?v=', 'embed/').split('&')[0]}?enablejsapi=1&start=${Math.floor(lastPos)}&controls=1`}
                      style={{ width: '100%', height: '100%', border: 'none' }}
                      allowFullScreen
                      title={data.title || 'Video'}
                      onTimeUpdate={handleVideoTimeUpdate}
                    />
                  ) : (
                    <div style={{
                      display: 'grid', placeItems: 'center', height: '200px',
                      background: 'var(--bg-secondary)', color: 'var(--text-tertiary)',
                    }}>
                      <div style={{ textAlign: 'center' }}>
                        <Video size={40} style={{ opacity: 0.3, margin: '0 auto 8px' }} />
                        <p style={{ fontSize: '13px' }}>Video: {data.url}</p>
                        {lastPos > 0 && (
                          <p style={{ fontSize: '12px', color: 'var(--primary)' }}>
                            Tiep tuc tu: {Math.floor(lastPos / 60)}:{String(Math.floor(lastPos % 60)).padStart(2, '0')}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  {lastPos > 5 && (
                    <div style={{
                      position: 'absolute', bottom: '8px', left: '8px',
                      background: 'rgba(0,0,0,0.6)', color: 'white',
                      padding: '2px 8px', borderRadius: '4px', fontSize: '11px',
                    }}>
                      Tiep tuc: {Math.floor(lastPos / 60)}:{String(Math.floor(lastPos % 60)).padStart(2, '0')}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{
                  display: 'grid', placeItems: 'center', height: '200px',
                  background: 'var(--bg-secondary)', color: 'var(--text-tertiary)',
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <Video size={40} style={{ opacity: 0.3, margin: '0 auto 8px' }} />
                    <p style={{ fontSize: '13px' }}>Chua co video</p>
                  </div>
                </div>
              )}

              {autoMarked || progress?.video_completed ? (
                <div style={{
                  padding: '10px 16px', borderTop: '1px solid var(--border)',
                  display: 'flex', alignItems: 'center', gap: '8px',
                  color: 'var(--success)', fontSize: '13px', fontWeight: 600,
                }}>
                  <CheckCircle size={16} />
                  <span>Da xem video nay</span>
                </div>
              ) : (
                <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
                  <button
                    className="btn btn-primary"
                    onClick={() => onComplete && onComplete('video')}
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    <CheckCircle size={16} />
                    <span>Dan dau da xem video</span>
                  </button>
                </div>
              )}
            </div>
          );
        }

        if (ct === 'reflection_prompt') {
          const data = content.content_data || {};
          return (
            <div key={content.content_id} className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Brain size={18} color="#ec4899" />
                <span style={{ fontSize: '14px', fontWeight: 700 }}>Châm ngôn - Tự suy ngẫm</span>
              </div>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.6 }}>
                {data.question || 'Bạn có suy nghĩ gì sau khi học bài này?'}
              </p>
              {data.hint && (
                <div style={{
                  padding: '10px 12px', borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-secondary)', fontSize: '12px',
                  color: 'var(--text-tertiary)', fontStyle: 'italic',
                }}>
                  Gợi ý: {data.hint}
                </div>
              )}
            </div>
          );
        }

        if (ct === 'practice_exercise') {
          const data = content.content_data || {};
          return (
            <div key={content.content_id} className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Brain size={18} color="#10b981" />
                <span style={{ fontSize: '14px', fontWeight: 700 }}>Bài thực hành</span>
                {data.difficulty && (
                  <span style={{
                    padding: '2px 8px', borderRadius: '99px', fontSize: '10px',
                    background: `${data.difficulty === 'hard' ? '#ef4444' : data.difficulty === 'medium' ? '#f59e0b' : '#10b981'}20`,
                    color: data.difficulty === 'hard' ? '#ef4444' : data.difficulty === 'medium' ? '#f59e0b' : '#10b981',
                  }}>
                    {data.difficulty}
                  </span>
                )}
              </div>
              {data.questions?.length > 0 && (
                <div style={{ display: 'grid', gap: '8px', marginBottom: '16px' }}>
                  {data.questions.slice(0, 3).map((q, idx) => (
                    <div key={idx} style={{
                      padding: '10px 12px', borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-secondary)', fontSize: '13px',
                      color: 'var(--text-secondary)',
                    }}>
                      <span style={{ color: 'var(--primary)', fontWeight: 600, marginRight: '8px' }}>
                        Q{idx + 1}
                      </span>
                      {q}
                    </div>
                  ))}
                </div>
              )}
              <button
                className="btn btn-primary"
                onClick={onStartPractice}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <PlayCircle size={16} />
                <span>Bắt đầu thực hành ({data.n_questions || 3} câu hỏi)</span>
              </button>
            </div>
          );
        }

        if (ct === 'summary_note') {
          const data = content.content_data || {};
          return (
            <div key={content.content_id} className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Star size={18} color="#f59e0b" />
                <span style={{ fontSize: '14px', fontWeight: 700 }}>Tóm tắt kiến thức</span>
              </div>
              {data.notes && (
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.6 }}>
                  {data.notes}
                </p>
              )}
              {data.key_points?.length > 0 && (
                <div style={{ display: 'grid', gap: '8px' }}>
                  {data.key_points.map((point, idx) => (
                    <div key={idx} style={{
                      display: 'flex', alignItems: 'flex-start', gap: '8px',
                      fontSize: '13px', color: 'var(--text-secondary)',
                    }}>
                      <CheckCircle size={14} color="var(--success)" style={{ marginTop: '2px', flexShrink: 0 }} />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              )}
              {data.key_points?.length > 0 && (
                <button
                  className="btn btn-secondary"
                  onClick={async () => {
                    try {
                      for (const concept of data.key_points.slice(0, 3)) {
                        await addToSpacedQueue({
                          question_id: `concept-${Date.now()}`,
                          question_text: concept,
                          topic_id: '',
                          lesson_id: lesson.lesson_id,
                          category: 'learning_path',
                        });
                      }
                      alert('Da them vao hang cho review!');
                    } catch (e) {
                      console.error('Add to queue failed:', e);
                    }
                  }}
                  style={{ width: '100%', justifyContent: 'center', marginTop: '16px' }}
                >
                  <Brain size={14} />
                  <span>Them vao Review Queue</span>
                </button>
              )}
            </div>
          );
        }

        if (ct === 'quick_quiz') {
          return (
            <div key={content.content_id} className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <Star size={18} color="#2d8a9e" />
                <span style={{ fontSize: '14px', fontWeight: 700 }}>Quick Quiz</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', margin: '0 0 12px' }}>
                Kiểm tra kiến thức nhanh
              </p>
              <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
                <PlayCircle size={16} />
                <span>Bắt đầu quiz</span>
              </button>
            </div>
          );
        }

        return null;
      })}

      {/* No content fallback */}
      {contents.length === 0 && (
        <div className="card" style={{
          padding: '40px', textAlign: 'center', color: 'var(--text-tertiary)',
        }}>
          <BookOpen size={32} style={{ opacity: 0.3, margin: '0 auto 8px' }} />
          <p>Chưa có nội dung cho bài học này.</p>
        </div>
      )}
    </div>
  );
}

function StarRating({ value, onChange, readonly = false, size = 20 }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          onClick={() => !readonly && onChange && onChange(star)}
          onMouseEnter={() => !readonly && setHover(star)}
          onMouseLeave={() => !readonly && setHover(0)}
          style={{
            cursor: readonly ? 'default' : 'pointer',
            fontSize: `${size}px`,
            color: (hover || value) >= star ? '#f59e0b' : '#d1d5db',
            transition: 'color 0.15s',
          }}
        >
          ★
        </span>
      ))}
    </div>
  );
}

function ReviewsSection({ pathId, lessonId }) {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(null);
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formRating, setFormRating] = useState(0);
  const [formText, setFormText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [error, setError] = useState('');

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const [revData, statsData] = await Promise.allSettled([
        getLessonReviews(pathId, lessonId, sort, page),
        getLessonReviewStats(pathId, lessonId),
      ]);
      if (revData.status === 'fulfilled') {
        setReviews(revData.value.reviews || []);
        setTotal(revData.value.total || 0);
      }
      if (statsData.status === 'fulfilled') {
        setStats(statsData.value);
      }
    } catch (e) {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, [pathId, lessonId, sort, page]);

  useEffect(() => { loadReviews(); }, [loadReviews]);

  const handleSubmitReview = async () => {
    if (formRating === 0) { setError('Vui long chon so sao'); return; }
    setSubmitting(true);
    setError('');
    try {
      await createLessonReview(pathId, lessonId, { rating: formRating, review_text: formText });
      setHasReviewed(true);
      setShowForm(false);
      setFormRating(0);
      setFormText('');
      loadReviews();
    } catch (e) {
      setError(e.message || 'Khong the gui review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (reviewId, voted) => {
    try {
      if (voted) {
        await unvoteReviewHelpful(reviewId);
      } else {
        await voteReviewHelpful(reviewId);
      }
      loadReviews();
    } catch {}
  };

  return (
    <div style={{ marginTop: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>
          Danh gia ({total})
        </h3>
        {!hasReviewed && !showForm && (
          <button className="btn btn-primary" onClick={() => setShowForm(true)} style={{ fontSize: '13px', padding: '6px 16px' }}>
            Viet review
          </button>
        )}
      </div>

      {/* Stats bar */}
      {stats && stats.total_reviews > 0 && (
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '16px', padding: '12px 16px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '32px', fontWeight: 800, color: '#f59e0b' }}>{stats.average_rating}</div>
            <StarRating value={Math.round(stats.average_rating)} readonly size={14} />
            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>{stats.total_reviews} danh gia</div>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.rating_distribution?.[star] || 0;
              const pct = stats.total_reviews > 0 ? (count / stats.total_reviews * 100) : 0;
              return (
                <div key={star} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                  <span style={{ width: '12px', color: 'var(--text-tertiary)' }}>{star}</span>
                  <span style={{ color: '#f59e0b' }}>★</span>
                  <div style={{ flex: 1, height: '6px', background: 'var(--bg-primary)', borderRadius: '99px', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: '#f59e0b', borderRadius: '99px' }} />
                  </div>
                  <span style={{ width: '24px', color: 'var(--text-tertiary)', textAlign: 'right' }}>{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Write review form */}
      {showForm && (
        <div className="card" style={{ padding: '16px', marginBottom: '16px' }}>
          <div style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>So sao</div>
            <StarRating value={formRating} onChange={setFormRating} size={28} />
          </div>
          <textarea
            value={formText}
            onChange={(e) => setFormText(e.target.value)}
            placeholder="Chia se kinh nghiem hoc tap cua ban..."
            style={{
              width: '100%', minHeight: '80px', padding: '10px 12px',
              borderRadius: 'var(--radius-md)', border: '1px solid var(--border)',
              background: 'var(--bg-secondary)', color: 'var(--text-primary)',
              fontSize: '13px', fontFamily: 'inherit', resize: 'vertical',
            }}
          />
          {error && <div style={{ color: '#ef4444', fontSize: '12px', margin: '8px 0' }}>{error}</div>}
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <button className="btn btn-primary" onClick={handleSubmitReview} disabled={submitting} style={{ fontSize: '13px' }}>
              {submitting ? 'Dang gui...' : 'Gui review'}
            </button>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)} style={{ fontSize: '13px' }}>Huy</button>
          </div>
        </div>
      )}

      {/* Sort tabs */}
      {reviews.length > 0 && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
          {[['recent', 'Moi nhat'], ['helpful', 'Huu ich'], ['rating', 'Cao diem']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => { setSort(val); setPage(1); }}
              style={{
                padding: '4px 12px', borderRadius: '99px', border: 'none', fontSize: '12px', fontWeight: 600,
                cursor: 'pointer',
                background: sort === val ? 'var(--primary)' : 'var(--bg-secondary)',
                color: sort === val ? 'white' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Reviews list */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-tertiary)' }}>Dang tai...</div>
      ) : reviews.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-tertiary)', fontSize: '13px' }}>
          Chua co danh gia nao. Be the first to review!
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {reviews.map((review) => (
            <div key={review.review_id} className="card" style={{ padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: 700, color: 'white',
                }}>
                  {(review.user_name || 'A')[0].toUpperCase()}
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600 }}>{review.user_name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <StarRating value={review.rating} readonly size={12} />
                    <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                      {new Date(review.created_at).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                </div>
              </div>
              {review.review_text && (
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 8px', lineHeight: 1.6 }}>
                  {review.review_text}
                </p>
              )}
              <button
                onClick={() => handleVote(review.review_id, review.user_has_voted_helpful)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: '12px', color: review.user_has_voted_helpful ? 'var(--primary)' : 'var(--text-tertiary)',
                  display: 'flex', alignItems: 'center', gap: '4px', padding: '2px 0',
                }}
              >
                <span style={{ fontSize: '14px' }}>{review.user_has_voted_helpful ? '★' : '☆'}</span>
                Huu ich ({review.helpful_count})
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function LearningPathDetailPage() {
  const navigate = useNavigate();
  const { pathId } = useParams();
  const { canUse, recordUsage } = useSubscription();
  const [showPaywall, setShowPaywall] = useState(false);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [activeLessonContents, setActiveLessonContents] = useState([]);
  const [savingProgress, setSavingProgress] = useState(false);
  const [lessonSRStatus, setLessonSRStatus] = useState({});

  useEffect(() => {
    loadDetail();
  }, [pathId]);

  useEffect(() => {
    if (detail?.path?.path_id) {
      getLessonSpacedReviewStatus(detail.path.path_id).then(data => {
        if (Array.isArray(data)) {
          const statusMap = {};
          data.forEach(item => { statusMap[item.lesson_id] = item; });
          setLessonSRStatus(statusMap);
        }
      }).catch(() => {});
    }
  }, [detail]);

  const loadDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getLearningPathDetail(pathId);
      setDetail(data);
      if (data.lessons?.length > 0) {
        setActiveLessonId(data.lessons[0].lesson.lesson_id);
        const firstLesson = data.lessons[0];
        if (firstLesson.lesson.lesson_id) {
          loadLessonContents(pathId, firstLesson.lesson.lesson_id);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load learning path');
    } finally {
      setLoading(false);
    }
  };

  const loadLessonContents = async (pid, lessonId) => {
    try {
      const data = await getLesson(pid, lessonId);
      setActiveLessonContents(data.contents || []);
    } catch {
      setActiveLessonContents([]);
    }
  };

  const handleSelectLesson = async (lessonSummary) => {
    if (!lessonSummary.is_unlocked) return;
    setActiveLessonId(lessonSummary.lesson.lesson_id);
    await loadLessonContents(pathId, lessonSummary.lesson.lesson_id);
  };

  const handleCompleteContent = async (type) => {
    if (!activeLessonId || !detail) return;
    setSavingProgress(true);
    try {
      const data = { status: 'in_progress' };
      if (type === 'video') {
        data.video_completed = true;
        data.video_watched = true;
      }
      await saveLessonProgress(pathId, activeLessonId, data);
      await loadDetail();
    } catch (err) {
      console.error('Save progress error:', err);
    } finally {
      setSavingProgress(false);
    }
  };

  const handleStartPractice = async () => {
    if (!activeLessonId || !detail) return;
    if (!canUse('practice')) { setShowPaywall(true); return; }
    try {
      const result = await startLessonPractice(pathId, activeLessonId, { difficulty: 'medium', n_questions: 3 });
      recordUsage('practice');
      navigate(`/practice/${result.session_id}`, {
        state: {
          startConfig: {
            role: '',
            industry: '',
            nQuestions: 3,
            difficulty: 'medium',
            topicId: activeLessonId,
            topicName: detail.path.name,
          },
        },
      });
    } catch (err) {
      console.error('Start practice error:', err);
    }
  };

  const handleSaveVideoProgress = async (lessonId, data) => {
    try {
      await saveVideoProgress(pathId, lessonId, data);
    } catch (e) {
      console.error('Video progress save failed:', e);
    }
  };

  if (loading) {
    return (
      <AppShell active="courses" topEyebrow="Learning Paths">
        <div style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Loader size={18} className="spin" />
            <span>Đang tải...</span>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!detail) {
    return (
      <AppShell active="courses" topEyebrow="Learning Paths">
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-tertiary)' }}>
          <p>Không tìm thấy learning path.</p>
          <button className="btn btn-secondary" onClick={() => navigate('/learning-paths')}>
            <ArrowLeft size={16} />
            <span>Quay lại</span>
          </button>
        </div>
      </AppShell>
    );
  }

  const { path, lessons, total_lessons, completed_lessons } = detail;
  const activeLesson = lessons.find(l => l.lesson.lesson_id === activeLessonId);
  const color = path.color || '#1a4a6e';
  const completionPct = total_lessons > 0 ? Math.round((completed_lessons / total_lessons) * 100) : 0;

  return (
    <AppShell active="courses" topEyebrow="Learning Paths">
      {/* Header */}
      <div className="card" style={{ marginBottom: '20px', padding: '20px', borderRadius: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/learning-paths')}>
            <ArrowLeft size={16} />
          </button>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: '4px' }}>
              Specialization
            </div>
            <h1 style={{ fontSize: '26px', fontWeight: 800, margin: '0 0 8px', color: 'var(--text-primary)' }}>
              {path.name}
            </h1>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
              {path.description}
            </p>
            <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span className="badge badge-info">{total_lessons} lessons</span>
              <span className="badge badge-warning">{path.estimated_hours || 1}h total</span>
              <span className="badge badge-success">{completionPct}% complete</span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontSize: '13px', fontWeight: 600 }}>
            {completed_lessons}/{total_lessons} bài học hoàn thành
          </span>
          <span style={{ fontSize: '13px', fontWeight: 700, color }}>
            {completionPct}%
          </span>
        </div>
        <div style={{ height: '8px', borderRadius: '99px', background: 'var(--bg-secondary)', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${total_lessons > 0 ? (completed_lessons / total_lessons) * 100 : 0}%`,
            background: `linear-gradient(90deg, ${color}, ${color}aa)`,
            borderRadius: '99px',
            transition: 'width 0.5s ease',
          }} />
        </div>
      </div>

      {/* Main content: sidebar + viewer */}
      <div style={{
        display: 'grid', gridTemplateColumns: '320px 1fr', gap: '20px', alignItems: 'start',
      }}>
        {/* Sidebar: lessons list */}
        <div className="card" style={{ padding: '16px', position: 'sticky', top: '16px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '8px', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>
            Syllabus
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
            Course Content
          </div>
          <div style={{ display: 'grid', gap: '6px' }}>
            {lessons.map((ls, idx) => (
              <LessonItem
                key={ls.lesson.lesson_id}
                lessonSummary={ls}
                isActive={ls.lesson.lesson_id === activeLessonId}
                onClick={() => handleSelectLesson(ls)}
                index={idx}
                srStatus={lessonSRStatus[ls.lesson.lesson_id]}
              />
            ))}
          </div>
        </div>

        {/* Content viewer */}
        <div>
          {activeLesson && (
            <LessonContentViewer
              lesson={activeLesson.lesson}
              contents={activeLessonContents}
              progress={activeLesson.progress}
              onComplete={handleCompleteContent}
              onStartPractice={handleStartPractice}
              onSaveVideo={handleSaveVideoProgress}
              lessonId={activeLesson.lesson.lesson_id}
            />
          )}

          {activeLesson && (
            <div style={{ marginTop: '20px' }}>
              <ReviewsSection
                pathId={pathId}
                lessonId={activeLesson.lesson.lesson_id}
              />
            </div>
          )}
        </div>
      </div>
      {showPaywall && <PaywallModal type="practice" onClose={() => setShowPaywall(false)} />}
    </AppShell>
  );
}
