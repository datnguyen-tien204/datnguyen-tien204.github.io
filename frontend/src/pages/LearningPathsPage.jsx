import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, CheckCircle, Code,
  Loader, MessageSquare, Plus, Sparkles,
  Star, Users, ChevronRight,
  PlayCircle, Compass, Flame,
  Clock, ChevronLeft, TrendingUp,
  ShoppingBag, Wand2, Award, BookMarked,
  Target, Calendar,
  Pin, PinOff, Share2, BookmarkPlus, Trash2, RotateCcw,
} from 'lucide-react';
import AppShell from '../components/PlainShell';
import CustomPathModal from '../components/learning_path/CustomPathModal';
import { useAuth } from '../contexts/authContext';
import { useRegisterTour } from '../contexts/tourContext.jsx';
import { useI18n } from '../contexts/i18nContext.jsx';

const LP_TOUR_STEPS = [
  {
    selector: '.lp-header',
    title: 'Lộ trình học tập',
    description: 'Đây là trung tâm học tập của bạn — tất cả lộ trình, tiến độ và gợi ý cá nhân hoá.',
    placement: 'bottom',
  },
  {
    selector: '.lp-stats-grid',
    title: 'Thống kê học tập',
    description: 'Theo dõi số lộ trình đang học, bài hoàn thành và streak học tập liên tục của bạn.',
    placement: 'bottom',
  },
  {
    selector: '#active-courses-section',
    title: 'Khoá học đang học',
    description: 'Các lộ trình bạn đã đăng ký và tiến độ thực tế — click để tiếp tục học ngay.',
    placement: 'bottom',
  },
  {
    selector: '.lp-section.lp-section-secondary',
    title: 'Khám phá lộ trình mới',
    description: 'Duyệt toàn bộ danh mục lộ trình, lọc theo chủ đề và tìm lộ trình phù hợp với mục tiêu của bạn.',
    placement: 'top',
  },
  {
    selector: '.lp-header-cta',
    title: 'Tạo lộ trình riêng',
    description: 'Không tìm thấy lộ trình phù hợp? Tạo lộ trình học tập tuỳ chỉnh chỉ với vài bước đơn giản.',
    placement: 'bottom',
  },
];
import {
  getLearningPaths,
  getLearningPathSummary,
  getLearningPathHome,
  getLearningPathRecommendations,
  getLearningPathCatalog,
  getLearningPathDetail,
  getLesson,
  getDailyAnalytics,
  getGamificationStreak,
  getGamificationStats,
  enrollLearningPath,
  getToken,
  createShare,
  deleteLearningPath,
  primeLearningPathCache,
} from '../services/api';

const CATEGORY_COLORS = {
  behavioral: '#1a4a6e',
  technical: '#ec4899',
  situational: '#f59e0b',
  communication: '#10b981',
  leadership: '#2d8a9e',
  culture_fit: '#06b6d4',
  custom: '#1a4a6e',
};

const CATEGORY_ICONS = {
  behavioral: Users,
  technical: Code,
  situational: Sparkles,
  communication: MessageSquare,
  leadership: Star,
  culture_fit: CheckCircle,
  custom: BookOpen,
};

