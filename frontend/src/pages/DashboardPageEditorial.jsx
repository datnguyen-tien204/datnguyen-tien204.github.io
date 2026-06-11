import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  Clock,
  Flame,
  HelpCircle,
  MessageSquare,
  MoreHorizontal,
  Notifications,
  Search,
  Star,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  getDashboardSummary,
} from '../services/api';
import { useAuth } from '../contexts/authContext';
import AppShell from '../components/PlainShell';

// ─── Spider Chart ─────────────────────────────────────────────────────────────
function SpiderChart({ data }) {
  const skills = data.length > 0 ? data : [{ label: 'No data', value: 0 }];
  const maxValue = 100;
  const cx = 120, cy = 120, r = 100;
  const n = skills.length;
  const levels = [1, 0.75, 0.5, 0.25];
  const angleStep = (2 * Math.PI) / n;
  const startAngle = -Math.PI / 2;

  const getPoint = (value, i) => {
    const angle = startAngle + i * angleStep;
    const dist = (value / maxValue) * r;
    return {
      x: cx + dist * Math.cos(angle),
      y: cy + dist * Math.sin(angle),
    };
  };

  const getLabelPoint = (i) => {
    const angle = startAngle + i * angleStep;
    const dist = r + 16;
    return {
      x: cx + dist * Math.cos(angle),
      y: cy + dist * Math.sin(angle),
    };
  };

  const dataPoints = skills.map((s, i) => getPoint(s.value, i));
  const polygonPoints = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');

  const gridPolygons = levels.map((level) => {
    const pts = skills.map((_, i) => {
      const angle = startAngle + i * angleStep;
      const dist = level * r;
      return `${cx + dist * Math.cos(angle)},${cy + dist * Math.sin(angle)}`;
    }).join(' ');
    return pts;
  });

  const axes = skills.map((_, i) => {
    const angle = startAngle + i * angleStep;
    const end = { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    return `M${cx},${cy}L${end.x},${end.y}`;
  });

  const labelAnchors = skills.map((_, i) => {
    const angle = startAngle + i * angleStep;
    if (Math.abs(Math.cos(angle)) < 0.1) return 'middle';
    return Math.cos(angle) > 0 ? 'start' : 'end';
  });

  return (
    <div className="bg-surface border border-border-subtle rounded-xl p-6 flex flex-col hover:shadow-md transition-shadow">
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-subhead text-[20px] text-text-primary">Skill Proficiency</h3>
        <button className="text-text-secondary hover:text-primary transition-colors">
          <MoreHorizontal size={20} />
        </button>
      </div>
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-[300px]">
          <svg viewBox="0 0 240 240" className="w-full">
            {gridPolygons.map((pts, i) => (
              <polygon key={i} points={pts} fill="none" stroke="#E8EDF3" strokeWidth="1" />
            ))}
            {axes.map((d, i) => (
              <path key={i} d={d} stroke="#E8EDF3" strokeWidth="1" fill="none" />
            ))}
            {data.length > 0 && (
              <polygon
                points={polygonPoints}
                fill="#3B6EA5"
                fillOpacity="0.15"
                stroke="#3B6EA5"
                strokeWidth="2"
              />
            )}
            {dataPoints.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r="3" fill="#3B6EA5" />
            ))}
            {skills.map((s, i) => {
              const lp = getLabelPoint(i);
              const anchor = labelAnchors[i];
              return (
                <text
                  key={i}
                  x={lp.x}
                  y={lp.y}
                  textAnchor={anchor}
                  dominantBaseline="middle"
                  style={{
                    fontFamily: 'Manrope, sans-serif',
                    fontSize: '11px',
                    fill: '#6B7280',
                    fontWeight: 600,
                    letterSpacing: '0.05em',
                  }}
                >
                  {s.label}
                </text>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}

// ─── Bar Chart ────────────────────────────────────────────────────────────────
function BarChart({ data }) {
  const maxValue = Math.max(...data.map((d) => d.value), 1);
  const todayIndex = data.findIndex((d) => d.isToday);

  return (
    <div className="bg-surface border border-border-subtle rounded-xl p-6 flex flex-col hover:shadow-md transition-shadow">
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-subhead text-[20px] text-text-primary">Learning Activity</h3>
        <button className="text-text-secondary hover:text-primary transition-colors">
          <MoreHorizontal size={20} />
        </button>
      </div>
      <div className="relative flex items-end justify-between gap-2 mt-4" style={{ minHeight: '160px' }}>
        {/* Y-axis labels */}
        <div
          className="flex flex-col justify-between text-caption text-text-secondary pr-3 border-r"
          style={{ height: '100%', position: 'absolute', left: 0, top: 0, bottom: '8px' }}
        >
          {[4, 3, 2, 1, 0].map((v) => (
            <span key={v} className="font-caption text-[12px] leading-none">
              {v === 0 ? '0' : `${v}h`}
            </span>
          ))}
        </div>

        {/* Bars */}
        <div
          className="flex-1 flex items-end justify-around h-full border-b pb-2 relative"
          style={{ marginLeft: '40px' }}
        >
          {[1, 0.75, 0.5, 0.25].map((level, i) => (
            <div
              key={i}
              className="absolute w-full border-t border-dashed z-0 opacity-40"
              style={{ top: `${(1 - level) * 100}%`, borderColor: '#E8E8EC' }}
            />
          ))}
          {data.map((d, i) => {
            const heightPct = (d.value / maxValue) * 100;
            const isToday = i === todayIndex;
            return (
              <div key={i} className="flex flex-col items-center gap-2 z-10 w-full group">
                <div
                  className={`w-full max-w-[32px] rounded-t-sm transition-colors ${
                    isToday
                      ? 'bg-primary shadow-[0_0_12px_rgba(59,110,165,0.24)]'
                      : 'bg-primary-fixed-dim group-hover:bg-primary'
                  }`}
                  style={{ height: `${heightPct}%`, minHeight: '4px' }}
                />
                <span
                  className={`font-caption text-[12px] ${
                    isToday ? 'text-text-primary font-bold' : 'text-text-secondary'
                  }`}
                >
                  {d.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ children }) {
  return (
    <div className="border border-dashed border-border-subtle rounded-xl p-6 text-center text-text-secondary bg-surface-container/40">
      {children}
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, iconBg, iconColor, label, value, sub, subColor = 'text-text-secondary' }) {
  return (
    <div
      className="bg-surface border border-border-subtle rounded-xl p-6 hover:-translate-y-[2px] transition-transform duration-200 shadow-sm hover:shadow-md"
    >
      <div className="flex items-center gap-4 mb-4">
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center"
          style={{ background: iconBg, color: iconColor }}
        >
          <Icon size={20} />
        </div>
        <div>
          <p className="font-overline text-[11px] text-text-secondary uppercase tracking-wide">{label}</p>
          <h3 className="font-subhead text-[24px] text-text-primary" style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}>
            {value}
          </h3>
        </div>
      </div>
      <div className={`flex items-center gap-2 text-small text-[13px] ${subColor}`}>
        <TrendingUp size={14} />
        <span>{sub}</span>
      </div>
    </div>
  );
}

// ─── Feedback Card ─────────────────────────────────────────────────────────────
function FeedbackCard({ feedback }) {
  const iconMap = {
    Sarah: <MessageSquare size={18} />,
    David: <Brain size={18} />,
    Elena: <Star size={18} />,
  };

  const scoreColor =
    feedback.score >= 8.5
      ? 'badge badge-technical'
      : feedback.score >= 7
      ? 'badge badge-communication'
      : 'badge badge-error';

  return (
    <div className="bg-surface border border-border-subtle rounded-xl p-6 hover:-translate-y-[2px] transition-all duration-200 shadow-sm hover:shadow-md flex flex-col h-full group">
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center text-primary border border-primary-fixed-dim">
            {iconMap[feedback.interviewer] || <Brain size={18} />}
          </div>
          <div>
            <h4 className="font-body text-[15px] font-semibold text-text-primary">
              {feedback.interviewer} (AI)
            </h4>
            <p className="font-caption text-[12px] text-text-secondary">{feedback.role}</p>
          </div>
        </div>
        <div className={`${scoreColor}`}>
          {feedback.score}
        </div>
      </div>
      <p className="font-body text-[15px] text-text-secondary italic flex-1 mb-4 leading-relaxed">
        &ldquo;{feedback.summary}&rdquo;
      </p>
      <div className="mt-auto border-t border-border-subtle pt-4 flex justify-between items-center">
        <span className="font-caption text-[12px] text-text-secondary">{feedback.time}</span>
        <button className="font-caption text-primary font-semibold group-hover:underline">
          Details
        </button>
      </div>
    </div>
  );
}

// ─── Session Item ─────────────────────────────────────────────────────────────
function SessionItem({ session }) {
  const isToday = session.day === 'Today';
  return (
    <div className="flex gap-4 p-3 rounded-lg border border-border-subtle hover:border-primary transition-colors cursor-pointer group">
      <div
        className={`flex flex-col items-center justify-center rounded-md w-12 h-12 shrink-0 ${
          isToday
            ? 'bg-white border border-border-subtle'
            : 'bg-surface-container border border-border-subtle'
        }`}
      >
        <span
          className={`font-overline text-[11px] uppercase ${
            isToday ? 'text-error' : 'text-text-secondary'
          }`}
        >
          {session.day}
        </span>
        <span className="font-subhead text-[18px] text-text-primary" style={{ fontFamily: 'Manrope, sans-serif' }}>
          {session.date}
        </span>
      </div>
      <div className="flex flex-col justify-center">
        <h4 className="font-body font-semibold text-text-primary group-hover:text-primary transition-colors">
          {session.title}
        </h4>
        <p className="font-caption text-[12px] text-text-secondary flex items-center gap-1 mt-1">
          <Clock size={12} />
          {session.time} ({session.duration})
        </p>
      </div>
    </div>
  );
}

// ─── Course Card ──────────────────────────────────────────────────────────────
function CourseCard({ course }) {
  return (
    <div className="bg-surface border border-border-subtle rounded-xl overflow-hidden hover:-translate-y-[2px] transition-all duration-200 shadow-sm hover:shadow-md flex flex-col">
      <div className="h-32 w-full relative">
        {course.image ? (
          <img
            src={course.image}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="thumbnail-placeholder w-full h-full" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <span
          className="absolute bottom-3 left-4 text-white font-overline text-[11px] px-2 py-1 rounded"
          style={{ background: course.badgeColor || 'var(--primary)' }}
        >
          {course.level}
        </span>
      </div>
      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-body font-semibold text-[18px] text-text-primary mb-2">{course.title}</h3>
        <p className="font-caption text-[12px] text-text-secondary mb-4 line-clamp-2 leading-relaxed">
          {course.description}
        </p>
        <div className="mt-auto flex items-center justify-between">
          <div className="flex -space-x-2">
            <div className="w-6 h-6 rounded-full bg-surface-container border-2 border-surface flex items-center justify-center text-[10px] font-bold text-text-secondary">
              {course.enrolledCount}
            </div>
          </div>
          <span className="font-caption text-[12px] text-primary font-semibold flex items-center gap-1 cursor-pointer">
            Start <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </div>
  );
}

const EMPTY_WEEKLY_BARS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
  day,
  value: 0,
  isToday: day === new Date().toLocaleDateString('en-US', { weekday: 'short' }),
}));

function normalizeActivity(items = []) {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'short' });
  const values = items.map((item) => ({
    day: item.day || item.name || '',
    value: Number(item.value ?? item.hours ?? 0),
    isToday: (item.day || item.name) === today,
  })).filter((item) => item.day);
  return values.length > 0 ? values : EMPTY_WEEKLY_BARS;
}

function normalizeSkills(items = []) {
  return items.map((item) => ({
    label: item.label || item.subject || item.dimension || 'Skill',
    value: Math.min(100, Number(item.value ?? item.A ?? item.user_score ?? 0) * (Number(item.fullMark) === 10 ? 10 : 1)),
  })).filter((item) => item.label && Number.isFinite(item.value));
}

function normalizeSession(item) {
  const dt = new Date(item.time || item.scheduled_at || Date.now());
  const isValid = !Number.isNaN(dt.getTime());
  const today = new Date();
  const isToday = isValid && dt.toDateString() === today.toDateString();
  return {
    ...item,
    day: isToday ? 'Today' : isValid ? dt.toLocaleDateString('en-US', { weekday: 'short' }) : '',
    date: isValid ? String(dt.getDate()).padStart(2, '0') : '',
    time: isValid ? dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '',
    duration: item.duration || `${item.duration_minutes || 45}m`,
    title: item.title || item.target_role || 'Interview Practice',
  };
}

// ─── Dashboard Page ──────────────────────────────────────────────────────────
export default function DashboardPageEditorial() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [weeklyData, setWeeklyData] = useState(EMPTY_WEEKLY_BARS);
  const [skillData, setSkillData] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getDashboardSummary();
        setDashboard(data);
        setWeeklyData(normalizeActivity(data?.learning_activity || []));
        setSkillData(normalizeSkills(data?.skill_proficiency || []));
        setFeedback(Array.isArray(data?.recent_feedback) ? data.recent_feedback : []);
        setSessions((data?.upcoming_sessions || []).map(normalizeSession));
        setCourses(Array.isArray(data?.recommended_courses) ? data.recommended_courses : []);
      } catch (error) {
        console.error('Dashboard load failed:', error);
      }
    };
    load();
  }, []);

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  const userName = user?.full_name?.split(' ').slice(-1)[0] || 'there';
  const avgScore = Number(dashboard?.avg_score || 0).toFixed(1);
  const practiceTime = dashboard?.practice_time?.total || '0h 0m';
  const weeklyHours = dashboard?.practice_time?.this_week || '+0h this week';
  const streakCount = dashboard?.streak?.count ?? 0;
  const streakSub = dashboard?.streak?.is_best ? 'Personal best!' : 'Keep building momentum';
  const nextSessionCopy = sessions[0]
    ? `Your next interview practice is scheduled ${sessions[0].time ? `at ${sessions[0].time}` : 'soon'}. Keep up the momentum!`
    : 'No upcoming practice scheduled yet. Add one when you are ready.';

  return (
    <AppShell active="dashboard">
      {/* ── Top Header ── */}
      <div
        className="sticky top-0 z-50 border-b border-border-subtle flex justify-between items-center px-6"
        style={{
          height: '56px',
          background: 'rgba(255,255,255,0.8)',
          backdropFilter: 'blur(12px)',
        }}
      >
        {/* Search */}
        <div className="flex items-center flex-1">
          <div className="relative max-w-md w-full hidden sm:block">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              className="w-full bg-surface-container rounded-xl pl-10 pr-16 py-2 border-none focus:ring-2 focus:ring-primary/20 font-body text-[15px] text-text-primary placeholder:text-text-secondary transition-all"
              placeholder="Search..."
              type="text"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <kbd className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-surface border border-border-subtle text-text-secondary">
                ⌘
              </kbd>
              <kbd className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-surface border border-border-subtle text-text-secondary">
                K
              </kbd>
            </div>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-4">
          <button className="text-text-secondary hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors p-2 rounded-full relative">
            <Notifications size={20} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full" />
          </button>
          <button className="text-text-secondary hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors p-2 rounded-full">
            <HelpCircle size={20} />
          </button>
          <img
            alt="User avatar"
            src={user?.avatar_url || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'}
            className="w-8 h-8 rounded-full border border-border-subtle cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all object-cover bg-slate-100"
          />
        </div>
      </div>

      {/* ── Page Content ── */}
      <main className="px-6 py-6 max-w-[1280px] mx-auto space-y-8 pb-24">

        {/* Welcome */}
        <section className="space-y-1">
          <h1
            className="text-[32px] text-text-primary"
            style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em', lineHeight: 1.2 }}
          >
            {greeting}, {userName}
          </h1>
          <p className="font-body text-[15px] text-text-secondary">
            {nextSessionCopy}
          </p>
        </section>

        {/* Stats: Streak, Practice Time, Avg Score */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            icon={Flame}
            iconBg="#FFF7ED"
            iconColor="#EA580C"
            label="Current Streak"
            value={`${streakCount} Days`}
            sub={streakSub}
            subColor="text-success"
          />
          <StatCard
            icon={Clock}
            iconBg="#EFF6FF"
            iconColor="#1E40AF"
            label="Practice Time"
            value={practiceTime}
            sub={weeklyHours}
          />
          <StatCard
            icon={Star}
            iconBg="#ECFDF5"
            iconColor="#065F46"
            label="Avg. Score"
            value={`${avgScore}/10`}
            sub="Based on completed reports"
            subColor="text-text-secondary"
          />
        </section>

        {/* Analytics Row: Bar Chart + Spider Chart */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarChart data={weeklyData} />
          <SpiderChart data={skillData} />
        </section>

        {/* Recent Feedback */}
        <section className="space-y-6">
          <div className="flex justify-between items-end">
            <div>
              <h2
                className="text-[24px] text-text-primary"
                style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em', fontWeight: 600 }}
              >
                Recent Feedback
              </h2>
              <p className="font-body text-[15px] text-text-secondary">
                Insights from your latest mock interviews
              </p>
            </div>
            <a
              className="font-body text-[13px] text-primary hover:text-primary-hover font-semibold transition-colors flex items-center gap-1"
              href="#"
            >
              View All <ArrowRight size={14} />
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {feedback.length > 0 ? feedback.slice(0, 3).map((f) => (
              <FeedbackCard key={f.id || f.date} feedback={f} />
            )) : (
              <div className="md:col-span-3">
                <EmptyState>Complete an interview to see real feedback here.</EmptyState>
              </div>
            )}
          </div>
        </section>

        {/* Bento: Upcoming Sessions (1 col) + Recommended Paths (2 cols) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Upcoming Sessions */}
          <div className="lg:col-span-1 bg-surface border border-border-subtle rounded-xl p-6 flex flex-col">
            <h2
              className="text-[20px] text-text-primary mb-6"
              style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em', fontWeight: 600 }}
            >
              Upcoming Sessions
            </h2>
            <div className="flex flex-col gap-4 flex-1">
              {sessions.length > 0 ? sessions.map((s) => (
                <SessionItem key={s.id || s.time} session={s} />
              )) : (
                <EmptyState>No upcoming sessions.</EmptyState>
              )}
            </div>
            <button
              className="mt-6 w-full py-2 px-4 border border-border-subtle rounded-lg font-body font-semibold text-text-primary hover:bg-surface-container transition-colors flex items-center justify-center gap-2"
              onClick={() => navigate('/setup')}
            >
              <Zap size={16} />
              Schedule New
            </button>
          </div>

          {/* Recommended Paths */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="flex justify-between items-end">
              <h2
                className="text-[20px] text-text-primary"
                style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em', fontWeight: 600 }}
              >
                Recommended Paths
              </h2>
              <a
                className="font-body text-[13px] text-primary hover:text-primary-hover font-semibold transition-colors"
                href="#"
              >
                Browse Catalog
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
              {courses.length > 0 ? courses.slice(0, 2).map((c) => (
                <CourseCard key={c.course_id || c.id || c.title} course={c} />
              )) : (
                <div className="md:col-span-2">
                  <EmptyState>Publish courses to populate recommendations.</EmptyState>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
