import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, CheckCircle, ChevronDown,
  ChevronLeft, ChevronRight, FileText, GraduationCap,
  HelpCircle, Loader, PlayCircle, Star, Target,
} from 'lucide-react';
import {
  getLearningPathDetail,
  getLesson,
  saveLessonProgress,
  savePathProgress,
  saveVideoProgress,
  getVideoProgress,
  getVideoNotes,
  saveVideoNote,
  prefetchLesson,
} from '../services/learning_path/api_learning_path';

const BRAND_BLUE = '#0056d2';

function preferredPracticeLanguage() {
  const value = localStorage.getItem('app_language') || 'vi';
  if (value === 'en') return 'English';
  if (value === 'zh') return '中文';
  return 'Tiếng Việt';
}

// ── Practice Setup Component (Inline) ─────────────────────────────────────────
function PracticeSetup({ onStart, onClose, path, lesson }) {
  const language = preferredPracticeLanguage();
  const difficulty = 'Dễ';
  const displayRole = path?.target_role || 'Software Engineer';
  const topic = lesson?.title || path?.name || 'Interview practice';
  const lessonDescription = lesson?.description || path?.description || 'Luyện trả lời theo đúng nội dung bài học hiện tại và nhận phản hồi sau phiên luyện tập.';
  const focusItems = [
    path?.name ? `Lộ trình: ${path.name}` : null,
    lesson?.lesson_type ? `Dạng bài: ${lesson.lesson_type.replaceAll('_', ' ')}` : null,
    `Vai trò mục tiêu: ${displayRole}`,
  ].filter(Boolean);

  return (
    <div className="lp-practice-setup">
      <div className="lp-practice-setup-card">
        <button className="lp-practice-setup-close" onClick={onClose}>✕</button>
        <div className="lp-practice-setup-header">
          <div className="lp-practice-setup-mark">
            <PlayCircle size={22} />
          </div>
          <span className="lp-practice-setup-kicker">Interview Practice · Stage 1</span>
          <h2>{topic}</h2>
          <p>{lessonDescription}</p>
        </div>

        <div className="lp-practice-topic-card">
          <div className="lp-practice-topic-icon"><Target size={18} /></div>
          <div>
            <span>Chủ đề luyện tập</span>
            <strong>{displayRole}</strong>
            <p>AI interviewer sẽ hỏi bám theo bài học này và gợi ý cách trả lời rõ ý hơn.</p>
          </div>
        </div>

        <div className="lp-practice-focus-list">
          {focusItems.map((item) => (
            <div className="lp-practice-focus-item" key={item}>
              <CheckCircle size={15} />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div className="lp-practice-setup-features">
          <div className="lp-practice-setup-feature">
            <span className="lp-practice-setup-feature-icon" aria-hidden="true">
              <BookOpen size={20} />
            </span>
            <div>
              <strong>Phiên luyện tập ngắn, dễ bắt đầu</strong>
              <p>Mặc định Tiếng Việt, độ khó Dễ. Sau phiên luyện tập bạn sẽ nhận nhận xét để cải thiện câu trả lời.</p>
            </div>
          </div>
        </div>

        <button
          className="lp-practice-setup-start"
          onClick={() => onStart({ language, difficulty })}
        >
          Bắt đầu luyện tập
        </button>
      </div>

      <style>{`
        .lp-practice-setup {
          width: 100%;
          aspect-ratio: 16 / 9;
          max-height: calc(100vh - 52px - 200px);
          background:
            radial-gradient(circle at 20% 12%, rgba(45, 138, 158, 0.12), transparent 30%),
            linear-gradient(135deg, #f8fafc 0%, #ffffff 55%, #eef6f8 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          padding: 24px;
        }

        .lp-practice-setup-card {
          background: #fff;
          border: 1px solid #dbe3ef;
          border-radius: 18px;
          padding: 30px;
          width: 100%;
          max-width: 560px;
          box-shadow: 0 22px 55px rgba(15, 23, 42, 0.12);
          position: relative;
        }

        .lp-practice-setup-close {
          position: absolute;
          top: 12px;
          right: 12px;
          background: #f3f4f6;
          border: none;
          border-radius: 6px;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 14px;
          color: #6b7280;
          transition: background 0.15s;
        }

        .lp-practice-setup-close:hover {
          background: #e5e7eb;
        }

        .lp-practice-setup-header {
          text-align: left;
          margin-bottom: 18px;
        }

        .lp-practice-setup-mark {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: #e8f3f7;
          color: #1a4a6e;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 14px;
        }

        .lp-practice-setup-kicker {
          display: block;
          font-size: 11px;
          font-weight: 800;
          color: #2d8a9e;
          text-transform: uppercase;
          letter-spacing: .08em;
          margin-bottom: 7px;
        }

        .lp-practice-setup-header h2 {
          font-size: 24px;
          line-height: 1.2;
          font-weight: 800;
          color: #162033;
          margin: 0 0 8px;
        }

        .lp-practice-setup-header p {
          font-size: 14px;
          line-height: 1.6;
          color: #5b6778;
          margin: 0;
        }

        .lp-practice-topic-card {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          padding: 14px;
          border: 1px solid #dbe3ef;
          border-radius: 14px;
          background: #f8fafc;
          margin-bottom: 14px;
        }

        .lp-practice-topic-icon {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #e8f3f7;
          color: #1a4a6e;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .lp-practice-topic-card span {
          display: block;
          font-size: 11px;
          font-weight: 700;
          color: #6b7280;
          margin-bottom: 2px;
        }

        .lp-practice-topic-card strong {
          display: block;
          color: #162033;
          font-size: 14px;
          margin-bottom: 3px;
        }

        .lp-practice-topic-card p {
          margin: 0;
          color: #5b6778;
          font-size: 12px;
          line-height: 1.45;
        }

        .lp-practice-focus-list {
          display: grid;
          gap: 8px;
          margin-bottom: 14px;
        }

        .lp-practice-focus-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #425066;
        }

        .lp-practice-focus-item svg {
          color: #10b981;
          flex-shrink: 0;
        }

        .lp-practice-setup-features {
          margin-bottom: 20px;
        }

        .lp-practice-setup-feature {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 14px;
          background: #fff;
          border: 1px solid #edf1f7;
          border-radius: 14px;
        }

        .lp-practice-setup-feature-icon {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #f0fdf4;
          color: #059669;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .lp-practice-setup-feature strong {
          display: block;
          font-size: 13px;
          color: #1f2937;
          margin-bottom: 2px;
        }

        .lp-practice-setup-feature p {
          font-size: 12px;
          color: #6b7280;
          margin: 0;
        }

        .lp-practice-setup-start {
          width: 100%;
          padding: 13px 20px;
          background: #1a4a6e;
          color: #fff;
          border: none;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 800;
          cursor: pointer;
          transition: transform 0.15s, box-shadow 0.15s, background 0.15s;
        }

        .lp-practice-setup-start:hover {
          background: #153c59;
          box-shadow: 0 12px 28px rgba(26, 74, 110, 0.25);
          transform: translateY(-1px);
        }
      `}</style>
    </div>
  );
}

// ── Practice Frame Component (Embedded) ──────────────────────────────────────
function PracticeFrame({ pathId, lessonId, language, difficulty, path, onClose, onComplete }) {
  const sessionId = useId().replaceAll(':', '');
  const targetRole = path?.target_role || 'Software Engineer';
  const params = new URLSearchParams({
    sessionId,
    lang: language,
    diff: difficulty,
    pathId,
    lessonId,
    targetRole,
  });
  const practiceUrl = `/practice/session?${params.toString()}`;

  return (
    <div className="lp-practice-frame">
      <div className="lp-practice-frame-actions">
        <button className="lp-practice-frame-close" onClick={onClose}>
          ← Quay lại
        </button>
        <button className="lp-practice-frame-complete" onClick={onComplete}>
          Hoàn thành luyện tập
        </button>
      </div>
      <div className="lp-practice-iframe-wrapper">
        <iframe
          src={practiceUrl}
          title="Practice Session"
          className="lp-practice-iframe"
        />
      </div>

      <style>{`
        .lp-practice-frame {
          width: 100%;
          height: calc(100vh - 52px);
          position: relative;
          background: #f8fafc;
        }

        .lp-practice-iframe-wrapper {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
        }

        .lp-practice-iframe {
          width: 100%;
          height: 100%;
          border: none;
        }

        .lp-practice-frame-actions {
          position: absolute;
          top: 16px;
          left: 16px;
          z-index: 100;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .lp-practice-frame-close,
        .lp-practice-frame-complete {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 600;
          color: #374151;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
          transition: all 0.15s;
        }

        .lp-practice-frame-close:hover {
          background: #f9fafb;
          border-color: #667eea;
          color: #667eea;
        }

        .lp-practice-frame-complete {
          background: #1a4a6e;
          border-color: #1a4a6e;
          color: #fff;
        }

        .lp-practice-frame-complete:hover {
          background: #153c59;
          border-color: #153c59;
        }
      `}</style>
    </div>
  );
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

function lessonStatus(item, isActive) {
  if (isActive) return 'active';
  if (item?.is_completed) return 'completed';
  if (item?.is_unlocked === false) return 'locked';
  return 'open';
}

function getVideoContent(contents = []) {
  return contents.find((c) => c.content_type === 'video_url' || c.content_type === 'video_theory');
}

function getVideoUrl(content) {
  const data = content?.content_data || {};
  const rawUrl = data.url || data.video_url || data.videoUrl || data.source_url || data.src || '';
  return normalizeVideoUrl(rawUrl);
}

function normalizeVideoUrl(url = '') {
  const value = String(url || '').trim();
  if (!value) return '';

  try {
    const parsed = new URL(value);
    const isLocalMinio =
      parsed.port === '9000' &&
      ['localhost', '127.0.0.1', 'host.docker.internal'].includes(parsed.hostname);
    if (isLocalMinio) {
      return `/minio${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // Relative URLs can be used as-is.
  }

  return value;
}

function getYouTubeId(url = '') {
  const value = String(url || '').trim();
  if (!value) return '';

  const patterns = [
    /(?:youtube\.com\/watch\?v=)([^&?#]+)/i,
    /(?:youtube\.com\/embed\/)([^&?#/]+)/i,
    /(?:youtube-nocookie\.com\/embed\/)([^&?#/]+)/i,
    /(?:youtu\.be\/)([^&?#/]+)/i,
    /(?:youtube\.com\/shorts\/)([^&?#/]+)/i,
  ];

  for (const pattern of patterns) {
    const match = value.match(pattern);
    if (match?.[1]) return match[1];
  }

  return '';
}

function toYouTubeEmbedUrl(url = '') {
  const id = getYouTubeId(url);
  if (!id) return '';
  const origin = typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '';
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&enablejsapi=1${origin}`;
}

function toYouTubeWatchUrl(url = '') {
  const id = getYouTubeId(url);
  return id ? `https://www.youtube.com/watch?v=${id}` : url;
}

function storageKey(...parts) {
  return ['lpLesson', ...parts].join(':');
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') return Promise.reject(new Error('YouTube API unavailable'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (window.__youtubeIframeApiPromise) return window.__youtubeIframeApiPromise;

  window.__youtubeIframeApiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      resolve(window.YT);
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => reject(new Error('Failed to load YouTube player'));
      document.head.appendChild(script);
    }
  });

  return window.__youtubeIframeApiPromise;
}

function getLessonQuestion(contents = []) {
  const practice = contents.find((c) => c.content_type === 'practice_exercise');
  const reflection = contents.find((c) => c.content_type === 'reflection_prompt');
  const practiceQuestions = practice?.content_data?.questions || [];
  if (practiceQuestions.length > 0) return practiceQuestions[0];
  return reflection?.content_data?.question || 'What is the most important idea you learned from this lesson?';
}

function getQuizQuestion(contents = []) {
  const quiz = contents.find((c) => c.content_type === 'quick_quiz');
  return quiz?.content_data?.questions?.[0] || null;
}

// ── Video Player ──────────────────────────────────────────────────────────────
function VideoPlayer({ lesson, contents, pathId, lessonId, color, onPlayerApi, onVideoCompleted }) {
  const playerRef = useRef(null);
  const youtubePlayerRef = useRef(null);
  const pendingSeekRef = useRef(0);
  const youtubeContainerId = useId().replace(/:/g, '-');
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(0);       // 0-1 fraction
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [seeking, setSeeking] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [videoError, setVideoError] = useState('');

  // Get video URL from contents
  const videoContent = getVideoContent(contents);
  const videoUrl = getVideoUrl(videoContent);
  const youtubeVideoId = getYouTubeId(videoUrl);
  const youtubeEmbedUrl = toYouTubeEmbedUrl(videoUrl);
  const youtubeWatchUrl = toYouTubeWatchUrl(videoUrl);
  const isYouTube = Boolean(youtubeVideoId);
  const estimatedMins = lesson?.estimated_minutes || 8;

  useEffect(() => {
    if (!onPlayerApi) return undefined;
    onPlayerApi({
      getCurrentTime: () => {
        if (youtubePlayerRef.current?.getCurrentTime) return youtubePlayerRef.current.getCurrentTime() || 0;
        return playerRef.current?.currentTime || 0;
      },
      captureFrame: () => {
        if (isYouTube) return `https://img.youtube.com/vi/${youtubeVideoId}/hqdefault.jpg`;
        const video = playerRef.current;
        if (!video || !video.videoWidth || !video.videoHeight) return '';
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.82);
      },
    });
    return () => onPlayerApi(null);
  }, [isYouTube, onPlayerApi, videoUrl]);

  useEffect(() => {
    if (!isYouTube) return undefined;
    let cancelled = false;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled) return;
        youtubePlayerRef.current = new YT.Player(youtubeContainerId, {
          videoId: youtubeVideoId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              const d = Number(event.target.getDuration?.() || 0);
              if (d > 0) {
                setDuration(d);
                setLoaded(true);
              }
              if (pendingSeekRef.current > 0) {
                event.target.seekTo(pendingSeekRef.current, true);
              }
            },
            onStateChange: (event) => {
              const YTState = window.YT?.PlayerState;
              setPlaying(event.data === YTState?.PLAYING);
              if (event.data === YTState?.ENDED) {
                setPlayed(1);
                onVideoCompleted?.();
                const d = Number(event.target.getDuration?.() || 0);
                if (d > 0) {
                  saveVideoProgress(pathId, lessonId, {
                    current_time_seconds: Math.round(d),
                    duration_seconds: Math.round(d),
                    is_completed: true,
                    playback_speed: playbackSpeed,
                    watch_time_seconds: Math.round(d),
                  }).catch(() => {});
                }
              }
            },
            onError: () => {
              setPlaying(false);
              setVideoError('YouTube refused embedded playback for this video. Open it in YouTube to watch it.');
            },
          },
        });
      })
      .catch(() => {
        setVideoError('YouTube player could not be loaded. Open the video in YouTube.');
      });

    return () => {
      cancelled = true;
      youtubePlayerRef.current?.destroy?.();
      youtubePlayerRef.current = null;
    };
  }, [isYouTube, lessonId, onVideoCompleted, pathId, youtubeContainerId, youtubeVideoId]);

  useEffect(() => {
    if (!isYouTube) return undefined;
    const interval = setInterval(() => {
      const player = youtubePlayerRef.current;
      if (!player?.getCurrentTime) return;
      const d = Number(player.getDuration?.() || 0);
      const current = Number(player.getCurrentTime?.() || 0);
      if (d > 0) {
        setDuration(d);
        setLoaded(true);
        setPlayed(Math.min(1, Math.max(0, current / d)));
        if (current / d >= 0.9) onVideoCompleted?.();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isYouTube, onVideoCompleted]);

  // Load saved progress on mount
  useEffect(() => {
    if (!videoUrl) return;
    getVideoProgress(pathId, lessonId)
      .then((data) => {
        const savedSec = data?.current_time_seconds ?? data?.video_last_position_seconds ?? 0;
        if (data?.video_completed || data?.is_completed || data?.status === 'completed') {
          onVideoCompleted?.();
        }
        if (savedSec > 0) {
          pendingSeekRef.current = savedSec;
        }
        if (savedSec > 0 && duration > 0 && !isYouTube) {
          const seekFrac = savedSec / duration;
          setPlayed(seekFrac);
          if (playerRef.current) {
            playerRef.current.currentTime = savedSec;
          }
        }
      })
      .catch(() => {});
  }, [duration, isYouTube, lessonId, pathId, videoUrl]);

  // Save progress every 10s
  useEffect(() => {
    if (!videoUrl || duration === 0) return;
    const interval = setInterval(() => {
      if (!seeking) {
        const currentSec = played * duration;
        if (currentSec / duration >= 0.9) {
          onVideoCompleted?.();
        }
        saveVideoProgress(pathId, lessonId, {
          current_time_seconds: Math.round(currentSec),
          duration_seconds: Math.round(duration),
          is_completed: currentSec / duration >= 0.9,
          playback_speed: playbackSpeed,
          watch_time_seconds: Math.round(currentSec),
        }).catch(() => {});
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [duration, lessonId, pathId, playbackSpeed, played, seeking, videoUrl]);

  function fmt(s) {
    const totalSec = Math.round(s);
    return Math.floor(totalSec / 60) + ':' + String(totalSec % 60).padStart(2, '0');
  }

  const totalSec = duration > 0 ? duration : estimatedMins * 60;
  const progress = totalSec > 0 ? (played * 100) : 0;
  const currentSec = played * totalSec;

  const handleSeekChange = (e) => {
    setPlayed(parseFloat(e.target.value) / 100);
  };

  const handleSeekMouseDown = () => setSeeking(true);
  const handleSeekMouseUp = (e) => {
    setSeeking(false);
    const fraction = parseFloat(e.target.value) / 100;
    if (youtubePlayerRef.current?.seekTo) {
      youtubePlayerRef.current.seekTo(fraction * totalSec, true);
    } else if (playerRef.current) {
      playerRef.current.currentTime = fraction * totalSec;
    }
  };

  const handleTimeUpdate = (event) => {
    if (!seeking && duration > 0) {
      const current = event?.currentTarget?.currentTime ?? playerRef.current?.currentTime ?? 0;
      setPlayed(Math.min(1, Math.max(0, current / duration)));
    }
  };

  const handleDuration = (event) => {
    const d = event?.currentTarget?.duration ?? playerRef.current?.duration ?? 0;
    if (Number.isFinite(d) && d > 0) {
      setDuration(d);
      setLoaded(true);
    }
  };

  const togglePlay = async () => {
    const video = playerRef.current;
    const youtubePlayer = youtubePlayerRef.current;
    if (youtubePlayer?.playVideo) {
      if (playing) {
        youtubePlayer.pauseVideo();
      } else {
        youtubePlayer.playVideo();
      }
      return;
    }
    if (!video) return;

    if (video.paused) {
      try {
        await video.play();
        setPlaying(true);
      } catch (error) {
        setPlaying(false);
        setVideoError('Cannot play this video in the browser.');
      }
      return;
    }

    video.pause();
    setPlaying(false);
  };

  const cyclePlaybackSpeed = () => {
    const speeds = [1, 1.25, 1.5, 2];
    const next = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length];
    setPlaybackSpeed(next);
    if (youtubePlayerRef.current?.setPlaybackRate) {
      youtubePlayerRef.current.setPlaybackRate(next);
    }
    if (playerRef.current) {
      playerRef.current.playbackRate = next;
    }
  };

  // practice_only and summary_synthesis lessons have no video by design — don't show the placeholder
  const NO_VIDEO_TYPES = ['practice_only', 'summary_synthesis'];
  if (!videoUrl && NO_VIDEO_TYPES.includes(lesson?.lesson_type)) {
    return null;
  }

  // Render native controls if no URL
  if (!videoUrl) {
    return (
      <div className="lp-video-wrap">
        <div className="lp-video-placeholder">
          <div className="lp-video-scene">
            <div className="lp-scene-bakery">
              <div className="lp-scene-shelf">
                <div className="lp-scene-robot" />
              </div>
            </div>
            <div className="lp-scene-presenter">
              <div className="lp-scene-person">
                <div className="lp-scene-head" />
                <div className="lp-scene-body" />
              </div>
            </div>
            <div className="lp-scene-monitor">
              <div className="lp-monitor-screen">
                <div className="lp-monitor-red">
                  <div className="lp-monitor-logo" />
                </div>
                <div className="lp-monitor-text">
                  <div className="lp-monitor-title">{lesson?.title || 'Lesson'}</div>
                  <div className="lp-monitor-bar" />
                  <div className="lp-monitor-sub">Video not available</div>
                </div>
              </div>
              <div className="lp-monitor-stand" />
            </div>
          </div>
        </div>
        <div className="lp-video-controls">
          <div className="lp-progress-timeline">
            <div className="lp-progress-timeline-fill" style={{ width: '0%' }} />
          </div>
          <span className="lp-time-display">0:00 / {fmt(estimatedMins * 60)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`lp-video-wrap ${youtubeEmbedUrl ? 'youtube' : ''}`}>
      <div className="lp-video-player-container">
        {youtubeEmbedUrl ? (
          <>
            <div id={youtubeContainerId} className="lp-video-iframe" />
            <a
              className="lp-video-open-youtube"
              href={youtubeWatchUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open in YouTube
            </a>
          </>
        ) : (
          <video
            ref={playerRef}
            className="lp-video-element"
            src={videoUrl}
            preload="metadata"
            playsInline
            onPlay={() => {
              setPlaying(true);
              setVideoError('');
            }}
            onPause={() => setPlaying(false)}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleDuration}
            onDurationChange={handleDuration}
            onCanPlay={handleDuration}
            onError={() => {
              setPlaying(false);
              setVideoError('Video could not be loaded from MinIO.');
            }}
            onEnded={() => {
              setPlaying(false);
              setPlayed(1);
              onVideoCompleted?.();
              // Mark as completed
              if (duration > 0) {
                saveVideoProgress(pathId, lessonId, {
                  current_time_seconds: Math.round(duration),
                  duration_seconds: Math.round(duration),
                  is_completed: true,
                  playback_speed: playbackSpeed,
                  watch_time_seconds: Math.round(duration),
                }).catch(() => {});
              }
            }}
            width="100%"
            height="100%"
          />
        )}
        {videoError ? (
          <div className="lp-video-error">
            <div>{videoError}</div>
            <a href={videoUrl} target="_blank" rel="noreferrer">Open video file</a>
          </div>
        ) : null}
      </div>

      {/* Custom controls overlay */}
      <div className="lp-video-controls">
        <div className="lp-progress-timeline">
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(progress)}
            onChange={handleSeekChange}
            onMouseDown={handleSeekMouseDown}
            onMouseUp={handleSeekMouseUp}
            className="lp-progress-slider"
          />
          <div className="lp-progress-timeline-fill" style={{ width: `${progress}%` }} />
        </div>

        <button
          className="lp-ctrl-btn"
          title="Rewind 10s"
          onClick={() => {
            const newTime = Math.max(0, currentSec - 10);
            if (youtubePlayerRef.current?.seekTo) {
              youtubePlayerRef.current.seekTo(newTime, true);
            } else if (playerRef.current) {
              playerRef.current.currentTime = newTime;
            }
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" />
          </svg>
        </button>

        <button
          className="lp-ctrl-btn lp-ctrl-play"
          title={playing ? 'Pause' : 'Play'}
          onClick={togglePlay}
        >
          {playing ? (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          ) : (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        <button
          className="lp-ctrl-btn"
          title="Forward 10s"
          onClick={() => {
            const newTime = Math.min(totalSec, currentSec + 10);
            if (youtubePlayerRef.current?.seekTo) {
              youtubePlayerRef.current.seekTo(newTime, true);
            } else if (playerRef.current) {
              playerRef.current.currentTime = newTime;
            }
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M18 13c0 3.31-2.69 6-6 6s-6-2.69-6-6 2.69-6 6-6v4l5-5-5-5v4c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8h-2z" />
          </svg>
        </button>

        <span className="lp-time-display">
          {fmt(currentSec)} / {fmt(totalSec)}
        </span>

        <div className="lp-ctrl-right">
          <button className="lp-speed-btn" onClick={cyclePlaybackSpeed}>{playbackSpeed}x</button>
          <button className="lp-ctrl-btn" title="Playback speed" onClick={cyclePlaybackSpeed}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
          <button className="lp-ctrl-btn" title="Fullscreen" onClick={() => {
            const container = document.querySelector('.lp-video-player-container');
            if (container) {
              if (document.fullscreenElement) {
                document.exitFullscreen();
              } else {
                container.requestFullscreen?.();
              }
            }
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Week / Section Group ──────────────────────────────────────────────────────
function WeekGroup({
  section,
  group,
  pathId,
  path,
  currentLessonId,
  currentSectionId,
  isOpen,
  isLocked,
  checkpointEnabled,
  checkpointCompleted,
  checkpointActive,
  stageIndex,
  onToggle,
  onCheckpointClick,
  onLessonClick,
}) {
  const lessons = group.lessons || [];

  const lessonsDone = lessons.every((l) => l.is_completed);

  return (
    <div className={`lp-lesson-week-item ${isLocked ? 'locked' : ''}`}>
      <button className="lp-lesson-week-header" onClick={onToggle} disabled={isLocked}>
        <div className="lp-lesson-week-meta">
          <span className="lp-week-label">{section?.title || 'Week'}</span>
          {isLocked ? <span className="lp-week-locked">Locked</span> : null}
        </div>
        <div className="lp-lesson-week-right">
          {lessonsDone && lessons.length > 0 ? (
            <span className="lp-week-complete-check">
              <CheckCircle size={14} />
            </span>
          ) : null}
          <svg
            className={`lp-lesson-chevron ${isOpen && !isLocked ? 'open' : ''}`}
            width="18" height="18" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2.5"
          >
            <path d="M18 15l-6-6-6 6" />
          </svg>
        </div>
      </button>

      <div className={`lp-lesson-list ${isOpen && !isLocked ? 'open' : ''}`}>
        {lessons.map((item) => {
          const lesson = item.lesson || {};
          const isActive = lesson.lesson_id === currentLessonId;
          const isCompleted = Boolean(item.is_completed);
          const status = lessonStatus(item, isActive);
          const itemClass = [
            isActive ? 'active' : '',
            isCompleted ? 'completed' : '',
            status === 'locked' ? 'locked' : '',
          ].filter(Boolean).join(' ');
          return (
            <button
              key={lesson.lesson_id}
              className={`lp-lesson-item ${itemClass}`}
              onClick={() => {
                onLessonClick?.();
                if (!isLocked && status !== 'locked' && lesson.lesson_id !== currentLessonId) {
                  window.location.href = `/learning-paths/${pathId}/lesson/${lesson.lesson_id}`;
                }
              }}
              disabled={isLocked || status === 'locked'}
            >
              <div className="lp-lesson-check">
                {isCompleted ? (
                  <CheckCircle size={14} />
                ) : isActive ? (
                  <div className="lp-lesson-check-dot" />
                ) : (
                  <div className="lp-lesson-check-empty" />
                )}
              </div>
              <div className="lp-lesson-info">
                <span className="lp-lesson-name">{lesson.title}</span>
                <span className="lp-lesson-meta">
                  {formatType(lesson.lesson_type)} · {lesson.estimated_minutes || 15} min
                </span>
              </div>
            </button>
          );
        })}
        <button
          className={`lp-lesson-item lp-section-practice-item ${checkpointActive ? 'active' : ''} ${checkpointCompleted ? 'completed' : checkpointEnabled ? 'open' : 'locked'}`}
          onClick={() => onCheckpointClick?.(stageIndex, section?.section_id)}
          disabled={!checkpointEnabled}
        >
          <div className="lp-lesson-check">
            {checkpointCompleted ? <CheckCircle size={14} /> : <div className="lp-lesson-check-empty" />}
          </div>
          <div className="lp-lesson-info">
            <span className="lp-lesson-name">Stage Interview Practice</span>
            <span className="lp-lesson-meta">Video practice · Section checkpoint</span>
          </div>
        </button>
      </div>
    </div>
  );
}

// ── Transcript Panel ─────────────────────────────────────────────────────────
function TranscriptPanel({ contents }) {
  const videoContent = getVideoContent(contents);
  const transcript = videoContent?.content_data?.transcript || [];
  const summary = contents?.find((c) => c.content_type === 'summary_note')?.content_data?.notes || '';

  if (transcript.length === 0) {
    return (
      <div className="lp-transcript-empty">
        <p>{summary || 'No transcript available for this item.'}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="lp-lang-select">
        <span>Language:</span>
        <select>
          <option>English</option>
          <option>Vietnamese</option>
          <option>Chinese</option>
          <option>Spanish</option>
        </select>
      </div>
      {transcript.map((line, idx) => (
        <div key={idx} className="lp-transcript-line">
          <span className="lp-ts-time">{line.time || '0:00'}</span>
          <span className="lp-ts-text">{line.text}</span>
        </div>
      ))}
    </div>
  );
}

// ── Notes Panel ──────────────────────────────────────────────────────────────
function NotesPanel({ notes = [] }) {
  return (
    <div className="lp-notes-panel">
      {notes.map((note) => (
        <div className="lp-note-clip" key={note.id}>
          <div className="lp-note-thumb">
            {note.image ? (
              <img src={note.image} alt={`Saved at ${note.timeLabel}`} />
            ) : (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="white" opacity=".6">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </div>
          <div>
            <div className="lp-note-play">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              Saved at {note.timeLabel}
            </div>
            <div className="lp-note-caption">{note.title || 'Video note'}</div>
          </div>
        </div>
      ))}
      {notes.length === 0 ? (
        <p className="lp-notes-hint">
          No notes yet. Click "Save note" while watching to add a note at any timestamp.
        </p>
      ) : null}
    </div>
  );
}

function LessonTextPractice({ contents, status, onSubmit }) {
  const [answer, setAnswer] = useState(status?.answer || '');
  const [selected, setSelected] = useState(status?.selectedQuestion || 0);
  const practice = contents?.find((c) => c.content_type === 'practice_exercise');
  const questions = practice?.content_data?.questions?.length
    ? practice.content_data.questions
    : [getLessonQuestion(contents)];
  const complete = Boolean(status?.completed);

  return (
    <div className="lp-practice-card">
      <div className="lp-practice-head">
        <span>Text skill check</span>
        {complete ? <strong>Completed</strong> : null}
      </div>
      <div className="lp-question-picker">
        {questions.map((question, index) => (
          <button
            key={question}
            className={selected === index ? 'active' : ''}
            onClick={() => setSelected(index)}
          >
            Question {index + 1}
          </button>
        ))}
      </div>
      <p className="lp-practice-question">{questions[selected]}</p>
      <textarea
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        placeholder="Write a concise interview answer here..."
      />
      <button
        className="lp-practice-submit"
        disabled={answer.trim().length < 20}
        onClick={() => onSubmit({ answer, selectedQuestion: selected })}
      >
        Submit text practice
      </button>
    </div>
  );
}

function LessonQuiz({ contents, status, onSubmit }) {
  const quiz = getQuizQuestion(contents);
  const [selected, setSelected] = useState(status?.selected ?? null);
  if (!quiz) return null;
  const complete = Boolean(status?.completed);
  return (
    <div className="lp-practice-card">
      <div className="lp-practice-head">
        <span>Quick answer check</span>
        {complete ? <strong>Completed</strong> : null}
      </div>
      <p className="lp-practice-question">{quiz.text}</p>
      <div className="lp-answer-list">
        {(quiz.options || []).map((option, index) => (
          <button
            key={option}
            className={selected === index ? 'active' : ''}
            onClick={() => setSelected(index)}
          >
            {option}
          </button>
        ))}
      </div>
      <button
        className="lp-practice-submit"
        disabled={selected === null}
        onClick={() => onSubmit({ selected, correct: selected === quiz.correct })}
      >
        Submit answer
      </button>
    </div>
  );
}

// ── Downloads Panel ───────────────────────────────────────────────────────────
function DownloadsPanel({ contents = [] }) {
  const videoContent = getVideoContent(contents);
  const videoUrl = getVideoUrl(videoContent);
  const sourceUrl = videoContent?.content_data?.source_url || '';
  return (
    <div className="lp-downloads-panel">
      {videoUrl ? <a className="lp-download-link" href={videoUrl} target="_blank" rel="noreferrer" download>Download lesson video</a> : null}
      {sourceUrl ? <a className="lp-download-link" href={sourceUrl} target="_blank" rel="noreferrer">Open original source</a> : null}
      {!videoUrl && !sourceUrl ? <p className="lp-notes-hint">No downloadable files for this item.</p> : null}
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function LearningPathLessonPage() {
  const { pathId, lessonId } = useParams();
  const navigate = useNavigate();
  const [pathDetail, setPathDetail] = useState(null);
  const [lessonDetail, setLessonDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('transcript');
  const playerApiRef = useRef(null);
  const [notes, setNotes] = useState(() => loadJson(storageKey(pathId, lessonId, 'notes'), []));
  const [textPractice, setTextPractice] = useState(() => loadJson(storageKey(pathId, lessonId, 'textPractice'), {}));
  const [quizStatus, setQuizStatus] = useState(() => loadJson(storageKey(pathId, lessonId, 'quiz'), {}));
  const [sectionChecks, setSectionChecks] = useState(() => loadJson(storageKey(pathId, 'sectionChecks'), {}));
  const [videoDone, setVideoDone] = useState(false);
  const [openSections, setOpenSections] = useState({});
  const [practiceMode, setPracticeMode] = useState(false);
  const [practiceConfig, setPracticeConfig] = useState(null); // { language, difficulty }
  const hasLoadedLessonRef = useRef(false);

  useEffect(() => {
    // #region agent log H1
    console.log('[DEBUG loadLesson effect]', { pathId, lessonId });
    // #endregion
    let active = true;

    async function loadLesson() {
      setLoading(!hasLoadedLessonRef.current);
      setError('');
      try {
        const [detail, lesson] = await Promise.all([
          getLearningPathDetail(pathId),
          getLesson(pathId, lessonId),
        ]);

        if (!active) return;
        setPathDetail(detail);
        setLessonDetail(lesson);
        hasLoadedLessonRef.current = true;
        savePathProgress(pathId, {
          current_lesson_id: lessonId,
          completion_percent: detail?.progress?.completion_percent || 0,
          status: 'in_progress',
        }).catch(() => {});
      } catch (err) {
        if (active) setError(err?.message || 'Failed to load lesson.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadLesson();
    return () => { active = false; };
  }, [pathId, lessonId]);

  useEffect(() => {
    if (!pathId || !lessonId || !pathDetail?.lessons?.length) return;
    const index = pathDetail.lessons.findIndex((item) => item?.lesson?.lesson_id === lessonId);
    const nearLessons = [
      pathDetail.lessons[index - 1]?.lesson?.lesson_id,
      pathDetail.lessons[index + 1]?.lesson?.lesson_id,
    ].filter(Boolean);
    nearLessons.forEach((id) => {
      prefetchLesson(pathId, id);
    });
  }, [pathId, lessonId, pathDetail?.lessons]);

  // Handle returning from practice page
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('lp_prac_return');
      if (!raw) return;
      const data = JSON.parse(raw);
      sessionStorage.removeItem('lp_prac_return');
      if (!data || data.pathId !== pathId || data.lessonId !== lessonId) return;
      // Use the sectionId that was stored when leaving the lesson page
      const sectionId = data.sectionId || 'default';
      setSectionChecks(prev => {
        if (prev[sectionId]) return prev;
        const next = { ...prev, [sectionId]: new Date().toISOString() };
        saveJson(storageKey(pathId, 'sectionChecks'), next);
        return next;
      });
    } catch {}
  }, [pathId, lessonId]);

  useEffect(() => {
    setNotes(loadJson(storageKey(pathId, lessonId, 'notes'), []));
    setTextPractice(loadJson(storageKey(pathId, lessonId, 'textPractice'), {}));
    setQuizStatus(loadJson(storageKey(pathId, lessonId, 'quiz'), {}));
    setVideoDone(false);
    getVideoNotes(pathId, lessonId)
      .then((data) => {
        if (Array.isArray(data?.notes)) setNotes(data.notes);
      })
      .catch(() => {});
  }, [pathId, lessonId]);

  const lessons = pathDetail?.lessons || [];
  const sections = pathDetail?.sections || [];
  const currentIndex = useMemo(
    () => lessons.findIndex((item) => item?.lesson?.lesson_id === lessonId),
    [lessons, lessonId]
  );
  const currentLessonFromList = currentIndex >= 0 ? lessons[currentIndex]?.lesson : null;
  const currentLesson = lessonDetail?.lesson || currentLessonFromList || lessonDetail || {};
  const previousLesson = currentIndex > 0 ? lessons[currentIndex - 1]?.lesson : null;
  const nextLesson = currentIndex >= 0 && currentIndex < lessons.length - 1 ? lessons[currentIndex + 1]?.lesson : null;
  const path = pathDetail?.path || {};
  const color = path.color || BRAND_BLUE;
  const completedCount = pathDetail?.completed_lessons || 0;
  const totalLessons = pathDetail?.total_lessons || lessons.length;
  const progressPercent = Math.round(
    pathDetail?.progress?.completion_percent ?? (totalLessons ? (completedCount / totalLessons) * 100 : 0)
  );
  const saveCurrentNote = async () => {
    const api = playerApiRef.current;
    const seconds = Math.round(api?.getCurrentTime?.() || 0);
    const image = api?.captureFrame?.() || '';
    const fallbackNote = {
      id: `${Date.now()}`,
      timeSeconds: seconds,
      timeLabel: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
      image,
      title: currentLesson.title,
    };
    let note = fallbackNote;
    try {
      const saved = await saveVideoNote({
        path_id: pathId,
        lesson_id: lessonId,
        title: currentLesson.title,
        timestamp_seconds: seconds,
        image_data_url: image,
      });
      note = saved?.note || fallbackNote;
    } catch {
      note = fallbackNote;
    }
    const nextNotes = [note, ...notes].slice(0, 20);
    setNotes(nextNotes);
    saveJson(storageKey(pathId, lessonId, 'notes'), nextNotes);
    setActiveTab('notes');
  };

  const submitTextPractice = (payload) => {
    const nextStatus = { ...payload, completed: true, completedAt: new Date().toISOString() };
    setTextPractice(nextStatus);
    saveJson(storageKey(pathId, lessonId, 'textPractice'), nextStatus);
    saveLessonProgress(pathId, lessonId, {
      reflection_completed: true,
      reflection_text: payload.answer,
      practice_score: 100,
      status: 'in_progress',
    }).catch(() => {});
  };

  const submitQuiz = (payload) => {
    const nextStatus = { ...payload, completed: true, completedAt: new Date().toISOString() };
    setQuizStatus(nextStatus);
    saveJson(storageKey(pathId, lessonId, 'quiz'), nextStatus);
    saveLessonProgress(pathId, lessonId, {
      quick_quiz_completed: true,
      quick_quiz_score: payload.correct ? 100 : 50,
      status: 'in_progress',
    }).catch(() => {});
  };

  // Group lessons by section
  const groupedSections = useMemo(() => {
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
  }, [sections, lessons]);

  const currentSectionId = currentLesson?.section_id || 'default';
  const currentSectionGroup = groupedSections.find((group) => group.section.section_id === currentSectionId);
  const currentGroupLessons = currentSectionGroup?.lessons || [];
  const isLastLessonInSection = currentGroupLessons.length > 0 &&
    currentGroupLessons[currentGroupLessons.length - 1]?.lesson?.lesson_id === lessonId;
  const sectionLessonsComplete = currentGroupLessons.every((item) => (
    item.is_completed || item.lesson?.lesson_id === lessonId
  ));
  const sectionCheckpointDone = Boolean(sectionChecks[currentSectionId]);
  const lessonReadyToComplete = Boolean(videoDone || currentIndex < completedCount || lessons[currentIndex]?.is_completed) &&
    (!isLastLessonInSection || sectionCheckpointDone);

  const gatedGroupedSections = useMemo(() => {
    let previousSectionsComplete = true;
    return groupedSections.map((group) => {
      const sectionId = group.section.section_id;
      const isCurrentSection = sectionId === currentSectionId;
      const sectionComplete = Boolean(sectionChecks[sectionId]) || group.lessons.every((item) => item.is_completed);
      const lockedSection = !isCurrentSection && !previousSectionsComplete;
      const gatedLessons = group.lessons.map((item) => {
        const unlocked = !lockedSection && (isCurrentSection || sectionComplete || item.is_completed);
        return { ...item, is_unlocked: unlocked };
      });
      previousSectionsComplete = previousSectionsComplete && sectionComplete;
      return { ...group, lessons: gatedLessons, lockedSection };
    });
  }, [groupedSections, currentSectionId, sectionChecks]);

  useEffect(() => {
    if (!currentSectionId) return;
    setOpenSections((current) => (
      current[currentSectionId] === undefined ? { ...current, [currentSectionId]: true } : current
    ));
  }, [currentSectionId]);

  const handleComplete = async () => {
    if (!lessonReadyToComplete) return;
    setSaving(true);
    try {
      await saveLessonProgress(pathId, lessonId, {
        video_watched: true,
        video_completed: true,
        status: 'completed',
      });

      if (nextLesson?.lesson_id) {
        navigate(`/learning-paths/${pathId}/lesson/${nextLesson.lesson_id}`);
      } else {
        navigate(`/course/${pathId}`);
      }
    } catch (err) {
      setError(err?.message || 'Could not save lesson progress.');
    } finally {
      setSaving(false);
    }
  };

  const markSectionCheckpointComplete = async () => {
    const sectionId = sessionStorage.getItem('lp_prac_section') || currentSectionId || 'default';
    try {
      await saveLessonProgress(pathId, lessonId, {
        practice_score: 100,
        practice_session_id: `section-${sectionId}`,
        status: 'in_progress',
      });
    } catch {
      // Keep checkpoint UX responsive even if the optional backend marker fails.
    }
    setSectionChecks((prev) => {
      if (prev[sectionId]) return prev;
      const next = { ...prev, [sectionId]: new Date().toISOString() };
      saveJson(storageKey(pathId, 'sectionChecks'), next);
      return next;
    });
    setPracticeConfig(null);
    setPracticeMode(false);
  };

  if (loading) {
    return (
      <div className="lp-lesson-loading">
        <div className="lp-lesson-shell-skeleton">
          <div className="lp-skel-top" />
          <div className="lp-skel-grid">
            <div className="lp-skel-side">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="lp-skel-main">
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !lessonDetail) {
    return (
      <div className="lp-lesson-error">
        <button className="lp-error-back-btn" onClick={() => navigate(`/course/${pathId}`)}>
          <ArrowLeft size={18} /> Back to course
        </button>
        <div>{error || 'Lesson not found.'}</div>
      </div>
    );
  }

  return (
    <div className="lp-lesson-root">
      {/* ── TOPBAR ── */}
      <header className="lp-lesson-topbar">
        <button className="lp-lesson-back-btn" onClick={() => navigate('/learning-paths')} title="Back to My Courses">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>
        <div className="lp-lesson-logo">
          <span className="lp-lesson-logo-text">{path.name || 'Learning Path'}</span>
        </div>

        <div className="lp-lesson-topbar-center">
          <span className="lp-lesson-progress-label">
            {completedCount}/{totalLessons} learning items
          </span>
          <div className="lp-lesson-progress-bar-wrap">
            <div className="lp-lesson-progress-bar-fill" style={{ width: `${progressPercent}%`, background: color }} />
          </div>
          <span className="lp-lesson-progress-percent">{progressPercent}%</span>
          <div className="lp-lesson-stars">
            {[1, 2, 3].map((i) => (
              <span key={i} className={`lp-lesson-star ${i > Math.floor(progressPercent / 34) ? 'empty' : ''}`}>
                ★
              </span>
            ))}
          </div>
          <button className="lp-lesson-chevron-down" title="More options">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 10.94L2.53 5.47l1.06-1.06L8 8.82l4.41-4.41 1.06 1.06z" />
            </svg>
          </button>
        </div>

        <div className="lp-lesson-topbar-actions">
          <button className="lp-lesson-btn-unlock">Unlock full access</button>
          <button className="lp-lesson-icon-btn" title="Help">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" />
            </svg>
          </button>
          <button className="lp-lesson-icon-btn" title="Language">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
          </button>
        </div>
      </header>

      {/* ── BODY ── */}
      <div className="lp-lesson-body">
        {/* ── SIDEBAR ── */}
        <aside className="lp-lesson-sidebar">
          <div className="lp-lesson-sidebar-head">
            <span className="lp-lesson-sidebar-title">{path.name}</span>
            <button className="lp-lesson-sidebar-close" onClick={() => navigate(`/course/${pathId}`)} title="Close">
              ✕
            </button>
          </div>

          <nav className="lp-lesson-sidebar-nav">
            {gatedGroupedSections.map((group, idx) => (
              <WeekGroup
                key={group.section.section_id}
                section={group.section}
                group={group}
                pathId={pathId}
                path={path}
                currentLessonId={practiceMode || practiceConfig ? null : lessonId}
                currentSectionId={currentSectionId}
                isOpen={Boolean(openSections[group.section.section_id])}
                isLocked={group.lockedSection}
                checkpointActive={Boolean(practiceMode || practiceConfig) && group.section.section_id === currentSectionId}
                checkpointCompleted={Boolean(sectionChecks[group.section.section_id])}
                checkpointEnabled={!group.lockedSection && (
                  Boolean(sectionChecks[group.section.section_id]) ||
                  group.section.section_id === currentSectionId
                )}
                stageIndex={idx}
                onToggle={() => setOpenSections((current) => ({
                  ...current,
                  [group.section.section_id]: !current[group.section.section_id],
                }))}
                onCheckpointClick={(stageIdx, sectionId) => {
                  // Store which section this is for
                  sessionStorage.setItem('lp_prac_section', sectionId || 'default');
                  setPracticeMode(true);
                  setPracticeConfig(null);
                }}
                onLessonClick={() => {
                  setPracticeMode(false);
                  setPracticeConfig(null);
                }}
              />
            ))}
          </nav>
        </aside>

        {/* ── MAIN CONTENT ── */}
        <main className="lp-lesson-main">
          {practiceConfig ? (
            <PracticeFrame
              pathId={pathId}
              lessonId={lessonId}
              language={practiceConfig.language}
              difficulty={practiceConfig.difficulty}
              path={path}
              onClose={() => {
                setPracticeConfig(null);
              }}
              onComplete={markSectionCheckpointComplete}
            />
          ) : practiceMode ? (
            <PracticeSetup
              path={path}
              lesson={currentLesson}
              onStart={({ language, difficulty }) => {
                setPracticeConfig({ language, difficulty });
              }}
              onClose={() => setPracticeMode(false)}
            />
          ) : (
            <VideoPlayer
              lesson={currentLesson}
              contents={lessonDetail?.contents}
              pathId={pathId}
              lessonId={lessonId}
              color={color}
              onPlayerApi={(api) => { playerApiRef.current = api; }}
              onVideoCompleted={() => setVideoDone(true)}
            />
          )}

          {/* Content below video */}
          {!practiceMode && !practiceConfig && (
          <div className="lp-lesson-content-area">
            <div className="lp-lesson-content-header">
              <h1 className="lp-lesson-content-title">
                {practiceMode ? 'Interview Practice · Stage 1' : currentLesson.title}
              </h1>
              {!practiceConfig && (
              <button className="lp-lesson-save-note-btn" onClick={saveCurrentNote}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                Save note
              </button>
              )}
            </div>

            {/* Tabs */}
            <div className="lp-lesson-tabs">
              <button
                className={`lp-lesson-tab-btn ${activeTab === 'transcript' ? 'active' : ''}`}
                onClick={() => setActiveTab('transcript')}
              >
                Transcript
              </button>
              <button
                className={`lp-lesson-tab-btn ${activeTab === 'notes' ? 'active' : ''}`}
                onClick={() => setActiveTab('notes')}
              >
                Notes
              </button>
              <button
                className={`lp-lesson-tab-btn ${activeTab === 'downloads' ? 'active' : ''}`}
                onClick={() => setActiveTab('downloads')}
              >
                Downloads
              </button>
              <button
                className={`lp-lesson-tab-btn ${activeTab === 'exercises' ? 'active' : ''}`}
                onClick={() => setActiveTab('exercises')}
              >
                Exercises
              </button>
            </div>

            {/* Tab Panels */}
            <div className="lp-lesson-tab-content">
              {activeTab === 'transcript' && (
                <TranscriptPanel contents={lessonDetail?.contents} />
              )}
              {activeTab === 'notes' && (
                <NotesPanel notes={notes} />
              )}
              {activeTab === 'downloads' && (
                <DownloadsPanel contents={lessonDetail?.contents || []} />
              )}
              {activeTab === 'exercises' && (
                <>
                  <LessonTextPractice
                    contents={lessonDetail?.contents || []}
                    status={textPractice}
                    onSubmit={submitTextPractice}
                  />
                  <LessonQuiz
                    contents={lessonDetail?.contents || []}
                    status={quizStatus}
                    onSubmit={submitQuiz}
                  />
                </>
              )}
            </div>
          </div>
          )}

          {/* Bottom Nav */}
          <div className="lp-lesson-bottom-nav">
            {previousLesson ? (
              <button
                className="lp-lesson-nav-prev"
                onClick={() => navigate(`/learning-paths/${pathId}/lesson/${previousLesson.lesson_id}`)}
              >
                <ChevronLeft size={16} />
                Previous
              </button>
            ) : <div />}
            <button
              className="lp-lesson-btn-next"
              style={{ background: color }}
              onClick={handleComplete}
              disabled={saving || !lessonReadyToComplete}
              title={!lessonReadyToComplete ? 'Complete the video, text practice, quiz, and section checkpoint first.' : ''}
            >
              {saving
                ? 'Saving...'
                : nextLesson
                  ? lessonReadyToComplete ? 'Go to next item' : 'Complete checks first'
                  : 'Complete course'}
              <ChevronRight size={16} />
            </button>
          </div>
        </main>
      </div>

      {/* ── STYLES ── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@300;400;500;600;700&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .lp-lesson-root {
          font-family: 'Source Sans 3', sans-serif;
          background: #f8f8f8;
          color: #1f1f1f;
          height: 100vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        /* ── TOPBAR ── */
        .lp-lesson-topbar {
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

        .lp-lesson-back-btn {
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
        .lp-lesson-back-btn:hover { background: #f0f0f0; }

        .lp-lesson-logo {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .lp-lesson-logo-text {
          font-size: 15px;
          font-weight: 700;
          color: #111;
          max-width: 200px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .lp-lesson-topbar-center {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
        }

        .lp-lesson-progress-label {
          font-size: 13px;
          color: #6b6b6b;
          white-space: nowrap;
        }

        .lp-lesson-progress-percent {
          min-width: 34px;
          font-size: 13px;
          font-weight: 700;
          color: #1f1f1f;
          text-align: right;
          white-space: nowrap;
        }

        .lp-lesson-progress-bar-wrap {
          width: 160px;
          height: 6px;
          background: #e0e0e0;
          border-radius: 3px;
          overflow: hidden;
        }

        .lp-lesson-progress-bar-fill {
          height: 100%;
          border-radius: 3px;
          transition: width 0.4s ease;
        }

        .lp-lesson-stars { display: flex; align-items: center; gap: 3px; }

        .lp-lesson-star {
          font-size: 18px;
          color: #ffc107;
          cursor: pointer;
          transition: transform 0.15s;
        }
        .lp-lesson-star.empty { color: #ddd; }
        .lp-lesson-star:hover { transform: scale(1.2); }

        .lp-lesson-chevron-down {
          background: none;
          border: none;
          cursor: pointer;
          color: #6b6b6b;
          display: flex;
          align-items: center;
          padding: 4px;
          border-radius: 4px;
        }
        .lp-lesson-chevron-down:hover { background: #f0f0f0; }

        .lp-lesson-topbar-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-left: auto;
        }

        .lp-lesson-btn-unlock {
          background: #0056d2;
          color: #fff;
          border: none;
          padding: 8px 16px;
          border-radius: 4px;
          font-size: 13px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          transition: background 0.2s;
        }
        .lp-lesson-btn-unlock:hover { background: #0046b0; }

        .lp-lesson-icon-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: #6b6b6b;
          display: flex;
          align-items: center;
          padding: 6px;
          border-radius: 50%;
          font-size: 18px;
          transition: background 0.15s;
        }
        .lp-lesson-icon-btn:hover { background: #f0f0f0; }

        /* ── BODY ── */
        .lp-lesson-body {
          display: flex;
          flex: 1;
          overflow: hidden;
        }

        /* ── SIDEBAR ── */
        .lp-lesson-sidebar {
          width: 380px;
          background: #ffffff;
          border-right: 1px solid #e8e8e8;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          flex-shrink: 0;
        }

        .lp-lesson-sidebar-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          border-bottom: 1px solid #e8e8e8;
          flex-shrink: 0;
          background: #fff;
        }

        .lp-lesson-sidebar-title {
          font-size: 15px;
          font-weight: 600;
          color: #111;
          letter-spacing: -0.02em;
        }

        .lp-lesson-sidebar-close {
          background: none;
          border: none;
          cursor: pointer;
          color: #999;
          font-size: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 6px;
          transition: all 0.15s;
        }
        .lp-lesson-sidebar-close:hover { background: #f5f5f5; color: #333; }

        .lp-lesson-sidebar-nav {
          flex: 1;
          overflow-y: auto;
          padding: 12px 0;
        }
        .lp-lesson-sidebar-nav::-webkit-scrollbar { width: 4px; }
        .lp-lesson-sidebar-nav::-webkit-scrollbar-thumb { background: #ddd; border-radius: 2px; }

        /* Week Item */
        .lp-lesson-week-item {
          margin-bottom: 6px;
        }
        .lp-lesson-week-item.locked { opacity: 0.45; }

        .lp-lesson-week-header {
          width: 100%;
          border: none;
          background: none;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 24px;
          cursor: pointer;
          user-select: none;
          transition: background 0.15s;
          font-family: inherit;
          text-align: left;
        }
        .lp-lesson-week-header:hover { background: #f8f8f8; }
        .lp-lesson-week-header:disabled {
          cursor: not-allowed;
        }

        .lp-lesson-week-meta {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .lp-week-label {
          font-size: 12px;
          font-weight: 700;
          color: #111;
          letter-spacing: 0.03em;
          text-transform: uppercase;
        }
        .lp-week-locked {
          width: fit-content;
          padding: 2px 8px;
          border-radius: 3px;
          background: #f0f0f0;
          color: #999;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .lp-lesson-week-right {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .lp-week-complete-check {
          color: #22c55e;
          display: flex;
          align-items: center;
        }

        .lp-lesson-chevron {
          transition: transform 0.2s ease;
          color: #aaa;
          display: flex;
          align-items: center;
        }
        .lp-lesson-chevron.open { transform: rotate(180deg); }

        /* Lesson List */
        .lp-lesson-list {
          overflow: hidden;
          max-height: 0;
          transition: max-height 0.3s ease;
        }
        .lp-lesson-list.open { max-height: 2000px; }

        .lp-lesson-item {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 12px 24px 12px 32px;
          cursor: pointer;
          transition: background 0.12s;
          position: relative;
          width: 100%;
          text-align: left;
          background: none;
          border: none;
          font-family: inherit;
        }
        .lp-lesson-item:hover { background: #f9f9f9; }
        .lp-lesson-item.active {
          background: #f0f4ff;
          border-left: 3px solid #2563eb;
          padding-left: 29px;
        }
        .lp-lesson-item:disabled { cursor: not-allowed; }
        .lp-lesson-item:disabled:hover { background: transparent; }
        .lp-section-practice-item {
          border-top: 1px solid #f0f0f0;
          background: #fafafa;
          margin-top: 4px;
        }
        .lp-section-practice-item .lp-lesson-name {
          font-weight: 600;
          color: #1f1f1f;
        }
        .lp-section-practice-item.active .lp-lesson-name {
          color: #2563eb;
        }

        .lp-lesson-check {
          width: 20px;
          height: 20px;
          border: 2px solid #ccc;
          border-radius: 50%;
          flex-shrink: 0;
          margin-top: 1px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
          color: #fff;
        }
        .lp-lesson-item.active .lp-lesson-check {
          border-color: #2563eb;
          background: #2563eb;
        }
        .lp-lesson-check-empty {
          width: 8px;
          height: 8px;
          background: transparent;
          border-radius: 50%;
        }
        .lp-lesson-check-dot {
          width: 8px;
          height: 8px;
          background: #fff;
          border-radius: 50%;
        }
        .lp-lesson-item.completed .lp-lesson-check {
          border-color: #22c55e;
          background: #22c55e;
          border-radius: 50%;
        }
        .lp-lesson-item.active.completed .lp-lesson-check {
          border-color: #22c55e;
          background: #22c55e;
        }
        .lp-lesson-item.locked .lp-lesson-name {
          color: #bbb;
        }
        .lp-lesson-item.locked .lp-lesson-meta {
          color: #ccc;
        }

        .lp-lesson-info { flex: 1; min-width: 0; }
        .lp-lesson-name {
          font-size: 13px;
          font-weight: 500;
          color: #1f1f1f;
          line-height: 1.3;
          display: block;
        }
        .lp-lesson-item.active .lp-lesson-name {
          color: ${BRAND_BLUE};
          font-weight: 600;
        }

        .lp-lesson-meta {
          font-size: 11px;
          color: #6b6b6b;
          margin-top: 2px;
          display: block;
        }

        /* ── MAIN CONTENT ── */
        .lp-lesson-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow-y: auto;
          background: #f8f8f8;
        }

        /* Video */
        .lp-video-wrap {
          background: #000;
          position: relative;
          width: 100%;
          aspect-ratio: 16 / 9;
          max-height: calc(100vh - 52px - 200px);
          flex-shrink: 0;
        }

        .lp-video-player-container {
          width: 100%;
          height: 100%;
          position: relative;
        }

        .lp-video-element {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: contain;
          background: #000;
        }

        .lp-video-iframe {
          width: 100%;
          height: 100%;
          display: block;
          border: 0;
          background: #000;
        }

        .lp-video-error {
          position: absolute;
          inset: 0;
          z-index: 18;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background: rgba(0, 0, 0, 0.82);
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          text-align: center;
        }

        .lp-video-error a {
          color: #93c5fd;
          text-decoration: underline;
        }

        .lp-video-open-youtube {
          position: absolute;
          right: 16px;
          bottom: 16px;
          z-index: 20;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 36px;
          padding: 0 14px;
          border-radius: 4px;
          background: rgba(0, 0, 0, 0.72);
          color: #fff;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
          border: 1px solid rgba(255, 255, 255, 0.22);
        }

        .lp-video-open-youtube:hover {
          background: rgba(0, 0, 0, 0.88);
        }

        .lp-video-wrap.youtube .lp-video-controls {
          display: none;
        }

        .lp-video-placeholder {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
          position: relative;
          overflow: hidden;
        }

        .lp-video-scene {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .lp-scene-bakery {
          position: absolute;
          left: 0;
          top: 0;
          width: 38%;
          height: 100%;
          background: linear-gradient(135deg, #d4a574 0%, #c8956a 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .lp-scene-shelf {
          width: 140px;
          height: 110px;
          background: linear-gradient(180deg, #f0c080 0%, #e0a060 100%);
          border-radius: 6px;
          border: 3px solid #b07040;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          padding: 8px;
          gap: 4px;
          position: relative;
          overflow: hidden;
        }

        .lp-scene-shelf::before {
          content: '';
          position: absolute;
          top: 12px;
          left: 0;
          right: 0;
          height: 2px;
          background: #b07040;
          opacity: 0.5;
        }
        .lp-scene-shelf::after {
          content: '';
          position: absolute;
          top: 36px;
          left: 0;
          right: 0;
          height: 2px;
          background: #b07040;
          opacity: 0.5;
        }

        .lp-scene-robot {
          width: 28px;
          height: 40px;
          background: #6a7a9a;
          border-radius: 4px 4px 0 0;
          position: absolute;
          bottom: 8px;
          right: 12px;
        }

        .lp-scene-presenter {
          position: absolute;
          left: 35%;
          width: 27%;
          height: 100%;
          background: linear-gradient(180deg, #c8b89a 0%, #b09070 100%);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .lp-scene-person {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .lp-scene-head {
          width: 50px;
          height: 50px;
          background: radial-gradient(ellipse at 40% 35%, #f5c898, #e0a060);
          border-radius: 50%;
        }

        .lp-scene-body {
          width: 80px;
          height: 100px;
          background: linear-gradient(180deg, #b0bec5, #90a4ae);
          border-radius: 10px 10px 0 0;
          margin-top: -8px;
        }

        .lp-scene-monitor {
          position: absolute;
          right: 0;
          top: 0;
          width: 40%;
          height: 100%;
          background: #1a1a1a;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px 14px 14px;
        }

        .lp-monitor-screen {
          width: 100%;
          height: 80%;
          background: #fff;
          border-radius: 2px;
          display: flex;
          overflow: hidden;
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.4);
        }

        .lp-monitor-red {
          width: 36%;
          background: #e84040;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .lp-monitor-logo {
          width: 40px;
          height: 40px;
          border: 4px solid rgba(255, 255, 255, 0.9);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .lp-monitor-logo::after {
          content: '';
          width: 16px;
          height: 16px;
          border: 3px solid rgba(255, 255, 255, 0.7);
          border-radius: 50%;
        }

        .lp-monitor-text {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 10px 12px;
          gap: 5px;
        }

        .lp-monitor-title {
          font-size: 13px;
          font-weight: 700;
          color: #222;
          font-family: Georgia, serif;
        }

        .lp-monitor-bar {
          width: 38px;
          height: 2px;
          background: #e84040;
          border-radius: 1px;
        }

        .lp-monitor-sub {
          font-size: 10px;
          color: #999;
        }

        .lp-monitor-stand {
          position: absolute;
          bottom: 14px;
          left: 50%;
          transform: translateX(-50%);
          width: 20px;
          height: 6px;
          background: #333;
          border-radius: 1px;
        }

        /* Video Controls */
        .lp-video-controls {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          background: linear-gradient(0deg, rgba(0, 0, 0, 0.85) 0%, transparent 100%);
          padding: 12px 16px 10px;
          display: flex;
          align-items: center;
          gap: 12px;
          z-index: 10;
        }

        .lp-progress-timeline {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: rgba(255, 255, 255, 0.25);
          cursor: pointer;
        }

        .lp-progress-slider {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          width: 100%;
          height: 3px;
          opacity: 0;
          cursor: pointer;
          z-index: 11;
          margin: 0;
        }

        .lp-progress-timeline-fill {
          height: 100%;
          background: #e84040;
          border-radius: 1px;
          pointer-events: none;
          transition: width 0.3s;
        }

        .lp-ctrl-btn {
          background: none;
          border: none;
          color: #fff;
          cursor: pointer;
          padding: 4px;
          display: flex;
          align-items: center;
          font-size: 22px;
          opacity: 0.9;
          transition: opacity 0.15s;
        }
        .lp-ctrl-btn:hover { opacity: 1; }

        .lp-ctrl-play { font-size: 26px; }

        .lp-time-display {
          color: #fff;
          font-size: 13px;
          font-weight: 500;
          white-space: nowrap;
        }

        .lp-ctrl-right {
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .lp-speed-btn {
          background: none;
          border: 1px solid rgba(255, 255, 255, 0.5);
          color: #fff;
          padding: 3px 7px;
          border-radius: 3px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
        }
        .lp-speed-btn:hover { background: rgba(255, 255, 255, 0.15); }

        /* Content Area */
        .lp-lesson-content-area {
          background: #fff;
          flex: 1;
        }

        .lp-lesson-content-header {
          padding: 16px 24px 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .lp-lesson-content-title {
          font-size: 20px;
          font-weight: 700;
          color: #1f1f1f;
        }

        .lp-lesson-save-note-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          background: none;
          border: none;
          color: #0056d2;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          padding: 4px 8px;
          border-radius: 4px;
          transition: background 0.15s;
        }
        .lp-lesson-save-note-btn:hover { background: #e8f1fd; }

        /* Tabs */
        .lp-lesson-tabs {
          display: flex;
          gap: 0;
          padding: 0 24px;
          border-bottom: 1px solid #e0e0e0;
          margin-top: 8px;
        }

        .lp-lesson-tab-btn {
          background: none;
          border: none;
          border-bottom: 3px solid transparent;
          padding: 10px 4px;
          margin-right: 24px;
          font-size: 14px;
          font-weight: 500;
          color: #6b6b6b;
          cursor: pointer;
          font-family: inherit;
          transition: color 0.15s, border-color 0.15s;
        }
        .lp-lesson-tab-btn:hover { color: #1f1f1f; }
        .lp-lesson-tab-btn.active {
          color: #1f1f1f;
          border-bottom-color: #1f1f1f;
          font-weight: 600;
        }

        .lp-lesson-tab-content {
          padding: 16px 24px;
        }

        /* Transcript */
        .lp-lang-select {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          color: #4a4a4a;
          padding: 0 0 8px;
        }
        .lp-lang-select select {
          font-family: inherit;
          font-size: 13px;
          border: 1px solid #e0e0e0;
          border-radius: 4px;
          padding: 3px 8px;
          color: #1f1f1f;
          cursor: pointer;
        }

        .lp-transcript-line {
          display: flex;
          gap: 16px;
          padding: 6px 0;
          cursor: pointer;
          border-radius: 4px;
          transition: background 0.15s;
        }
        .lp-transcript-line:hover { background: #f5f5f5; }

        .lp-ts-time {
          font-size: 13px;
          color: #6b6b6b;
          white-space: nowrap;
          margin-top: 1px;
          min-width: 35px;
        }

        .lp-ts-text {
          font-size: 14px;
          color: #4a4a4a;
          line-height: 1.6;
        }

        .lp-transcript-empty, .lp-notes-panel, .lp-downloads-panel {
          padding: 4px 0;
        }

        .lp-notes-hint, .lp-transcript-empty p {
          color: #6b6b6b;
          font-size: 14px;
        }

        .lp-download-link {
          display: block;
          width: fit-content;
          margin-bottom: 12px;
          color: ${BRAND_BLUE};
          font-weight: 600;
          text-decoration: none;
        }
        .lp-download-link:hover { text-decoration: underline; }

        .lp-note-clip {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 12px;
          border: 1px solid #e0e0e0;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.15s;
          margin-bottom: 20px;
        }
        .lp-note-clip:hover { background: #f8f8f8; }

        .lp-note-thumb {
          width: 80px;
          height: 52px;
          object-fit: cover;
          border-radius: 4px;
          background: #222;
          flex-shrink: 0;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .lp-note-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .lp-note-play {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          color: #0056d2;
          font-weight: 500;
        }
        .lp-note-caption {
          color: #374151;
          font-size: 13px;
          margin-top: 5px;
        }

        .lp-practice-card {
          margin-top: 18px;
          border: 1px solid #e5e7eb;
          background: #fff;
          border-radius: 6px;
          padding: 18px;
        }

        .lp-practice-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
          color: #111827;
          font-size: 15px;
          font-weight: 700;
        }
        .lp-practice-head strong {
          color: #059669;
          font-size: 12px;
        }
        .lp-question-picker,
        .lp-answer-list {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 12px;
        }
        .lp-question-picker button,
        .lp-answer-list button {
          border: 1px solid #d1d5db;
          background: #fff;
          color: #374151;
          border-radius: 4px;
          padding: 7px 10px;
          cursor: pointer;
          font-weight: 600;
        }
        .lp-question-picker button.active,
        .lp-answer-list button.active {
          border-color: ${BRAND_BLUE};
          background: #e8f1fd;
          color: ${BRAND_BLUE};
        }
        .lp-practice-question {
          color: #111827;
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 10px;
        }
        .lp-practice-card textarea {
          width: 100%;
          min-height: 110px;
          resize: vertical;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          padding: 10px;
          font: inherit;
          margin-bottom: 12px;
        }
        .lp-practice-submit {
          border: none;
          border-radius: 4px;
          background: ${BRAND_BLUE};
          color: #fff;
          min-height: 38px;
          padding: 0 14px;
          font-weight: 700;
          cursor: pointer;
        }
        .lp-practice-submit:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }
        /* Bottom Nav */
        .lp-lesson-bottom-nav {
          background: #fff;
          border-top: 1px solid #e0e0e0;
          padding: 12px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-shrink: 0;
        }

        .lp-lesson-btn-next {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #0056d2;
          color: #fff;
          border: none;
          padding: 10px 20px;
          border-radius: 4px;
          font-size: 14px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          transition: background 0.2s;
        }
        .lp-lesson-btn-next:hover { filter: brightness(1.1); }
        .lp-lesson-btn-next:disabled { opacity: 0.6; cursor: not-allowed; }

        .lp-lesson-nav-prev {
          display: flex;
          align-items: center;
          gap: 6px;
          background: none;
          border: 1px solid #dbe3ef;
          border-radius: 8px;
          padding: 10px 16px;
          font-size: 14px;
          font-weight: 600;
          color: #4a4a4a;
          cursor: pointer;
          font-family: inherit;
          transition: background 0.2s;
        }
        .lp-lesson-nav-prev:hover { background: #f5f5f5; }

        /* Loading / Error */
        .lp-lesson-loading, .lp-lesson-error {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: #536175;
          font-family: 'Source Sans 3', sans-serif;
          font-size: 16px;
        }

        .lp-lesson-shell-skeleton {
          width: min(1120px, calc(100vw - 40px));
          border: 1px solid #dbe3ef;
          border-radius: 18px;
          background: #fff;
          box-shadow: 0 18px 44px rgba(15, 23, 42, 0.08);
          overflow: hidden;
        }
        .lp-skel-top {
          height: 58px;
          background: linear-gradient(90deg, #f1f5f9 0%, #e8eef6 50%, #f1f5f9 100%);
          background-size: 220% 100%;
          animation: lp-skeleton-shine 1.1s ease-in-out infinite;
        }
        .lp-skel-grid {
          display: grid;
          grid-template-columns: 300px minmax(0, 1fr);
          min-height: 520px;
        }
        .lp-skel-side {
          border-right: 1px solid #e2e8f0;
          padding: 22px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          background: #f8fafc;
        }
        .lp-skel-main {
          padding: 28px;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .lp-skel-side span,
        .lp-skel-main span {
          display: block;
          border-radius: 12px;
          background: linear-gradient(90deg, #eef2f7 0%, #f8fafc 50%, #eef2f7 100%);
          background-size: 220% 100%;
          animation: lp-skeleton-shine 1.1s ease-in-out infinite;
        }
        .lp-skel-side span { height: 48px; }
        .lp-skel-main span:nth-child(1) { height: 320px; }
        .lp-skel-main span:nth-child(2) { height: 42px; width: 72%; }
        .lp-skel-main span:nth-child(3) { height: 116px; }
        @keyframes lp-skeleton-shine {
          0% { background-position: 120% 0; }
          100% { background-position: -120% 0; }
        }

        .lp-lesson-spin {
          animation: lp-lesson-spin 1s linear infinite;
        }
        @keyframes lp-lesson-spin { to { transform: rotate(360deg); } }

        .lp-error-back-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          background: none;
          border: 1px solid #dbe3ef;
          border-radius: 10px;
          padding: 10px 16px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          color: #26364d;
          font-family: inherit;
          margin-bottom: 12px;
        }

        /* Scrollbar */
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #ccc; border-radius: 3px; }
      `}</style>
    </div>
  );
}