const STATUS_CONFIG = {
  not_started: { label: 'Chưa bắt đầu', color: 'var(--text-tertiary)', bg: 'var(--bg-secondary)' },
  in_progress: { label: 'Đang học', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  completed: { label: 'Hoàn thành', color: 'var(--success)', bg: 'rgba(16,185,129,0.1)' },
};

function formatDailyGoalHours(minutes = 0) {
  if (minutes <= 0) return '0';
  const hours = minutes / 60;
  return hours >= 1 ? String(Math.floor(hours)) : hours.toFixed(1);
}

function LearningSidebar({ dailyProgress, todayHours, dailyAnalytics, streak, certificateCount, activeTab, onTabChange }) {
  const { t, language } = useI18n();
  const currentMonth = new Date().toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US', { month: 'long' });
  const today = new Date().getDate();
  const currentYear = new Date().getFullYear();

  const getDaysInMonth = (month, year) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (month, year) => new Date(year, month, 1).getDay();

  const month = new Date().getMonth();
  const year = currentYear;
  const daysInMonth = getDaysInMonth(month, year);
  const firstDay = getFirstDayOfMonth(month, year);

  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const progressPercent = Math.round(dailyProgress * 100);
  const circumference = 2 * Math.PI * 42;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  const monthEntries = (dailyAnalytics?.entries || []).filter((entry) => {
    const entryDate = new Date(`${entry.date}T00:00:00`);
    return entryDate.getMonth() === month && entryDate.getFullYear() === year;
  });
  const completedDays = monthEntries
    .filter((entry) => Number(entry.time_spent_minutes || 0) > 0 || Number(entry.sessions_completed || 0) > 0 || entry.streak_day)
    .map((entry) => new Date(`${entry.date}T00:00:00`).getDate());
  const monthMinutes = monthEntries.reduce((total, entry) => total + Number(entry.time_spent_minutes || 0), 0);
  const monthLessons = monthEntries.reduce((total, entry) => total + Number(entry.sessions_completed || 0), 0);

  return (
    <section className="lp-progress-focus lp-section lp-section-secondary">
      <div className="lp-section-header lp-section-header--stacked">
        <div>
          <h2 className="lp-section-heading">
            <Calendar size={20} />
            {t('Theo dõi tiến độ')}
          </h2>
          <p className="lp-section-subtitle">{t('Tập trung vào việc học trước, xem thời gian và phân tích theo từng ngữ cảnh.')}</p>
        </div>
        <div className="lp-tracking-tabs" role="tablist">
          <button className={`lp-tracking-tab ${activeTab === 'tracking' ? 'active' : ''}`} onClick={() => onTabChange('tracking')}>{t('Theo dõi')}</button>
          <button className={`lp-tracking-tab ${activeTab === 'calendar' ? 'active' : ''}`} onClick={() => onTabChange('calendar')}>{t('Lịch')}</button>
          <button className={`lp-tracking-tab ${activeTab === 'analysis' ? 'active' : ''}`} onClick={() => onTabChange('analysis')}>{t('Phân tích')}</button>
        </div>
      </div>

      <div className="lp-progress-focus-card">
        <div className="lp-progress-focus-summary">
          <div className="lp-daily-goal">
            <div className="lp-daily-goal-header">
              <div>
                <span className="lp-daily-goal-label">{t('Mục tiêu hôm nay')}</span>
                <p className="lp-daily-goal-sub">{t('Theo dõi thời gian học trong ngày')}</p>
              </div>
              <div className="lp-progress-ring-wrapper">
                <svg className="lp-progress-ring" viewBox="0 0 100 100">
                  <circle className="lp-progress-bg" cx="50" cy="50" r="42" fill="none" strokeWidth="8" />
                  <circle
                    className="lp-progress-fill"
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    transform="rotate(-90 50 50)"
                  />
                </svg>
                <div className="lp-progress-center">
                  <span className="lp-progress-percent">{progressPercent}%</span>
                  <span className="lp-progress-label">{t('hoàn thành')}</span>
                </div>
              </div>
            </div>
            <div className="lp-daily-stats">
              <div className="lp-daily-stat">
                <span className="lp-daily-stat-value">{todayHours}</span>
                <span className="lp-daily-stat-unit">/4h</span>
              </div>
            </div>
          </div>

          <div className="lp-sidebar-card lp-streak-card">
            <div className="lp-streak-number">{streak}</div>
            <div className="lp-streak-label">{t('Ngày liên tiếp')}</div>
            <div className="lp-streak-badge">{t('Tuyệt vời!')}</div>
          </div>
        </div>

        <div className="lp-progress-focus-panel">
          {activeTab === 'tracking' && (
            <div className="lp-quick-stats">
              <h4 className="lp-quick-stats-title">{t('Tóm tắt học tập tháng này')}</h4>
              <div className="lp-quick-stats-grid">
                <div className="lp-quick-stat">
                  <div className="lp-quick-stat-icon lp-icon-blue"><Calendar size={15} strokeWidth={2.2} /></div>
                  <span className="lp-quick-stat-value">{completedDays.length}</span>
                  <span className="lp-quick-stat-label">{t('Ngày học')}</span>
                </div>
                <div className="lp-quick-stat">
                  <div className="lp-quick-stat-icon lp-icon-green"><Clock size={15} strokeWidth={2.2} /></div>
                  <span className="lp-quick-stat-value">{Math.round(monthMinutes / 60)}</span>
                  <span className="lp-quick-stat-label">{t('Giờ học')}</span>
                </div>
                <div className="lp-quick-stat">
                  <div className="lp-quick-stat-icon lp-icon-purple"><BookOpen size={15} strokeWidth={2.2} /></div>
                  <span className="lp-quick-stat-value">{monthLessons}</span>
                  <span className="lp-quick-stat-label">{t('Bài học')}</span>
                </div>
                <div className="lp-quick-stat">
                  <div className="lp-quick-stat-icon lp-icon-orange"><Award size={15} strokeWidth={2.2} /></div>
                  <span className="lp-quick-stat-value">{certificateCount}</span>
                  <span className="lp-quick-stat-label">{t('Chứng chỉ')}</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'calendar' && (
            <div className="lp-sidebar-card lp-calendar-card">
              <div className="lp-calendar-header">
                <span className="lp-calendar-title">{currentMonth.charAt(0).toUpperCase() + currentMonth.slice(1)}</span>
              </div>
              <div className="lp-calendar-weekdays">
                {(language === 'vi'
                  ? ['CN','T2','T3','T4','T5','T6','T7']
                  : ['Su','Mo','Tu','We','Th','Fr','Sa']
                ).map((d) => <span key={d}>{d}</span>)}
              </div>
              <div className="lp-calendar-grid">
                {days.map((day, idx) => (
                  <div
                    key={idx}
                    className={`lp-calendar-day ${day === today ? 'today' : ''} ${completedDays.includes(day) ? 'completed' : ''} ${day === null ? 'empty' : ''}`}
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="lp-calendar-legend">
                <div className="lp-legend-item"><span className="lp-legend-dot completed" /><span>{t('Đã hoàn thành')}</span></div>
                <div className="lp-legend-item"><span className="lp-legend-dot today" /><span>{t('Hôm nay')}</span></div>
              </div>
            </div>
          )}

          {activeTab === 'analysis' && (
            <div className="lp-analysis-grid">
              <div className="lp-quick-stat lp-analysis-stat">
                <span className="lp-quick-stat-value">{Math.round(monthMinutes / Math.max(completedDays.length || 1, 1))}</span>
                <span className="lp-quick-stat-label">{t('Phút trung bình / ngày học')}</span>
              </div>
              <div className="lp-quick-stat lp-analysis-stat">
                <span className="lp-quick-stat-value">{monthLessons}</span>
                <span className="lp-quick-stat-label">{t('Bài học hoàn thành trong tháng')}</span>
              </div>
              <div className="lp-quick-stat lp-analysis-stat">
                <span className="lp-quick-stat-value">{completedDays.length}</span>
                <span className="lp-quick-stat-label">{t('Số ngày có hoạt động học tập')}</span>
              </div>
              <div className="lp-quick-stat lp-analysis-stat">
                <span className="lp-quick-stat-value">{certificateCount}</span>
                <span className="lp-quick-stat-label">{t('Chứng chỉ đã đạt được')}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// Active Course Card
function ActiveCourseCard({ course, onOpenCourse, onContinueLearning, onShare, onSaveLater, onDelete, onTogglePin, pinned }) {
  const { t } = useI18n();
  const progressPercent = course.progress || 0;
  const color = course.color || '#1a4a6e';

  // Generate placeholder gradient based on course name
  const getPlaceholderGradient = (name) => {
    const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const gradients = [
      'linear-gradient(135deg, #1a4a6e 0%, #2d8a9e 100%)',
      'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)',
      'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
      'linear-gradient(135deg, #2d8a9e 0%, #6d28d9 100%)',
    ];
    return gradients[hash % gradients.length];
  };

  // Determine section slug based on course progress
  const getSectionSlug = () => {
    if (course.currentSectionSlug) return course.currentSectionSlug;
    return 'overview';
  };

  const handleClick = () => {
    onOpenCourse(course.path_id, getSectionSlug());
  };

  return (
    <div className="lp-active-card" onClick={handleClick}>
      <div className="lp-active-card-image" style={{ background: course.gradient || getPlaceholderGradient(course.name) }}>
        {!course.image && (
          <div className="lp-active-placeholder">
            <span className="lp-active-placeholder-text">{course.name.charAt(0)}</span>
          </div>
        )}
        {course.image && (
          <img src={course.image} alt={course.name} />
        )}
        <span className="lp-active-badge">{course.category}</span>
        <button className={`lp-pin-btn ${pinned ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); onTogglePin(course.path_id); }} aria-label="Ghim khóa học">
          {pinned ? <PinOff size={15} /> : <Pin size={15} />}
        </button>
      </div>
      <div className="lp-active-card-content">
        <h3 className="lp-active-title">{course.name}</h3>
        <p className="lp-active-desc">{course.description}</p>
        <div className="lp-active-progress">
          <div className="lp-progress-info">
            <span>{course.completedLessons || 0}/{course.totalModules || 0} {t('bài học')}</span>
            <span>{progressPercent}%</span>
          </div>
          <div className="lp-progress-bar">
            <div className="lp-active-progress-fill" style={{ width: `${progressPercent}%`, background: color }} />
          </div>
        </div>
        <div className="lp-course-actions-row">
          <button className="lp-course-action primary" style={{ background: color }} onClick={(e) => { e.stopPropagation(); onContinueLearning(course.path_id); }}>
            {t('Tiếp tục')}
          </button>
          <button className="lp-course-action" onClick={(e) => { e.stopPropagation(); onShare(course.path_id); }}><Share2 size={14} /> Sharing</button>
          <button className="lp-course-action" onClick={(e) => { e.stopPropagation(); onSaveLater(course.path_id); }}><BookmarkPlus size={14} /> {t('Học sau')}</button>
          <button className="lp-course-action danger" onClick={(e) => { e.stopPropagation(); onDelete(course.path_id); }}><Trash2 size={14} /></button>
        </div>
      </div>
    </div>
  );
}

// Add Custom Course Card (dashed border, Coursera-style)
function AddCustomCourseCard({ onClick }) {
  const { t } = useI18n();
  return (
    <div className="lp-add-card" onClick={onClick}>
      <div className="lp-add-icon">
        <Wand2 size={24} />
      </div>
      <h3 className="lp-add-title">{t('Tạo khóa học tùy chỉnh')}</h3>
      <p className="lp-add-desc">{t('Tự thiết kế lộ trình học riêng cho bạn.')}</p>
    </div>
  );
}

// Add from Store Card (dashed border, Coursera-style)
function AddFromStoreCard({ onClick }) {
  const { t } = useI18n();
  return (
    <div className="lp-add-card lp-add-card--store" onClick={onClick}>
      <div className="lp-add-icon lp-add-icon--store">
        <ShoppingBag size={24} />
      </div>
      <h3 className="lp-add-title">{t('Khám phá từ kho học liệu')}</h3>
      <p className="lp-add-desc">{t('Duyệt kho học liệu chuyên nghiệp để mở rộng kiến thức.')}</p>
    </div>
  );
}

// Recommended Card
function RailControls({ onPrev, onNext }) {
  return (
    <div className="lp-rail-controls">
      <button className="lp-rail-btn" onClick={onPrev} aria-label="Xem khóa trước">
        <ChevronLeft size={16} />
      </button>
      <button className="lp-rail-btn" onClick={onNext} aria-label="Xem khóa tiếp theo">
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

// Recommended Card
function RecommendedCard({ course, onEnroll, onView, enrolling, enrolled, onTogglePin, pinned }) {
  const { t } = useI18n();
  const color = course.color || '#1a4a6e';

  return (
    <div className="lp-rec-card" style={{ borderTop: `3px solid ${color}` }} onClick={() => onView?.(course.id)}>
      <div className="lp-rec-header">
        <span className="lp-rec-category" style={{ background: `${color}15`, color }}>{course.category}</span>
        <button className={`lp-rec-bookmark ${pinned ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); onTogglePin(course.id); }}>
          {pinned ? <PinOff size={16} /> : <Pin size={16} />}
        </button>
      </div>
      <h3 className="lp-rec-title">{course.name}</h3>
      <p className="lp-rec-desc">{course.description}</p>
      <div className="lp-rec-meta">
        <span><Clock size={14} /> {course.duration}</span>
        <span><TrendingUp size={14} /> {course.level}</span>
      </div>
      <button
        className="lp-rec-btn"
        disabled={enrolling}
        onClick={(e) => {
          e.stopPropagation();
          onEnroll(course);
        }}
      >
        {enrolling ? t('Đang đăng kí...') : enrolled ? t('Đã đăng kí') : t('Đăng kí theo học')}
      </button>
    </div>
  );
}

// Stat Card
function StatCard({ icon, value, label, color, progress }) {
  const Icon = icon;
  // progress is a percentage (0-100), auto-calculate if not provided
  const percent = progress !== undefined ? progress : (typeof value === 'number' ? Math.min(value / 12 * 100, 100) : 0);

  return (
    <div className="lp-stat-card" style={{ '--stat-color': color }}>
      <div className="lp-stat-icon" style={{ background: `${color}15`, color }}>
        <Icon size={20} />
      </div>
      <span className="lp-stat-value">{value}</span>
      <span className="lp-stat-label">{label}</span>
      <div className="lp-stat-progress">
        <div className="lp-stat-progress-fill" style={{ width: `${percent}%`, background: color }} />
      </div>
    </div>
  );
}

function PathCard({ pathDetail, onStart, onContinue, loading, onShare, onSaveLater, onDelete, onTogglePin, pinned, primaryLabel = 'Tiếp tục', deletedDaysLeft = null }) {
  const { t } = useI18n();
  const { path, progress, total_lessons, completed_lessons } = pathDetail;
  const Icon = CATEGORY_ICONS[path.category] || BookOpen;
  const status = progress?.status || 'not_started';
  const statusCfg = STATUS_CONFIG[status] || STATUS_CONFIG.not_started;
  const color = path.color || CATEGORY_COLORS[path.category] || '#1a4a6e';
  const completionPct = total_lessons > 0 ? (completed_lessons / total_lessons) * 100 : 0;

  return (
    <div
      className="lp-path-card"
      style={{ borderTop: `3px solid ${color}` }}
      onClick={() => onContinue(path.path_id)}
    >
      <div className="lp-path-header">
        <div className="lp-path-icon" style={{ background: `${color}20` }}>
          <Icon size={20} color={color} />
        </div>
        <div className="lp-path-info">
          <h3 className="lp-path-name">{path.name}</h3>
          <p className="lp-path-desc">{path.description?.slice(0, 60)}{path.description?.length > 60 ? '...' : ''}</p>
        </div>
        <span className="lp-path-status" style={{ background: statusCfg.bg, color: statusCfg.color }}>
          {t(statusCfg.label)}
        </span>
        {deletedDaysLeft !== null && (
          <span className="lp-path-delete-days">
            {t('Còn')} {deletedDaysLeft} {t('ngày')}
          </span>
        )}
        <button className={`lp-path-pin ${pinned ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); onTogglePin(path.path_id); }}>
          {pinned ? <PinOff size={15} /> : <Pin size={15} />}
        </button>
      </div>

      {status !== 'not_started' && (
        <div className="lp-path-progress">
          <div className="lp-path-progress-info">
            <span>{completed_lessons}/{total_lessons} {t('bài học')}</span>
            <span style={{ color }}>{Math.round(completionPct)}%</span>
          </div>
          <div className="lp-path-progress-bar">
            <div style={{ width: `${completionPct}%`, background: color, height: '100%', borderRadius: '99px' }} />
          </div>
        </div>
      )}

      <div className="lp-path-stats">
        <div className="lp-path-stat">
          <span className="lp-stat-value">{total_lessons}</span>
          <span className="lp-stat-label">{t('Bài học')}</span>
        </div>
        <div className="lp-path-stat">
          <span className="lp-stat-value">{path.estimated_hours || 1}h</span>
          <span className="lp-stat-label">{t('Ước tính')}</span>
        </div>
        <div className="lp-path-stat">
          <span className="lp-stat-value" style={{ color }}>{path.source === 'system' ? t('Hệ thống') : t('Của tôi')}</span>
          <span className="lp-stat-label">{t('Nguồn')}</span>
        </div>
      </div>

      <div className="lp-path-actions">
        <button
          className="btn btn-primary"
          onClick={(e) => { e.stopPropagation(); onStart(pathDetail); }}
          style={{ flex: 1 }}
        >
          {loading ? <Loader size={14} className="spin" /> : (
            status === 'not_started' && primaryLabel === 'Tiếp tục' ? t('Bắt đầu học') : t(primaryLabel)
          )}
        </button>
        <button className="btn btn-secondary" onClick={(e) => { e.stopPropagation(); onShare(path.path_id); }}><Share2 size={14} /></button>
        <button className="btn btn-secondary" onClick={(e) => { e.stopPropagation(); onSaveLater(path.path_id); }}><BookmarkPlus size={14} /></button>
        <button className="btn btn-secondary" onClick={(e) => { e.stopPropagation(); onDelete(path.path_id); }}><Trash2 size={14} /></button>
      </div>
    </div>
  );
}

// Mock summary for stats section
const MOCK_SUMMARY = {
  total_courses_enrolled: 12,
  total_hours_learned: 47,
  total_streak_days: 7,
  certificates_earned: 3,
};

const RECENT_DELETE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function getDeletedDaysLeft(deletedAt) {
  const elapsed = Date.now() - Number(deletedAt || 0);
  return Math.max(0, Math.ceil((RECENT_DELETE_TTL_MS - elapsed) / DAY_MS));
}

function readJsonStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}

export default function LearningPathsPage({ useShell = true }) {
  useRegisterTour(LP_TOUR_STEPS);
  const navigate = useNavigate();
  const { t } = useI18n();
  const { user, loading: authLoading } = useAuth();
  const [overview, setOverview] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startingPathId, setStartingPathId] = useState('');
  const [toast, setToast] = useState(null);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [trackingTab, setTrackingTab] = useState('tracking');

  const [dailyProgress, setDailyProgress] = useState(0);
  const [todayHours, setTodayHours] = useState(0);
  const [streak, setStreak] = useState(0);
  const [dailyAnalytics, setDailyAnalytics] = useState({ entries: [] });
  const [gamificationStats, setGamificationStats] = useState(null);
  const [activeCourses, setActiveCourses] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [pinnedPathIds, setPinnedPathIds] = useState(() => new Set(readJsonStorage('lp_pinned_paths', [])));
  const [savedLaterIds, setSavedLaterIds] = useState(() => new Set(readJsonStorage('lp_saved_later', [])));
  const [recentDeleted, setRecentDeleted] = useState(() => readJsonStorage('lp_recent_deleted', []));

  useEffect(() => {
    loadData();
  }, []);

  const persistRecentDeleted = (items) => {
    localStorage.setItem('lp_recent_deleted', JSON.stringify(items));
    setRecentDeleted(items);
  };

  const purgeExpiredDeleted = async (items = recentDeleted) => {
    const now = Date.now();
    const keep = [];
    for (const item of items) {
      if (!item?.pathId || now - Number(item.deletedAt || 0) < RECENT_DELETE_TTL_MS) {
        keep.push(item);
        continue;
      }
      if (item?.pathDetail?.path?.source === 'user') {
        try { await deleteLearningPath(item.pathId); } catch { void 0; }
      }
    }
    if (keep.length !== items.length) persistRecentDeleted(keep);
    return keep;
  };

  const loadData = async () => {
    setLoading(true);
    setError('');
    const REQUEST_TIMEOUT_MS = 30000;
    try {
      const [overviewResult] = await Promise.allSettled([
        getLearningPathHome({ limit: 8, recent_days: 30, trending_days: 21, analytics_days: 31 }, { timeoutMs: REQUEST_TIMEOUT_MS }),
      ]);
      let homeData = overviewResult.status === 'fulfilled' ? overviewResult.value : null;

      if (!homeData) {
        const [
          fallbackOverview,
          fallbackSummary,
          fallbackRecommendations,
          fallbackCatalog,
          fallbackDailyAnalytics,
          fallbackStreak,
          fallbackStats,
        ] = await Promise.allSettled([
          getLearningPaths({ timeoutMs: REQUEST_TIMEOUT_MS }),
          getLearningPathSummary({ timeoutMs: REQUEST_TIMEOUT_MS }),
          getLearningPathRecommendations({ timeoutMs: REQUEST_TIMEOUT_MS }),
          getLearningPathCatalog({ limit: 8, recent_days: 30, trending_days: 21 }, { timeoutMs: REQUEST_TIMEOUT_MS }),
          getDailyAnalytics(31),
          getGamificationStreak(),
          getGamificationStats(),
        ]);
        homeData = {
          overview: fallbackOverview.status === 'fulfilled' ? fallbackOverview.value : null,
          summary: fallbackSummary.status === 'fulfilled' ? fallbackSummary.value : null,
          recommendations: fallbackRecommendations.status === 'fulfilled' ? fallbackRecommendations.value?.recommendations || [] : [],
          catalog: fallbackCatalog.status === 'fulfilled' ? fallbackCatalog.value : null,
          daily_analytics: fallbackDailyAnalytics.status === 'fulfilled' ? fallbackDailyAnalytics.value : { entries: [] },
          streak: fallbackStreak.status === 'fulfilled' ? fallbackStreak.value : null,
          gamification_stats: fallbackStats.status === 'fulfilled' ? fallbackStats.value : null,
        };
      }

      const overviewData = homeData?.overview || null;
      const summaryData = homeData?.summary || null;
      const recommendationData = { recommendations: homeData?.recommendations || [] };
      const catalogData = homeData?.catalog || null;

      if (!overviewData) {
        const rootErr = overviewResult.status === 'rejected' ? overviewResult.reason : null;
        throw rootErr || new Error('Failed to load learning paths');
      }

      const keptDeleted = await purgeExpiredDeleted(readJsonStorage('lp_recent_deleted', []));
      const deletedIds = new Set(keptDeleted.map((item) => item.pathId));
      setOverview(overviewData);
      setSummary(summaryData);
      setCatalog(catalogData);

      const analyticsData = homeData?.daily_analytics || { entries: [] };
      const streakData = homeData?.streak || null;
      const statsData = homeData?.gamification_stats || null;
      const todayIso = new Date().toISOString().slice(0, 10);
      const todayEntry = (analyticsData?.entries || []).find((entry) => entry.date === todayIso);
      const todayMinutes = Number(todayEntry?.time_spent_minutes || 0);
      setDailyAnalytics(analyticsData);
      setDailyProgress(Math.min(1, todayMinutes / 240));
      setTodayHours(formatDailyGoalHours(Math.min(240, todayMinutes)));
      setStreak(Number(streakData?.streak?.current_streak ?? streakData?.current_streak ?? statsData?.streak?.current_streak ?? 0));
      setGamificationStats(statsData);

      const active = (overviewData?.paths || [])
        .filter((p) => p?.progress?.status === 'in_progress')
        .filter((p) => !savedLaterIds.has(p?.path?.path_id))
        .filter((p) => !deletedIds.has(p?.path?.path_id))
        .map((p) => {
          const totalLessons = Number(p?.total_lessons || 0);
          const completedLessons = Number(p?.completed_lessons || 0);
          const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
          return {
            id: p?.path?.path_id,
            path_id: p?.path?.path_id,
            name: p?.path?.name || 'Learning Path',
            description: p?.path?.description || '',
            category: p?.path?.category || 'learning',
            progress,
            completedLessons,
            totalModules: totalLessons || 1,
            color: p?.path?.color || '#1a4a6e',
            currentSectionSlug: 'overview',
          };
        });
      setActiveCourses(active);

      const recs = (recommendationData?.recommendations || []).map((rec) => ({
        id: rec?.path?.path_id,
        name: rec?.path?.name || 'Learning Path',
        description: rec?.path?.description || '',
        category: rec?.path?.category || 'learning',
        duration: `${rec?.path?.estimated_hours || 1} hours`,
        level: rec?.path?.difficulty || 'medium',
        color: rec?.path?.color || '#2d8a9e',
      }));
      const uniqueRecs = recs.filter((item, index, arr) =>
        item?.id && arr.findIndex((x) => x.id === item.id) === index
      );
      setRecommendations(uniqueRecs);
    } catch (err) {
      setError(err.message || 'Failed to load learning paths');
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = (pathId, sectionSlug) => {
    navigate(`/course/${pathId}`);
  };

  const handleContinueLearning = async (pathId) => {
    try {
      const detail = await getLearningPathDetail(pathId);
      primeLearningPathCache(`/learning-paths/${pathId}`, detail);
      const lessonId = detail?.progress?.current_lesson_id ||
        detail?.lessons?.find((item) => !item?.is_completed)?.lesson?.lesson_id ||
        detail?.lessons?.[0]?.lesson?.lesson_id;
      if (lessonId) {
        await getLesson(pathId, lessonId).catch(() => null);
        navigate(`/learning-paths/${pathId}/lesson/${lessonId}`);
      } else {
        navigate(`/course/${pathId}`);
      }
    } catch {
      navigate(`/course/${pathId}`);
    }
  };

  const scrollRail = (railId, direction) => {
    const rail = document.getElementById(railId);
    if (!rail) return;
    rail.scrollBy({ left: direction * 360, behavior: 'smooth' });
  };

  const courseFromPathDetail = (pathDetail) => ({
    id: pathDetail?.path?.path_id,
    name: pathDetail?.path?.name || 'Learning Path',
    description: pathDetail?.path?.description || '',
    category: pathDetail?.path?.category || 'learning',
    duration: `${pathDetail?.path?.estimated_hours || 1} hours`,
    level: pathDetail?.path?.difficulty || 'medium',
    color: pathDetail?.path?.color || '#2d8a9e',
  });

  const isEnrolledPath = (pathId) => (
    !recentDeleted.some((item) => item.pathId === pathId) && (
    activeCourses.some((course) => course.path_id === pathId) ||
    (overview?.paths || []).some((item) => (
      item?.path?.path_id === pathId &&
      item?.progress?.status &&
      item.progress.status !== 'not_started' &&
      !recentDeleted.some((deleted) => deleted.pathId === item.path.path_id)
    )))
  );

  const scrollToActiveCourses = () => {
    setTimeout(() => {
      document.getElementById('active-courses-section')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 80);
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2800);
  };

  const persistSet = (key, setter, updater) => {
    setter((current) => {
      const next = updater(new Set(current));
      localStorage.setItem(key, JSON.stringify(Array.from(next)));
      return next;
    });
  };

  const togglePinPath = (pathId) => {
    if (!pathId) return;
    persistSet('lp_pinned_paths', setPinnedPathIds, (next) => {
      if (next.has(pathId)) next.delete(pathId);
      else next.add(pathId);
      return next;
    });
  };

  const saveForLater = (pathId) => {
    if (!pathId) return;
    persistSet('lp_saved_later', setSavedLaterIds, (next) => {
      next.add(pathId);
      return next;
    });
    setActiveCourses((courses) => courses.filter((course) => course.path_id !== pathId));
    showToast(t('Đã chuyển khóa học vào mục học sau.'));
  };

  const resumeSavedLater = (pathDetail) => {
    const pathId = pathDetail?.path?.path_id;
    if (!pathId) return;
    persistSet('lp_saved_later', setSavedLaterIds, (next) => {
      next.delete(pathId);
      return next;
    });
    addActiveCourseFromPath(pathDetail);
    showToast(t('Đã chuyển khóa học lên mục đang theo học.'));
    scrollToActiveCourses();
  };

  const sharePath = async (pathId) => {
    try {
      const res = await createShare(pathId, 0);
      const code = res?.share_code || '';
      if (code && navigator.clipboard) await navigator.clipboard.writeText(code);
      showToast(code ? `Share code: ${code}` : t('Đã tạo link chia sẻ.'));
    } catch (err) {
      showToast(err?.message || 'Không tạo được link chia sẻ.', 'error');
    }
  };

  const removePath = async (pathId) => {
    const pathDetail = (overview?.paths || []).find((item) => item?.path?.path_id === pathId);
    if (!pathDetail?.path?.path_id) return;

    const nextDeleted = [
      { pathId, deletedAt: Date.now(), pathDetail },
      ...recentDeleted.filter((item) => item.pathId !== pathId),
    ];
    persistRecentDeleted(nextDeleted);
    persistSet('lp_saved_later', setSavedLaterIds, (next) => {
      next.delete(pathId);
      return next;
    });
    persistSet('lp_pinned_paths', setPinnedPathIds, (next) => {
      next.delete(pathId);
      return next;
    });
    setActiveCourses((courses) => courses.filter((course) => course.path_id !== pathId));
    showToast(t('Đã xoá gần đây') + '. ' + t('Tự xoá hẳn sau 7 ngày') + '.');
  };

  const restoreDeletedPath = (deletedItem) => {
    const pathDetail = deletedItem?.pathDetail;
    const pathId = deletedItem?.pathId;
    if (!pathId || !pathDetail) return;
    persistRecentDeleted(recentDeleted.filter((item) => item.pathId !== pathId));
    persistSet('lp_saved_later', setSavedLaterIds, (next) => {
      next.delete(pathId);
      return next;
    });
    addActiveCourseFromPath(pathDetail);
    showToast(t('Đã khôi phục khóa học vào mục đang theo học.'));
    scrollToActiveCourses();
  };

  const deletePermanently = async (deletedItem) => {
    const pathId = deletedItem?.pathId;
    if (!pathId) return;
    if (deletedItem?.pathDetail?.path?.source === 'user') {
      try { await deleteLearningPath(pathId); } catch { void 0; }
    }
    persistRecentDeleted(recentDeleted.filter((item) => item.pathId !== pathId));
    showToast(t('Đã xoá hẳn khóa học khỏi danh sách.'));
  };

  const addActiveCourseFromPath = (pathDetail) => {
    if (!pathDetail?.path?.path_id) return;

    const totalLessons = Number(pathDetail?.total_lessons || 0);
    const completedLessons = Number(pathDetail?.completed_lessons || 0);
    const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    const nextCourse = {
      id: pathDetail.path.path_id,
      path_id: pathDetail.path.path_id,
      name: pathDetail.path.name || 'Learning Path',
      description: pathDetail.path.description || '',
      category: pathDetail.path.category || 'learning',
      progress,
      completedLessons,
      totalModules: totalLessons || 1,
      color: pathDetail.path.color || '#1a4a6e',
      currentSectionSlug: 'overview',
    };

    setActiveCourses((courses) => {
      if (courses.some((course) => course.path_id === nextCourse.path_id)) return courses;
      return [...courses, nextCourse];
    });
    setOverview((current) => {
      if (!current?.paths) return current;
      return {
        ...current,
        paths: current.paths.map((item) => (
          item?.path?.path_id === nextCourse.path_id
            ? { ...item, progress: { ...(item.progress || {}), status: 'in_progress' } }
            : item
        )),
        in_progress_paths: Math.max(current.in_progress_paths || 0, activeCourses.length + 1),
      };
    });
  };

  const handleStartCourse = async (pathDetailOrId) => {
    const pathId = typeof pathDetailOrId === 'string'
      ? pathDetailOrId
      : pathDetailOrId?.path?.path_id || pathDetailOrId?.id;
    if (!pathId || startingPathId) return;

    if (isEnrolledPath(pathId)) {
      showToast(t('Khóa học đã nằm trong phần đang theo học.'));
      scrollToActiveCourses();
      return;
    }

    setStartingPathId(pathId);
    setError('');
    try {
      const pathDetail = typeof pathDetailOrId === 'string'
        ? (overview?.paths || []).find((item) => item?.path?.path_id === pathId)
        : pathDetailOrId;

      await enrollLearningPath(pathId);
      addActiveCourseFromPath(pathDetail);
      await loadData();
      showToast(t('Đăng kí theo học thành công.'));
      scrollToActiveCourses();
    } catch (err) {
      setError(err?.message || 'Không thể bắt đầu khóa học. Vui lòng thử lại.');
    } finally {
      setStartingPathId('');
    }
  };

  const handleViewCourseDetail = (courseId) => {
    navigate(`/course/${courseId}`);
  };

  const handleAddCustomCourse = () => {
    setIsCustomModalOpen(true);
  };

  const handleAddFromStore = () => {
    navigate('/search');
  };

  // Compute stats from overview data
  const statsSummary = useMemo(() => {
    const enrolledCount = overview?.paths?.filter((p) => p.progress?.status && p.progress.status !== 'not_started').length
      ?? ((summary?.in_progress_paths || 0) + (summary?.completed_paths || 0));
    const learnedHours = Math.round(Number(dailyAnalytics?.total_minutes || 0) / 60);
    const certificateCount = Number(gamificationStats?.total_certificates || 0);

    if (summary) {
      return {
        total_courses_enrolled: enrolledCount,
        total_hours_learned: learnedHours,
        total_streak_days: streak,
        certificates_earned: certificateCount,
      };
    }
    if (!overview) return MOCK_SUMMARY;
    return {
      total_courses_enrolled: enrolledCount,
      total_hours_learned: learnedHours,
      total_streak_days: streak,
      certificates_earned: certificateCount,
    };
  }, [dailyAnalytics, gamificationStats, overview, summary, streak]);

  const enrolledPathIds = useMemo(() => {
    const ids = new Set();
    activeCourses.forEach((course) => {
      if (course.path_id) ids.add(course.path_id);
    });
    (overview?.paths || []).forEach((item) => {
      if (item?.path?.path_id && item?.progress?.status && item.progress.status !== 'not_started') {
        ids.add(item.path.path_id);
      }
    });
    return ids;
  }, [activeCourses, overview]);

  const trendingPathIds = useMemo(
    () => (catalog?.trending || [])
      .filter((item) => !enrolledPathIds.has(item?.path?.path_id))
      .slice(0, 3)
      .map((p) => p?.path?.path_id)
      .filter(Boolean),
    [catalog, enrolledPathIds]
  );

  const recentDeletedIds = useMemo(
    () => new Set(recentDeleted.map((item) => item.pathId)),
    [recentDeleted]
  );

  const sortByPin = (items, getId) => [...items].sort((a, b) => (
    Number(pinnedPathIds.has(getId(b))) - Number(pinnedPathIds.has(getId(a)))
  ));

  const pinnedOverviewCards = useMemo(
    () => sortByPin((overview?.paths || []).filter((item) => pinnedPathIds.has(item?.path?.path_id) && !recentDeletedIds.has(item?.path?.path_id)), (item) => item?.path?.path_id),
    [overview, pinnedPathIds, recentDeletedIds]
  );

  const savedLaterCards = useMemo(
    () => (overview?.paths || []).filter((item) => savedLaterIds.has(item?.path?.path_id) && !recentDeletedIds.has(item?.path?.path_id)),
    [overview, savedLaterIds, recentDeletedIds]
  );

  const recommendationCards = useMemo(
    () => {
      const catalogRecommendations = (catalog?.recommendations || [])
        .filter((item) => !enrolledPathIds.has(item?.path?.path_id))
        .filter((item) => !recentDeletedIds.has(item?.path?.path_id))
        .filter((item) => !trendingPathIds.includes(item?.path?.path_id))
        .map((pathDetail) => ({
          pathDetail,
          course: courseFromPathDetail(pathDetail),
        }));

      if (catalogRecommendations.length) return sortByPin(catalogRecommendations, (item) => item.course.id);

      return sortByPin(recommendations
        .filter((course) => !enrolledPathIds.has(course.id))
        .filter((course) => !recentDeletedIds.has(course.id))
        .map((course) => ({
          course,
          pathDetail: null,
        })), (item) => item.course.id);
    },
    [catalog, enrolledPathIds, recommendations, trendingPathIds, pinnedPathIds, recentDeletedIds]
  );

  const pageContent = (
    <div className="lp-layout">
      {toast && (
        <div className={`lp-toast lp-toast--${toast.type}`}>
          <CheckCircle size={18} />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="lp-main">

        <section className="lp-overview-stack">
          {/* Page Header */}
          <header className="lp-header">
            <div className="lp-header-text">
              <div className="lp-header-eyebrow">
                <Target size={12} />
                <span>{t('Hành trình học tập')}</span>
              </div>
              <h1 className="lp-title">{t('Khám phá lộ trình')}<br />{t('học tập của bạn')}</h1>
              <p className="lp-subtitle">{t('Xây dựng kỹ năng phỏng vấn chuyên nghiệp với các lộ trình được cá nhân hóa')}</p>
            </div>
            <button className="lp-header-cta" onClick={() => setIsCustomModalOpen(true)}>
              <Wand2 size={16} />
              <span>{t('Tạo Learning Path')}</span>
            </button>
          </header>

          {error && (
            <div className="card" style={{ borderColor: 'rgba(239,68,68,0.4)', color: '#fecaca' }}>
              {error}
            </div>
          )}

          {/* Stats Grid */}
          <section className="lp-stats-grid lp-section-primary">
            <StatCard
              icon={BookMarked}
              value={statsSummary.total_courses_enrolled}
              label={t('Khóa đã đăng ký')}
              color="#1a4a6e"
            />
            <StatCard
              icon={Clock}
              value={`${statsSummary.total_hours_learned}h`}
              label={t('Giờ đã học')}
              color="#ec4899"
            />
            <StatCard
              icon={Flame}
              value={statsSummary.total_streak_days}
              label={t('Ngày liên tiếp')}
              color="#f97316"
            />
          </section>

        </section>

        {/* Active Courses Section */}
        {activeCourses.length > 0 && (
          <section className="lp-section lp-section-primary" id="active-courses-section">
            <div className="lp-section-header">
              <h2 className="lp-section-heading">
                <PlayCircle size={20} />
                {t('Khóa học đang theo học')}
              </h2>
              <RailControls
                onPrev={() => scrollRail('active-courses-rail', -1)}
                onNext={() => scrollRail('active-courses-rail', 1)}
              />
            </div>
            <div className="lp-active-grid lp-card-rail" id="active-courses-rail">
              {sortByPin(activeCourses, (course) => course.path_id).map((course) => (
                <ActiveCourseCard
                  key={course.id}
                  course={course}
                  onOpenCourse={handleContinue}
                  onContinueLearning={handleContinueLearning}
                  onShare={sharePath}
                  onSaveLater={saveForLater}
                  onDelete={removePath}
                  onTogglePin={togglePinPath}
                  pinned={pinnedPathIds.has(course.path_id)}
                />
              ))}
            </div>
          </section>
        )}

        <section className="lp-section lp-section-secondary">
          <div className="lp-section-header lp-section-header--stacked">
            <div>
              <h2 className="lp-section-heading">
                <Compass size={20} />
                {t('Khám phá & thêm lộ trình')}
              </h2>
              <p className="lp-section-subtitle">{t('Tạo learning path mới hoặc khám phá khóa học phù hợp để mở rộng hành trình học.')}</p>
            </div>
          </div>

          <div className="lp-top-actions lp-top-actions--integrated">
            <AddCustomCourseCard onClick={handleAddCustomCourse} />
            <AddFromStoreCard onClick={handleAddFromStore} />
          </div>

          <div className="lp-section-header lp-section-header--inline-tools">
            <h3 className="lp-subsection-heading">Gợi ý để bắt đầu tiếp theo</h3>
            <a className="lp-view-all">
              Xem tất cả
              <ChevronRight size={14} />
            </a>
            <RailControls
              onPrev={() => scrollRail('recommendations-rail', -1)}
              onNext={() => scrollRail('recommendations-rail', 1)}
            />
          </div>
          <div className="lp-rec-grid lp-card-rail" id="recommendations-rail">
            {recommendationCards.map(({ course, pathDetail }) => (
              <RecommendedCard
                key={course.id}
                course={course}
                onEnroll={() => handleStartCourse(pathDetail || course)}
                onView={handleViewCourseDetail}
                enrolling={startingPathId === course.id}
                enrolled={isEnrolledPath(course.id)}
                onTogglePin={togglePinPath}
                pinned={pinnedPathIds.has(course.id)}
              />
            ))}
          </div>
        </section>

        <LearningSidebar
          dailyProgress={dailyProgress}
          todayHours={todayHours}
          dailyAnalytics={dailyAnalytics}
          streak={streak}
          certificateCount={Number(gamificationStats?.total_certificates || 0)}
          activeTab={trackingTab}
          onTabChange={setTrackingTab}
        />

        {pinnedOverviewCards.length > 0 && (
          <section className="lp-section lp-section-tertiary">
            <div className="lp-section-header">
              <h2 className="lp-section-heading">
                <Pin size={20} />
                Đã ghim
              </h2>
            </div>
            <div className="lp-paths-grid">
              {pinnedOverviewCards.map((pathDetail) => (
                <PathCard
                  key={pathDetail.path.path_id}
                  pathDetail={pathDetail}
                  onStart={handleStartCourse}
                  onContinue={handleContinue}
                  onShare={sharePath}
                  onSaveLater={saveForLater}
                  onDelete={removePath}
                  onTogglePin={togglePinPath}
                  pinned={pinnedPathIds.has(pathDetail.path.path_id)}
                  loading={startingPathId === pathDetail.path.path_id}
                />
              ))}
            </div>
          </section>
        )}

        {savedLaterCards.length > 0 && (
          <section className="lp-section lp-section-tertiary">
            <div className="lp-section-header">
              <h2 className="lp-section-heading">
                <BookmarkPlus size={20} />
                Để học sau
              </h2>
            </div>
            <div className="lp-paths-grid">
              {sortByPin(savedLaterCards, (item) => item.path.path_id).map((pathDetail) => (
                <PathCard
                  key={pathDetail.path.path_id}
                  pathDetail={pathDetail}
                  onStart={() => resumeSavedLater(pathDetail)}
                  onContinue={handleContinue}
                  onShare={sharePath}
                  onSaveLater={saveForLater}
                  onDelete={removePath}
                  onTogglePin={togglePinPath}
                  pinned={pinnedPathIds.has(pathDetail.path.path_id)}
                  loading={startingPathId === pathDetail.path.path_id}
                  primaryLabel="Theo học tiếp"
                />
              ))}
            </div>
          </section>
        )}

        {recentDeleted.length > 0 && (
          <section className="lp-section lp-section-tertiary">
            <div className="lp-section-header">
              <h2 className="lp-section-heading">
                <Trash2 size={20} />
                Đã xoá gần đây
              </h2>
              <span className="lp-section-note">Tự xoá hẳn sau 7 ngày</span>
            </div>
            <div className="lp-paths-grid">
              {recentDeleted.filter((item) => item?.pathDetail?.path).map((deletedItem) => (
                <PathCard
                  key={deletedItem.pathId}
                  pathDetail={deletedItem.pathDetail}
                  onStart={() => restoreDeletedPath(deletedItem)}
                  onContinue={handleContinue}
                  onShare={sharePath}
                  onSaveLater={() => restoreDeletedPath(deletedItem)}
                  onDelete={() => deletePermanently(deletedItem)}
                  onTogglePin={togglePinPath}
                  pinned={false}
                  loading={false}
                  primaryLabel="Khôi phục"
                  deletedDaysLeft={getDeletedDaysLeft(deletedItem.deletedAt)}
                />
              ))}
            </div>
          </section>
        )}


      </main>
    </div>
  );

  if (loading) {
    const loadingContent = (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Loader size={18} className="spin" />
          <span>Đang tải learning paths...</span>
        </div>
      </div>
    );
    return useShell
      ? <AppShell active="courses" topEyebrow="Learning Paths">{loadingContent}</AppShell>
      : loadingContent;
  }

  return (
    <>
      {useShell ? (
        <AppShell active="courses" topEyebrow="Learning Paths">{pageContent}</AppShell>
      ) : pageContent}

      <CustomPathModal 
        isOpen={isCustomModalOpen} 
        onClose={() => setIsCustomModalOpen(false)} 
      />

      <style>{`
        /* Layout */
        .lp-layout {
          min-height: calc(100vh - 72px);
          margin: -32px;
          padding: 32px;
          background: var(--bg-primary);
        }

        .lp-toast {
          position: fixed;
          top: 22px;
          right: 22px;
          z-index: 1000;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 13px 16px;
          border-radius: 14px;
          background: #ecfdf5;
          color: #047857;
          border: 1px solid rgba(16,185,129,0.28);
          box-shadow: 0 18px 45px rgba(15, 23, 42, 0.16);
          font-size: 14px;
          font-weight: 700;
          animation: lp-toast-in 0.24s ease-out;
        }

        @keyframes lp-toast-in {
          from { opacity: 0; transform: translateY(-10px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .lp-progress-focus {
          margin-bottom: 36px;
        }

        .lp-progress-focus-card {
          display: grid;
          grid-template-columns: minmax(280px, 340px) minmax(0, 1fr);
          gap: 20px;
          padding: 20px;
          background: var(--bg-card);
          border: 1px solid var(--border-light);
          border-radius: 18px;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.05);
        }

        .lp-progress-focus-summary {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .lp-progress-focus-panel {
          min-width: 0;
        }

        .lp-sidebar-card {
          background: #fff;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
        }

        .lp-tracking-tabs {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 4px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-light);
          border-radius: 999px;
        }

        .lp-tracking-tab {
          border: none;
          background: transparent;
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 700;
          padding: 9px 14px;
          border-radius: 999px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .lp-tracking-tab.active {
          background: var(--bg-card);
          color: var(--text-primary);
          box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
        }

        .lp-analysis-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .lp-analysis-stat {
          min-height: 124px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          gap: 8px;
          text-align: left;
        }

        .lp-analysis-stat .lp-quick-stat-value {
          font-size: 28px;
        }

        .lp-analysis-stat .lp-quick-stat-label {
          font-size: 12px;
          margin-top: 0;
        }

        .lp-section-header--stacked {
          align-items: flex-start;
          flex-wrap: wrap;
        }

        .lp-section-header--inline-tools {
          margin: 20px 0 16px;
        }

        .lp-section-subtitle {
          margin-top: 6px;
          font-size: 13px;
          color: var(--text-secondary);
          line-height: 1.5;
        }

        .lp-subsection-heading {
          font-size: 16px;
          font-weight: 700;
          color: var(--text-primary);
          padding-left: 12px;
          border-left: 3px solid var(--primary);
        }

        .lp-top-actions--integrated {
          margin-top: 4px;
          margin-bottom: 0;
        }

        .lp-top-actions--integrated .lp-add-card {
          background: var(--bg-card);
        }

        .lp-top-actions--integrated .lp-add-card:hover {
          background: #fff;
        }

        .lp-progress-focus .lp-quick-stats,
        .lp-progress-focus .lp-calendar-card {
          height: 100%;
        }

        .lp-progress-focus .lp-quick-stats {
          padding: 20px;
        }

        .lp-progress-focus .lp-calendar-card {
          padding: 20px;
        }

        .lp-progress-focus .lp-streak-card {
          min-height: 88px;
        }

        .lp-progress-focus .lp-daily-goal {
          min-height: 142px;
        }

        .lp-progress-focus .lp-quick-stats-grid {
          height: calc(100% - 31px);
          align-content: stretch;
        }

        .lp-progress-focus .lp-quick-stat {
          min-height: 110px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .lp-progress-focus .lp-calendar-grid {
          gap: 6px;
        }

        .lp-progress-focus .lp-calendar-day {
          padding: 10px 0;
        }

        .lp-progress-focus .lp-calendar-legend {
          margin-top: 14px;
        }

        .lp-progress-focus .lp-calendar-card,
        .lp-progress-focus .lp-quick-stats,
        .lp-progress-focus .lp-analysis-stat {
          box-shadow: inset 0 0 0 1px rgba(229, 231, 235, 0.65);
        }

        .lp-progress-focus .lp-analysis-stat,
        .lp-progress-focus .lp-quick-stats,
        .lp-progress-focus .lp-calendar-card {
          background: #fff;
        }

        .lp-progress-focus .lp-analysis-stat {
          border-radius: 12px;
        }

        .lp-progress-focus .lp-calendar-card,
        .lp-progress-focus .lp-quick-stats {
          border: none;
        }

        .lp-progress-focus .lp-analysis-grid .lp-quick-stat-value {
          color: var(--text-primary);
        }

        .lp-progress-focus .lp-analysis-grid .lp-quick-stat-label {
          color: var(--text-secondary);
        }

        .lp-progress-focus .lp-analysis-grid .lp-quick-stat {
          padding: 18px;
        }

        .lp-progress-focus .lp-analysis-grid .lp-quick-stat:nth-child(1) { background: #eff6ff; }
        .lp-progress-focus .lp-analysis-grid .lp-quick-stat:nth-child(2) { background: #fdf2f8; }
        .lp-progress-focus .lp-analysis-grid .lp-quick-stat:nth-child(3) { background: #f0fdf4; }
        .lp-progress-focus .lp-analysis-grid .lp-quick-stat:nth-child(4) { background: #fffbeb; }

        .lp-progress-focus .lp-section-heading {
          margin-bottom: 0;
        }

        .lp-progress-focus .lp-section-header {
          margin-bottom: 16px;
        }

        .lp-progress-focus .lp-view-all {
          margin-left: 0;
        }

        .lp-progress-focus .lp-section-note {
          margin-left: auto;
        }

        .lp-progress-focus .lp-quick-stats-title,
        .lp-progress-focus .lp-calendar-title {
          font-size: 14px;
        }

        .lp-progress-focus .lp-quick-stat-label {
          line-height: 1.4;
        }

        .lp-progress-focus .lp-daily-goal,
        .lp-progress-focus .lp-streak-card,
        .lp-progress-focus .lp-quick-stats,
        .lp-progress-focus .lp-calendar-card {
          border: 1px solid #e5e7eb;
        }

        .lp-progress-focus .lp-progress-fill {
          stroke: var(--primary);
        }

        .lp-progress-focus .lp-streak-badge {
          background: rgba(99, 102, 241, 0.08);
          color: var(--primary);
        }

        .lp-progress-focus .lp-daily-goal-sub {
          max-width: 180px;
        }

        .lp-progress-focus .lp-daily-stats {
          margin-top: 14px;
        }

        .lp-progress-focus .lp-streak-label {
          flex: 1;
        }

        .lp-progress-focus .lp-progress-percent {
          color: var(--primary);
        }

        .lp-progress-focus .lp-progress-bg {
          stroke: rgba(99, 102, 241, 0.12);
        }

        .lp-progress-focus .lp-quick-stat-icon {
          margin-bottom: 10px;
        }

        .lp-progress-focus .lp-quick-stat-value {
          margin-bottom: 3px;
        }

        .lp-progress-focus .lp-calendar-header {
          margin-bottom: 14px;
        }

        .lp-progress-focus .lp-calendar-weekdays {
          margin-bottom: 8px;
        }

        .lp-progress-focus .lp-calendar-day.completed:not(.today) {
          background: rgba(99, 102, 241, 0.08);
          color: var(--primary);
        }

        .lp-progress-focus .lp-calendar-day.today {
          background: var(--primary);
        }

        .lp-progress-focus .lp-legend-dot.completed {
          background: rgba(99, 102, 241, 0.35);
        }

        .lp-progress-focus .lp-legend-dot.today {
          background: var(--primary);
        }

        .lp-progress-focus .lp-daily-goal,
        .lp-progress-focus .lp-streak-card {
          box-shadow: 0 6px 18px rgba(15, 23, 42, 0.04);
        }

        .lp-progress-focus .lp-section-subtitle {
          max-width: 560px;
        }

        .lp-progress-focus .lp-tracking-tabs {
          margin-left: auto;
        }

        .lp-progress-focus .lp-quick-stats-title {
          margin-bottom: 16px;
        }

        .lp-progress-focus .lp-analysis-grid {
          height: 100%;
        }

        .lp-progress-focus .lp-analysis-grid .lp-quick-stat {
          border: 1px solid rgba(229, 231, 235, 0.8);
        }

        .lp-progress-focus .lp-analysis-grid .lp-quick-stat-label {
          font-weight: 600;
        }

        .lp-progress-focus .lp-analysis-grid .lp-quick-stat-value {
          line-height: 1;
        }

        .lp-progress-focus .lp-daily-goal-label {
          font-size: 14px;
        }

        .lp-progress-focus .lp-streak-number {
          color: var(--primary);
        }

        .lp-progress-focus .lp-daily-stat-value {
          color: var(--text-primary);
        }

        .lp-progress-focus .lp-daily-stat-unit {
          color: var(--text-secondary);
        }

        .lp-progress-focus .lp-progress-label {
          color: var(--text-secondary);
        }

        .lp-progress-focus .lp-quick-stats,
        .lp-progress-focus .lp-calendar-card,
        .lp-progress-focus .lp-analysis-grid {
          min-height: 100%;
        }

        .lp-progress-focus .lp-progress-focus-panel {
          display: flex;
        }

        .lp-progress-focus .lp-progress-focus-panel > * {
          flex: 1;
        }

        .lp-section-title {
          font-size: 14px;
          font-weight: 700;
          color: var(--text-primary);
          text-align: left;
        }

        /* ── Daily Goal Card - Professional Minimal ── */
        .lp-daily-goal {
          background: #fff;
          border-radius: 12px;
          padding: 20px;
          border: 1px solid #e5e7eb;
        }

        .lp-daily-goal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
        }

        .lp-daily-goal-label {
          font-size: 13px;
          font-weight: 600;
          color: #111827;
        }

        .lp-daily-goal-sub {
          font-size: 12px;
          color: #6b7280;
          margin-top: 2px;
        }

        .lp-progress-ring-wrapper {
          position: relative;
          width: 56px;
          height: 56px;
          flex-shrink: 0;
        }

        .lp-progress-ring {
          width: 100%;
          height: 100%;
        }

        .lp-progress-bg {
          stroke: #e5e7eb;
        }

        .lp-progress-fill {
          stroke: #374151;
          transition: stroke-dashoffset 0.5s ease;
        }

        .lp-progress-center {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }

        .lp-progress-percent {
          font-size: 13px;
          font-weight: 700;
          color: #111827;
          line-height: 1;
        }

        .lp-progress-label {
          font-size: 8px;
          color: #9ca3af;
          text-transform: uppercase;
        }

        .lp-daily-stats {
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid #f3f4f6;
          text-align: left;
        }

        .lp-daily-stat {
          display: inline-flex;
          align-items: baseline;
          gap: 2px;
        }

        .lp-daily-stat-value {
          font-size: 24px;
          font-weight: 700;
          color: #111827;
        }

        .lp-daily-stat-unit {
          font-size: 12px;
          color: #6b7280;
        }

        /* ── Streak Card - Professional Minimal ── */
        .lp-streak-card {
          background: #fff;
          border-radius: 12px;
          padding: 16px 20px;
          border: 1px solid #e5e7eb;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .lp-streak-number {
          font-size: 28px;
          font-weight: 700;
          color: #111827;
          line-height: 1;
        }

        .lp-streak-label {
          font-size: 13px;
          color: #6b7280;
        }

        .lp-streak-badge {
          margin-left: auto;
          background: #f3f4f6;
          color: #374151;
          padding: 4px 10px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
        }

        /* ── Calendar Card - Clean Grid ── */
        .lp-calendar-card {
          background: #fff;
          border-radius: 12px;
          padding: 16px;
          border: 1px solid #e5e7eb;
        }

        .lp-calendar-header {
          margin-bottom: 12px;
        }

        .lp-calendar-title {
          font-size: 13px;
          font-weight: 600;
          color: #111827;
        }

        .lp-calendar-weekdays {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          text-align: center;
          font-size: 10px;
          font-weight: 500;
          color: #9ca3af;
          margin-bottom: 4px;
        }

        .lp-calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 2px;
        }

        .lp-calendar-day {
          text-align: center;
          padding: 6px 0;
          font-size: 11px;
          font-weight: 500;
          color: #6b7280;
          border-radius: 4px;
        }

        .lp-calendar-day.empty {
          visibility: hidden;
        }

        .lp-calendar-day:hover:not(.empty) {
          background: #f3f4f6;
        }

        .lp-calendar-day.today {
          background: #111827;
          color: #fff;
          font-weight: 600;
        }

        .lp-calendar-day.completed:not(.today) {
          background: #f3f4f6;
          color: #374151;
        }

        .lp-calendar-legend {
          display: flex;
          gap: 16px;
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px solid #f3f4f6;
        }

        .lp-legend-item {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          color: #9ca3af;
        }

        .lp-legend-dot {
          width: 8px;
          height: 8px;
          border-radius: 2px;
        }

        .lp-legend-dot.completed {
          background: #e5e7eb;
        }

        .lp-legend-dot.today {
          background: #111827;
        }

        /* ── Quick Stats - Professional Minimal ── */
        .lp-quick-stats {
          background: #fff;
          border-radius: 12px;
          padding: 16px;
          border: 1px solid #e5e7eb;
        }

        .lp-quick-stats-title {
          font-size: 13px;
          font-weight: 600;
          color: #111827;
          margin-bottom: 12px;
        }

        .lp-quick-stats-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
        }

        .lp-quick-stat {
          text-align: center;
          padding: 12px 8px;
          background: #f9fafb;
          border-radius: 8px;
        }

        .lp-quick-stat-icon {
          width: 28px;
          height: 28px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 6px;
        }

        .lp-quick-stat-icon svg {
          display: block;
        }

        .lp-icon-blue { background: #eff6ff; color: #2563eb; }
        .lp-icon-green { background: #f0fdf4; color: #059669; }
        .lp-icon-purple { background: #faf5ff; color: #7c3aed; }
        .lp-icon-orange { background: #fffbeb; color: #ea580c; }

        .lp-quick-stat-value {
          display: block;
          font-size: 18px;
          font-weight: 700;
          color: #111827;
          line-height: 1;
        }

        .lp-quick-stat-label {
          font-size: 10px;
          color: #9ca3af;
          margin-top: 2px;
        }

        /* Main Content */
        .lp-main {
          flex: 1;
          padding: 0 32px 24px;
          overflow-y: auto;
          overflow-x: hidden;
          /* Hide scrollbar but keep functionality */
          scrollbar-width: none; /* Firefox */
          -ms-overflow-style: none; /* IE/Edge */
        }

        .lp-main::-webkit-scrollbar {
          display: none; /* Chrome/Safari/Opera */
        }

        .lp-overview-stack {
          display: flex;
          flex-direction: column;
          gap: 24px;
          margin-bottom: 40px;
        }

        .lp-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0;
          background: linear-gradient(135deg, #0c2340 0%, #1a4a6e 55%, #2d8a9e 100%);
          border-radius: 20px;
          padding: 36px 40px;
          position: relative;
          overflow: hidden;
          gap: 24px;
        }

        .lp-header::before {
          content: '';
          position: absolute;
          top: -70px;
          right: -70px;
          width: 380px;
          height: 380px;
          background: radial-gradient(circle, rgba(45,138,158,0.4) 0%, transparent 70%);
          pointer-events: none;
        }

        .lp-header-text {
          position: relative;
          z-index: 1;
          flex: 1;
        }

        .lp-header-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255,255,255,0.15);
          color: rgba(255,255,255,0.9);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.6px;
          text-transform: uppercase;
          padding: 5px 12px;
          border-radius: 99px;
          border: 1px solid rgba(255,255,255,0.2);
          margin-bottom: 14px;
        }

        .lp-header .lp-title {
          color: white;
          font-size: 30px;
          line-height: 1.25;
          margin-bottom: 10px;
        }

        .lp-header .lp-subtitle {
          color: rgba(255,255,255,0.75);
          font-size: 15px;
          max-width: 520px;
        }

        .lp-header-cta {
          position: relative;
          z-index: 1;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: white;
          color: #0c2340;
          border: none;
          padding: 14px 24px;
          border-radius: 14px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.25s ease;
          white-space: nowrap;
          flex-shrink: 0;
          box-shadow: 0 4px 20px rgba(0,0,0,0.2);
        }

        .lp-header-cta:hover {
          background: #f0f9ff;
          transform: translateY(-2px);
          box-shadow: 0 8px 28px rgba(0,0,0,0.3);
        }

        .lp-section-primary {
          margin-bottom: 40px;
        }

        .lp-section-secondary {
          margin-bottom: 36px;
        }

        .lp-section-tertiary {
          margin-bottom: 28px;
        }

        .lp-section-tertiary .lp-section-heading {
          color: var(--text-secondary);
        }

        .lp-section-tertiary .lp-section-heading svg {
          color: var(--text-tertiary);
        }

        .lp-section-tertiary .lp-paths-grid {
          opacity: 0.96;
        }

        .lp-section + .lp-section-tertiary {
          margin-top: -4px;
        }

        .lp-title {
          font-size: 28px;
          font-weight: 800;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .lp-subtitle {
          font-size: 14px;
          color: var(--text-secondary);
        }

        /* Stats Grid */
        .lp-stats-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
          margin-bottom: 0;
          padding: 14px;
          background: var(--bg-secondary);
          border-radius: 18px;
          border: 1px solid var(--border-light);
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
        }

        .lp-stat-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 22px 16px 18px;
          border-radius: 12px;
          transition: all 0.22s ease;
          cursor: default;
          border-top: 3px solid var(--stat-color, #1a4a6e);
          background: var(--bg-card);
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
          position: relative;
        }

        .lp-stat-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.1);
        }

        .lp-stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 12px;
        }

        .lp-stat-value {
          font-size: 28px;
          font-weight: 800;
          color: var(--text-primary);
          line-height: 1;
          margin-bottom: 4px;
        }

        .lp-stat-label {
          font-size: 12px;
          color: var(--text-tertiary);
          text-align: center;
          font-weight: 500;
        }

        .lp-stat-progress {
          width: 100%;
          height: 4px;
          background: var(--bg-secondary);
          border-radius: 2px;
          margin-top: 10px;
          overflow: hidden;
        }

        .lp-stat-progress-fill {
          height: 100%;
          border-radius: 2px;
          transition: width 0.6s ease;
          opacity: 0.7;
        }

        /* Sections */
        .lp-section {
          margin-bottom: 40px;
        }

        .lp-section-heading {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 18px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 16px;
          padding-left: 14px;
          border-left: 3px solid var(--primary);
        }

        .lp-section-heading svg {
          color: var(--primary);
        }

        .lp-section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          gap: 12px;
        }

        .lp-section-header .lp-section-heading {
          margin-bottom: 0;
          padding-left: 14px;
        }

        .lp-view-all {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 13px;
          font-weight: 600;
          color: var(--primary);
          cursor: pointer;
          margin-left: auto;
        }

        .lp-view-all:hover {
          color: var(--primary-700);
        }

        .lp-rail-controls {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .lp-rail-btn {
          width: 32px;
          height: 32px;
          border: 1px solid var(--border-light);
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-card);
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
        }

        .lp-rail-btn:hover {
          border-color: var(--primary);
          color: var(--primary);
          transform: translateY(-1px);
        }

        /* Active Courses Grid */
        .lp-active-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
        }

        .lp-active-card {
          background: var(--bg-card);
          border-radius: 16px;
          overflow: hidden;
          border: 1px solid var(--border-light);
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .lp-active-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 18px 36px rgba(0,0,0,0.12);
          border-color: transparent;
        }

        .lp-active-card-image {
          height: 130px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .lp-active-card-image::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 55%;
          background: linear-gradient(to top, rgba(0,0,0,0.4), transparent);
          pointer-events: none;
        }

        .lp-active-card-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .lp-active-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          position: absolute;
          top: 0;
          left: 0;
        }

        .lp-active-placeholder-text {
          font-size: 36px;
          font-weight: 800;
          color: rgba(255, 255, 255, 0.9);
          text-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }

        .lp-active-badge {
          position: absolute;
          top: 8px;
          left: 8px;
          padding: 4px 8px;
          background: rgba(255,255,255,0.9);
          border-radius: 4px;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--text-primary);
        }

        .lp-pin-btn,
        .lp-path-pin {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          border: 1px solid var(--border-light);
          background: rgba(255,255,255,0.92);
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s;
        }

        .lp-pin-btn {
          position: absolute;
          top: 8px;
          right: 8px;
        }

        .lp-pin-btn.active,
        .lp-path-pin.active,
        .lp-rec-bookmark.active {
          color: #f59e0b;
          border-color: rgba(245,158,11,0.45);
          background: #fffbeb;
        }

        .lp-active-card-content {
          padding: 18px;
        }

        .lp-active-title {
          font-size: 15px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .lp-active-desc {
          font-size: 12px;
          color: var(--text-tertiary);
          margin-bottom: 12px;
          line-height: 1.4;
        }

        .lp-active-progress {
          margin-bottom: 12px;
        }

        .lp-progress-info {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          font-weight: 600;
          color: var(--text-secondary);
          margin-bottom: 6px;
        }

        .lp-progress-bar {
          height: 7px;
          background: var(--bg-secondary);
          border-radius: 4px;
          overflow: hidden;
        }

        .lp-active-progress-fill {
          height: 100%;
          border-radius: 4px;
          transition: width 0.6s ease;
        }

        .lp-course-actions-row {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr 38px;
          gap: 6px;
          align-items: stretch;
        }

        .lp-course-action {
          min-height: 36px;
          min-width: 0;
          border: 1px solid var(--border-light);
          border-radius: 8px;
          background: var(--bg-secondary);
          color: var(--text-secondary);
          font-size: 11px;
          font-weight: 650;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 0 8px;
          cursor: pointer;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          transition: all 0.18s ease;
        }

        .lp-course-action.primary {
          color: white;
          border-color: transparent;
          font-size: 12px;
          font-weight: 700;
        }

        .lp-course-action.danger {
          color: #ef4444;
          padding: 0;
        }

        .lp-course-action svg {
          width: 14px;
          height: 14px;
          flex-shrink: 0;
        }

        .lp-course-action:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
        }

        .lp-course-action.danger:hover {
          background: rgba(239,68,68,0.08);
          border-color: rgba(239,68,68,0.3);
          box-shadow: none;
        }

        /* Add Cards (dashed border, Coursera-style) */
        .lp-add-card {
          border: 2px dashed var(--border-medium);
          border-radius: 16px;
          padding: 28px 24px;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 280px;
          background: var(--bg-secondary);
        }

        .lp-top-actions {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 0;
        }

        .lp-top-actions .lp-add-card {
          min-height: 180px;
        }

        .lp-add-card:hover {
          border-color: var(--primary);
          background: var(--bg-card);
          transform: translateY(-4px);
          box-shadow: 0 12px 24px rgba(0,0,0,0.08);
        }

        .lp-add-icon {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: rgba(99,102,241,0.1);
          color: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
          transition: all 0.3s ease;
        }

        .lp-add-card:hover .lp-add-icon {
          background: var(--primary);
          color: white;
          transform: scale(1.1);
        }

        .lp-add-icon--store {
          background: rgba(16,185,129,0.1);
          color: #10b981;
        }

        .lp-add-card--store:hover .lp-add-icon--store {
          background: #10b981;
          color: white;
        }

        .lp-add-title {
          font-size: 15px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 6px;
        }

        .lp-add-desc {
          font-size: 12px;
          color: var(--text-tertiary);
          line-height: 1.5;
        }

        /* Recommended Grid */
        .lp-rec-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
        }

        .lp-rec-card {
          background: var(--bg-card);
          border-radius: 12px;
          padding: 20px;
          border: 1px solid var(--border-light);
          border-top-width: 3px;
          transition: all 0.3s ease;
          cursor: pointer;
          display: flex;
          flex-direction: column;
        }

        .lp-rec-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 16px 32px rgba(0,0,0,0.1);
          border-color: transparent;
        }

        .lp-rec-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 12px;
        }

        .lp-rec-category {
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .lp-rec-bookmark {
          background: none;
          border: none;
          color: var(--text-tertiary);
          cursor: pointer;
          padding: 4px;
        }

        .lp-rec-bookmark:hover {
          color: var(--primary);
        }

        .lp-rec-title {
          font-size: 15px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 6px;
        }

        .lp-rec-desc {
          font-size: 12px;
          color: var(--text-tertiary);
          margin-bottom: 12px;
          line-height: 1.5;
        }

        .lp-rec-meta {
          display: flex;
          gap: 16px;
          font-size: 12px;
          color: var(--text-secondary);
          margin-bottom: 16px;
        }

        .lp-rec-meta span {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .lp-rec-btn {
          width: 100%;
          padding: 10px 16px;
          background: var(--bg-secondary);
          border: 2px solid var(--border-light);
          border-radius: 8px;
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          margin-top: auto;
        }

        .lp-rec-btn:hover {
          background: var(--primary);
          border-color: var(--primary);
          color: white;
        }

        .lp-rec-btn:disabled,
        .lp-trending-btn:disabled,
        .lp-new-cta:disabled,
        .lp-popular-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
          transform: none;
          filter: none;
        }

        /* Sort Control */
        .lp-sort-control {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .lp-sort-label {
          font-size: 13px;
          color: var(--text-tertiary);
          font-weight: 500;
        }

        .lp-sort-select {
          padding: 6px 12px;
          border: 1px solid var(--border-light);
          border-radius: 8px;
          background: var(--bg-card);
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          outline: none;
          transition: all 0.2s;
        }

        .lp-sort-select:hover {
          border-color: var(--primary);
        }

        .lp-sort-select:focus {
          border-color: var(--primary);
          box-shadow: 0 0 0 3px rgba(99,102,241,0.1);
        }

        .lp-section-note {
          color: var(--text-tertiary);
          font-size: 12px;
          font-weight: 600;
          background: var(--bg-secondary);
          border: 1px solid var(--border-light);
          border-radius: 999px;
          padding: 6px 10px;
        }

        /* Category Tabs */
        .lp-category-tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 20px;
          overflow-x: auto;
          padding-bottom: 4px;
        }

        .lp-tab {
          padding: 8px 16px;
          border-radius: 99px;
          border: 1px solid var(--border-light);
          background: var(--bg-card);
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.2s;
        }

        .lp-tab:hover {
          background: var(--bg-secondary);
          border-color: var(--primary);
          color: var(--primary);
        }

        .lp-tab.active {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }

        /* Paths Grid */
        .lp-paths-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 16px;
        }

        .lp-path-card {
          background: var(--bg-card);
          border-radius: 14px;
          padding: 20px;
          border: 1px solid var(--border-light);
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .lp-path-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 14px 30px rgba(0,0,0,0.1);
          border-color: var(--border-medium);
        }

        .lp-path-header {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          margin-bottom: 16px;
        }

        .lp-path-icon {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .lp-path-info {
          flex: 1;
          min-width: 0;
        }

        .lp-path-name {
          font-size: 14px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 2px;
        }

        .lp-path-desc {
          font-size: 11px;
          color: var(--text-tertiary);
          line-height: 1.4;
        }

        .lp-path-status {
          padding: 4px 10px;
          border-radius: 99px;
          font-size: 10px;
          font-weight: 600;
          white-space: nowrap;
        }

        .lp-path-delete-days {
          padding: 4px 8px;
          border-radius: 99px;
          background: rgba(239, 68, 68, 0.1);
          color: #dc2626;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
        }

        .lp-path-progress {
          margin-bottom: 16px;
        }

        .lp-path-progress-info {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: var(--text-tertiary);
          margin-bottom: 6px;
        }

        .lp-path-progress-bar {
          height: 4px;
          background: var(--bg-secondary);
          border-radius: 2px;
          overflow: hidden;
        }

        .lp-path-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          margin-bottom: 16px;
        }

        .lp-path-stat {
          text-align: center;
          padding: 10px 8px;
          background: var(--bg-secondary);
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 3px;
          min-width: 0;
        }

        .lp-path-stat .lp-stat-value {
          display: block;
          font-size: 14px;
          font-weight: 700;
          color: var(--text-primary);
          line-height: 1.1;
          word-break: break-word;
        }

        .lp-path-stat .lp-stat-label {
          display: block;
          font-size: 10px;
          color: var(--text-tertiary);
          line-height: 1.1;
        }

        .lp-path-actions {
          display: grid;
          grid-template-columns: minmax(120px, 1fr) repeat(3, 48px);
          gap: 8px;
        }

        .lp-path-actions .btn {
          min-width: 0;
          height: 44px;
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }

        .lp-path-actions .btn-secondary {
          background: #f1f5f9;
          color: #334155;
          border: 1px solid #e2e8f0;
        }

        .lp-path-actions .btn-secondary:hover {
          background: #e2e8f0;
          color: #0f172a;
        }

        .lp-path-actions .btn-secondary svg {
          width: 17px;
          height: 17px;
          color: #334155;
          stroke-width: 2.2;
          flex-shrink: 0;
        }

        /* Create Card */
        .lp-create-card {
          border: 2px dashed var(--border-medium);
          border-radius: 12px;
          padding: 24px;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 280px;
          background: var(--bg-secondary);
        }

        .lp-create-card:hover {
          border-color: var(--primary);
          background: var(--bg-card);
          transform: translateY(-4px);
          box-shadow: 0 12px 24px rgba(0,0,0,0.08);
        }

        .lp-create-icon {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          margin-bottom: 12px;
        }

        .lp-create-card h3 {
          font-size: 15px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .lp-create-card p {
          font-size: 12px;
          color: var(--text-tertiary);
          margin-bottom: 12px;
        }

        .lp-create-link {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          color: var(--primary);
          font-weight: 600;
        }

        /* Empty State */
        .lp-empty-state {
          grid-column: 1 / -1;
          text-align: center;
          padding: 48px;
          background: var(--bg-card);
          border-radius: 12px;
          border: 1px solid var(--border-light);
          color: var(--text-tertiary);
        }

        .lp-empty-state svg {
          margin-bottom: 16px;
          color: var(--text-tertiary);
          opacity: 0.5;
        }

        .lp-empty-state h3 {
          font-size: 18px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 8px;
        }

        .lp-empty-state p {
          font-size: 14px;
          color: var(--text-tertiary);
          margin-bottom: 20px;
        }

        /* Trending Grid - Professional Style with Images */
        .lp-trending-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .lp-trending-card {
          background: var(--bg-card);
          border-radius: 16px;
          border: 1px solid var(--border-light);
          cursor: pointer;
          transition: all 0.3s ease;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        .lp-trending-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 20px 40px rgba(0,0,0,0.12);
          border-color: transparent;
        }

        .lp-trending-image {
          position: relative;
          height: 160px;
          overflow: hidden;
        }

        .lp-trending-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }

        .lp-trending-card:hover .lp-trending-image img {
          transform: scale(1.05);
        }

        .lp-trending-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: none;
        }

        .lp-trending-category-badge {
          position: absolute;
          bottom: 12px;
          left: 12px;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 99px;
          color: white;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .lp-trending-trend-badge {
          position: absolute;
          top: 12px;
          right: 12px;
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 5px 10px;
          border-radius: 99px;
          background: rgba(0,0,0,0.6);
          backdrop-filter: blur(4px);
          color: white;
          font-size: 9px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .lp-trending-card-body {
          padding: 20px;
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        .lp-trending-title {
          font-size: 16px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 8px;
          line-height: 1.4;
        }

        .lp-trending-desc {
          font-size: 13px;
          color: var(--text-tertiary);
          margin-bottom: 16px;
          line-height: 1.5;
          flex: 1;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .lp-trending-meta {
          display: flex;
          gap: 16px;
          font-size: 12px;
          color: var(--text-secondary);
          margin-bottom: 16px;
          padding-bottom: 16px;
          border-bottom: 1px solid var(--border-light);
        }

        .lp-trending-meta span {
          display: flex;
          align-items: center;
          gap: 5px;
          font-weight: 500;
        }

        .lp-trending-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 10px 20px;
          border: none;
          border-radius: 8px;
          color: white;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          width: 100%;
        }

        .lp-trending-btn:hover {
          filter: brightness(1.1);
          transform: translateY(-1px);
        }

        /* New Grid - Clean Professional Style with Images */
        .lp-new-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }

        .lp-new-card {
          background: var(--bg-card);
          border-radius: 12px;
          border: 1px solid var(--border-light);
          overflow: hidden;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          flex-direction: column;
        }

        .lp-new-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 24px rgba(0,0,0,0.08);
          border-color: var(--primary);
        }

        .lp-new-card-image {
          position: relative;
          height: 120px;
          overflow: hidden;
        }

        .lp-new-card-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }

        .lp-new-card:hover .lp-new-card-image img {
          transform: scale(1.05);
        }

        .lp-new-card-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: none;
        }

        .lp-new-badge {
          position: absolute;
          top: 8px;
          right: 8px;
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          border-radius: 4px;
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          font-size: 9px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .lp-new-card-body {
          padding: 16px;
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        .lp-new-category-row {
          margin-bottom: 8px;
        }

        .lp-new-category {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 8px;
          border-radius: 99px;
          font-size: 9px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .lp-new-title {
          font-size: 13px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 6px;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .lp-new-desc {
          font-size: 11px;
          color: var(--text-tertiary);
          margin-bottom: 12px;
          line-height: 1.5;
          flex: 1;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .lp-new-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-top: 12px;
          border-top: 1px solid var(--border-light);
        }

        .lp-new-meta {
          display: flex;
          gap: 10px;
          font-size: 11px;
          color: var(--text-secondary);
        }

        .lp-new-meta span {
          display: flex;
          align-items: center;
          gap: 3px;
        }

        .lp-new-cta {
          display: flex;
          align-items: center;
          gap: 2px;
          font-size: 11px;
          font-weight: 600;
          color: var(--primary);
          background: transparent;
          border: none;
          padding: 0;
          cursor: pointer;
        }

        /* Popular Grid - Professional Card Style with Images */
        .lp-popular-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 20px;
        }

        .lp-popular-card {
          background: var(--bg-card);
          border-radius: 16px;
          border: 1px solid var(--border-light);
          overflow: hidden;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .lp-popular-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 16px 32px rgba(0,0,0,0.1);
          border-color: transparent;
        }

        .lp-popular-card-image {
          position: relative;
          height: 140px;
          overflow: hidden;
        }

        .lp-popular-card-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }

        .lp-popular-card:hover .lp-popular-card-image img {
          transform: scale(1.05);
        }

        .lp-popular-card-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(to top, rgba(0,0,0,0.5) 0%, transparent 60%);
          pointer-events: none;
        }

        .lp-popular-status-badge {
          position: absolute;
          top: 10px;
          left: 10px;
          padding: 4px 10px;
          border-radius: 99px;
          font-size: 10px;
          font-weight: 600;
        }

        .lp-popular-icon-overlay {
          position: absolute;
          bottom: -16px;
          right: 12px;
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          border: 3px solid var(--bg-card);
        }

        .lp-popular-card-body {
          padding: 20px;
          padding-top: 24px;
        }

        .lp-popular-title {
          font-size: 15px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 6px;
          line-height: 1.4;
          padding-right: 40px;
        }

        .lp-popular-desc {
          font-size: 12px;
          color: var(--text-tertiary);
          margin-bottom: 12px;
          line-height: 1.5;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .lp-popular-progress {
          margin-bottom: 12px;
        }

        .lp-popular-progress-info {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: var(--text-tertiary);
          margin-bottom: 6px;
        }

        .lp-popular-progress-bar {
          height: 6px;
          background: var(--bg-secondary);
          border-radius: 3px;
          overflow: hidden;
        }

        .lp-popular-progress-fill {
          height: 100%;
          border-radius: 3px;
          transition: width 0.3s ease;
        }

        .lp-popular-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .lp-popular-stats {
          display: flex;
          gap: 12px;
          font-size: 11px;
          color: var(--text-tertiary);
        }

        .lp-popular-stats span {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .lp-popular-btn {
          padding: 8px 16px;
          border: none;
          border-radius: 8px;
          color: white;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .lp-popular-btn:hover {
          filter: brightness(1.1);
        }

        .lp-card-rail {
          display: flex !important;
          grid-template-columns: none !important;
          gap: 16px;
          overflow-x: auto;
          overflow-y: visible;
          scroll-behavior: smooth;
          scroll-snap-type: x mandatory;
          padding: 2px 2px 12px;
          scrollbar-width: none;
        }

        .lp-card-rail::-webkit-scrollbar {
          display: none;
        }

        .lp-card-rail > * {
          scroll-snap-align: start;
          flex-shrink: 0;
        }

        .lp-active-grid.lp-card-rail > * {
          flex-basis: 300px;
        }

        .lp-rec-grid.lp-card-rail > * {
          flex-basis: 280px;
        }

        .lp-trending-grid.lp-card-rail > * {
          flex-basis: 340px;
        }

        .lp-new-grid.lp-card-rail > * {
          flex-basis: 270px;
        }

        .lp-popular-grid.lp-card-rail > * {
          flex-basis: 300px;
        }

        /* Create New Card - Dashed Professional */
        .lp-create-new-card {
          background: var(--bg-secondary);
          border: 2px dashed var(--border-medium);
          border-radius: 16px;
          padding: 32px 24px;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          min-height: 300px;
        }

        .lp-create-new-card:hover {
          border-color: var(--primary);
          background: var(--bg-card);
          transform: translateY(-4px);
          box-shadow: 0 12px 24px rgba(0,0,0,0.08);
        }

        .lp-create-new-icon {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          margin-bottom: 16px;
          transition: all 0.3s ease;
        }

        .lp-create-new-card:hover .lp-create-new-icon {
          transform: scale(1.1);
        }

        .lp-create-new-card h3 {
          font-size: 15px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 6px;
        }

        .lp-create-new-card p {
          font-size: 12px;
          color: var(--text-tertiary);
          margin-bottom: 12px;
        }

        .lp-create-new-cta {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          font-weight: 600;
          color: var(--primary);
        }

        /* Responsive */
        @media (max-width: 1200px) {
          .lp-stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .lp-trending-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .lp-new-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        /* Quick Actions */
        .lp-quick-actions {
          display: flex;
          align-items: center;
          background: var(--bg-card);
          border-radius: 12px;
          border: 1px solid var(--border-light);
          padding: 20px 24px;
          margin-bottom: 32px;
          gap: 8px;
        }

        .lp-quick-action-item {
          display: flex;
          align-items: center;
          gap: 16px;
          flex: 1;
          cursor: pointer;
          padding: 8px 12px;
          border-radius: 8px;
          transition: all 0.2s;
        }

        .lp-quick-action-item:hover {
          background: var(--bg-secondary);
        }

        .lp-quick-action-icon {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .lp-quick-action-item h4 {
          font-size: 14px;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 2px;
        }

        .lp-quick-action-item p {
          font-size: 11px;
          color: var(--text-tertiary);
        }

        .lp-quick-action-divider {
          width: 1px;
          height: 48px;
          background: var(--border-light);
          flex-shrink: 0;
        }

        /* Responsive */
        @media (max-width: 1200px) {
          .lp-stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .lp-featured-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 1024px) {
          .lp-layout {
            flex-direction: column;
          }

          .lp-sidebar {
            width: 100%;
            height: auto;
            position: static;
            flex-direction: row;
            flex-wrap: wrap;
            border-right: none;
            border-bottom: 1px solid var(--border-light);
            padding: 16px;
            gap: 16px;
          }

          .lp-daily-goal {
            text-align: left;
            padding-bottom: 0;
            border-bottom: none;
            display: flex;
            align-items: center;
            gap: 16px;
          }

          .lp-progress-ring-container {
            width: 80px;
            height: 80px;
            margin: 0;
          }

          .lp-calendar {
            width: 100%;
          }

          .lp-streak {
            width: 100%;
          }

          .lp-stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 768px) {
          .lp-main {
            padding: 0 16px;
          }

          .lp-header {
            flex-direction: column;
            gap: 16px;
          }

          .lp-header .btn {
            width: 100%;
          }

          .lp-stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .lp-trending-grid {
            grid-template-columns: 1fr;
          }

          .lp-new-grid {
            grid-template-columns: 1fr;
          }

          .lp-popular-grid {
            grid-template-columns: 1fr;
          }

          .lp-active-grid,
          .lp-rec-grid,
          .lp-paths-grid {
            grid-template-columns: 1fr;
          }

          .lp-quick-actions {
            flex-direction: column;
            gap: 12px;
          }

          .lp-quick-action-divider {
            width: 100%;
            height: 1px;
          }

          .lp-section-header {
            flex-direction: column;
            gap: 12px;
            align-items: flex-start;
          }
        }
      `}</style>
    </>
  );
}
