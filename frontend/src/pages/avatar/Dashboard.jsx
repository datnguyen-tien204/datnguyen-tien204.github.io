import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';

const STATUS_TONE = {
  positive: 'bg-[color:color-mix(in_oklab,var(--mist)_28%,white)] text-primary border-primary/15',
  pending: 'bg-[color:color-mix(in_oklab,var(--mist)_18%,white)] text-text-secondary border-border-subtle',
  warning: 'bg-[color:color-mix(in_oklab,var(--warning)_16%,white)] text-[color:var(--warning)] border-[color:color-mix(in_oklab,var(--warning)_24%,white)]',
  danger: 'bg-[color:color-mix(in_oklab,var(--error)_12%,white)] text-[color:var(--error)] border-[color:color-mix(in_oklab,var(--error)_20%,white)]',
  neutral: 'bg-surface-container text-text-secondary border-border-subtle',
};

function getScoreTone(score) {
  return Number(score) >= 8 ? STATUS_TONE.positive : STATUS_TONE.warning;
}

function getServiceTone(type) {
  if (['gmail', 'groq_gmail', 'outlook'].includes(type)) return STATUS_TONE.danger;
  if (['google_calendar', 'groq_googlecalendar'].includes(type)) return STATUS_TONE.positive;
  if (type === 'github') return STATUS_TONE.neutral;
  return STATUS_TONE.pending;
}

function getEmailTone(type) {
  if (type === 'interview') return STATUS_TONE.positive;
  if (type === 'rejected') return STATUS_TONE.danger;
  if (type === 'applied') return STATUS_TONE.pending;
  return STATUS_TONE.warning;
}

import { GripVertical, History, Plus, Zap } from 'lucide-react';
import { authMe } from '../../services/api';
import { getDashboardGmailMessage, getDashboardSessionHistory, getDashboardSummary, scheduleDashboardSession } from '../../services/dashboard/api_dashboard';
import { useRegisterTour } from '../../contexts/tourContext.jsx';

const DASHBOARD_TOUR_STEPS = [
  {
    selector: '[data-tour="dashboard-greeting"]',
    title: 'Trang tổng quan của bạn',
    description: 'Chào mừng! Đây là nơi bạn theo dõi tiến độ và quản lý lịch luyện tập phỏng vấn.',
    placement: 'bottom',
  },
  {
    selector: '[data-tour="block-stats"]',
    title: 'Thống kê cá nhân',
    description: 'Xem tổng số phỏng vấn đã luyện, điểm trung bình và các chỉ số hiệu suất của bạn.',
    placement: 'bottom',
  },
  {
    selector: '[data-tour="block-analytics"]',
    title: 'Phân tích tiến trình',
    description: 'Biểu đồ thể hiện sự cải thiện theo thời gian — điểm mạnh, điểm yếu và xu hướng.',
    placement: 'bottom',
  },
  {
    selector: '[data-tour="block-left_right"]',
    title: 'Lịch sử & lịch sắp tới',
    description: 'Xem lại các buổi phỏng vấn đã qua và lên lịch buổi tiếp theo với Google Calendar.',
    placement: 'bottom',
  },
  {
    selector: '[data-tour="block-feedback"]',
    title: 'Phản hồi AI',
    description: 'AI phân tích câu trả lời của bạn và đưa ra phản hồi chi tiết để cải thiện từng kỹ năng.',
    placement: 'bottom',
  },
  {
    selector: '[data-tour="block-bottom"]',
    title: 'Email & ứng tuyển',
    description: 'Tích hợp Gmail để theo dõi email phỏng vấn và trạng thái ứng tuyển của bạn.',
    placement: 'bottom',
  },
];

function timeAgo(dateStr) {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return "vừa xong";
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + " năm trước";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + " tháng trước";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + " ngày trước";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + " giờ trước";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + " phút trước";
  return Math.floor(seconds) + " giây trước";
}

function timeUntil(dateStr) {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const seconds = Math.floor((date - new Date()) / 1000);
  if (seconds <= 0) return 'now';
  if (seconds < 3600) return `in ${Math.max(1, Math.floor(seconds / 60))} minutes`;
  if (seconds < 86400) return `in ${Math.floor(seconds / 3600)} hours`;
  return `in ${Math.floor(seconds / 86400)} days`;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function cleanEmailText(value) {
  return String(value || '')
    .replace(/[\u200B-\u200D\uFEFF\u061C\u180E]/g, '')
    .replace(/\u034F/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function renderEmailText(value) {
  const text = cleanEmailText(value);
  if (!text) return <p className="text-sm text-text-secondary">Không có nội dung email.</p>;

  const urlRe = /(https?:\/\/[^\s)]+|www\.[^\s)]+)/g;
  const isUrl = (part) => /^(https?:\/\/[^\s)]+|www\.[^\s)]+)$/.test(part);
  return text.split(/\n{2,}/).map((paragraph, index) => {
    const line = paragraph.trim();
    if (!line) return null;
    const parts = line.split(urlRe);
    return (
      <p key={index} className="text-sm leading-7 text-text-primary whitespace-pre-wrap">
        {parts.map((part, partIndex) => {
          if (!isUrl(part)) return <span key={partIndex}>{part}</span>;
          const href = part.startsWith('http') ? part : `https://${part}`;
          return (
            <a key={partIndex} href={href} target="_blank" rel="noreferrer" className="text-primary font-semibold hover:underline break-all">
              {part}
            </a>
          );
        })}
      </p>
    );
  });
}

/* ── Section definitions (each maps to one draggable block) ── */
const DEFAULT_BLOCKS = [
  { id: 'stats', label: 'Stats Cards' },
  { id: 'analytics', label: 'Analytics Charts' },
  { id: 'feedback', label: 'Recent Feedback' },
  { id: 'left_right', label: 'MCP & Emails' },
  { id: 'bottom', label: 'Timeline & Sessions' },
];

const STORAGE_KEY = 'dashboard_blocks_v1';

/* ── Drag handle ── */
function DragHandle({ blockId }) {
  const { attributes, listeners, setNodeRef } = useSortable({ id: blockId });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className="absolute top-3 left-3 z-20 p-1.5 rounded-lg bg-surface border border-border-subtle opacity-0 group-hover:opacity-100 transition-all text-text-secondary cursor-grab active:cursor-grabbing shadow-sm"
      title="Kéo để di chuyển"
    >
      <GripVertical size={14} />
    </div>
  );
}

/* ── Section visibility modal ── */
function SectionConfigModal({ blocks, activeIds, onToggle, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-surface border border-border-subtle rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-border-subtle">
          <div>
            <h2 className="font-subhead text-[20px] text-text-primary" style={{ letterSpacing: '-0.02em' }}>
              Tuỳ chỉnh Dashboard
            </h2>
            <p className="text-[13px] text-text-secondary mt-0.5">Chọn các khối hiển thị</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-surface-container transition-colors text-text-secondary">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="p-5 flex flex-col gap-2 max-h-[60vh] overflow-y-auto">
          {blocks.map((b) => {
            const isActive = activeIds.includes(b.id);
            return (
              <div
                key={b.id}
                onClick={() => onToggle(b.id)}
                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${isActive ? 'border-primary bg-primary/5 text-text-primary' : 'border-border-subtle bg-surface-container-low text-text-secondary hover:border-primary/50'
                  }`}
              >
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all shrink-0 ${isActive ? 'bg-primary border-primary' : 'border-border-subtle'}`}>
                  {isActive && (
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M2 5l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span className="text-[14px] font-medium">{b.label}</span>
              </div>
            );
          })}
        </div>
        <div className="p-5 border-t border-border-subtle flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-border-subtle text-[14px] font-semibold text-text-primary hover:bg-surface-container transition-colors">Đóng</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   BLOCK RENDERERS
   ═══════════════════════════════════════════ */

/* BLOCK 1: Stats Cards (3-column grid) */
function BlockStats({ streak, practice_time, avg_score }) {
  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-surface border border-border-subtle rounded-xl p-6 hover:-translate-y-[2px] transition-transform duration-200 shadow-sm hover:shadow-md">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-full bg-stat-streak-bg text-stat-streak flex items-center justify-center">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>local_fire_department</span>
          </div>
          <div>
            <p className="font-overline text-[11px] text-text-secondary uppercase tracking-wide">Current Streak</p>
            <h3 className="font-subhead text-[24px] text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>{streak?.count || 0} {streak?.label || 'Days'}</h3>
          </div>
        </div>
        <div className={`flex items-center gap-2 text-[13px] ${streak?.is_best ? 'text-success' : 'text-text-secondary'}`}>
          <span className="material-symbols-outlined text-[16px]">trending_up</span>
          <span>{streak?.is_best ? 'Personal best!' : 'Keep going!'}</span>
        </div>
      </div>
      <div className="bg-surface border border-border-subtle rounded-xl p-6 hover:-translate-y-[2px] transition-transform duration-200 shadow-sm hover:shadow-md">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-full bg-stat-practice-bg flex items-center justify-center text-stat-practice">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>schedule</span>
          </div>
          <div>
            <p className="font-overline text-[11px] text-text-secondary uppercase tracking-wide">Practice Time</p>
            <h3 className="font-subhead text-[24px] text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>{practice_time?.total || '0h 0m'}</h3>
          </div>
        </div>
        <div className="flex items-center gap-2 text-text-secondary text-[13px]">
          <span className="material-symbols-outlined text-[16px]">add</span>
          <span>{practice_time?.this_week || '0h this week'}</span>
        </div>
      </div>
      <div className="bg-surface border border-border-subtle rounded-xl p-6 hover:-translate-y-[2px] transition-transform duration-200 shadow-sm hover:shadow-md">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-full bg-stat-score-bg flex items-center justify-center text-stat-score">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
          </div>
          <div>
            <p className="font-overline text-[11px] text-text-secondary uppercase tracking-wide">Avg. Score</p>
            <h3 className="font-subhead text-[24px] text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>{avg_score?.toFixed(1) || '0.0'}/10</h3>
          </div>
        </div>
        <div className="w-full bg-surface-container-high rounded-full h-2 mb-2">
          <div className="bg-success h-2 rounded-full" style={{ width: `${(avg_score || 0) * 10}%` }} />
        </div>
        <p className="text-xs text-text-secondary text-right">{avg_score >= 8 ? 'Excellent!' : 'Good progress'}</p>
      </div>
    </section>
  );
}

/* BLOCK 2: Analytics Charts (2-column grid) */
function BlockAnalytics({ learning_activity, skill_proficiency }) {
  const activityData = (learning_activity || []).map((item, index) => {
    const hours = Number(item.hours ?? item.h ?? 0);
    const pct = Math.max(8, Math.min(100, (hours / 4) * 100));
    return {
      day: item.day || item.name || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index] || '',
      h: item.h || `${pct}%`,
      highlight: item.highlight || hours > 0,
    };
  });
  const displayActivity = activityData.length ? activityData : [
    { day: 'Mon', h: '10%' },
    { day: 'Tue', h: '10%' },
    { day: 'Wed', h: '10%' },
    { day: 'Thu', h: '10%' },
    { day: 'Fri', h: '10%' },
    { day: 'Sat', h: '10%' },
    { day: 'Sun', h: '10%' },
  ];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Learning Activity */}
      <div className="bg-surface border border-border-subtle rounded-xl p-6 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-[20px] font-semibold text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>Learning Activity</h3>
          <button className="text-text-secondary hover:text-primary transition-colors"><span className="material-symbols-outlined">more_horiz</span></button>
        </div>
        <div className="flex items-end justify-between gap-2 mt-4 relative" style={{ minHeight: '176px' }}>
          <div className="flex flex-col justify-between text-xs text-text-secondary pr-3 border-r border-border-subtle" style={{ height: '100%', position: 'absolute', left: 0, top: 0, bottom: '8px' }}>
            <span>4h</span><span>3h</span><span>2h</span><span>1h</span><span>0</span>
          </div>
          <div className="flex-1 flex items-end justify-around h-full border-b border-border-subtle pb-2 relative" style={{ marginLeft: '40px' }}>
            {[1, 0.75, 0.5, 0.25].map((level, i) => (
              <div key={i} className="absolute w-full border-t border-dashed border-border-subtle opacity-40" style={{ top: `${(1 - level) * 100}%` }} />
            ))}
            {displayActivity.map(({ day, h, highlight }) => (
              <div key={day} className="flex flex-col items-center gap-2 z-10 w-full group">
                <div className={`w-full max-w-[32px] rounded-t-sm transition-colors ${highlight ? 'bg-primary shadow-[0_0_12px_rgba(59,110,165,0.24)]' : 'bg-primary-fixed-dim group-hover:bg-primary'}`} style={{ height: h || '10%' }} />
                <span className={`text-xs ${highlight ? 'text-text-primary font-bold' : 'text-text-secondary'}`}>{day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Skill Proficiency */}
      <div className="bg-surface border border-border-subtle rounded-xl p-6 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-[20px] font-semibold text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>Skill Proficiency</h3>
          <button className="text-text-secondary hover:text-primary transition-colors"><span className="material-symbols-outlined">filter_list</span></button>
        </div>
        <div className="flex items-center justify-center relative">
          <svg viewBox="-140 -130 280 260" className="w-full max-w-[340px]">
            <polygon points="0,-100 95.1,-30.9 58.8,80.9 -58.8,80.9 -95.1,-30.9" fill="none" stroke="var(--border-light)" strokeWidth="1" />
            <polygon points="0,-75 71.3,-23.2 44.1,60.7 -44.1,60.7 -71.3,-23.2" fill="none" stroke="var(--border-light)" strokeWidth="1" />
            <polygon points="0,-50 47.6,-15.5 29.4,40.5 -29.4,40.5 -47.6,-15.5" fill="none" stroke="var(--border-light)" strokeWidth="1" />
            <polygon points="0,-25 23.8,-7.7 14.7,20.2 -14.7,20.2 -23.8,-7.7" fill="none" stroke="var(--border-light)" strokeWidth="1" />
            <line x1="0" y1="0" x2="0" y2="-100" stroke="var(--border-light)" />
            <line x1="0" y1="0" x2="95.1" y2="-30.9" stroke="var(--border-light)" />
            <line x1="0" y1="0" x2="58.8" y2="80.9" stroke="var(--border-light)" />
            <line x1="0" y1="0" x2="-58.8" y2="80.9" stroke="var(--border-light)" />
            <line x1="0" y1="0" x2="-95.1" y2="-30.9" stroke="var(--border-light)" />

            {skill_proficiency && skill_proficiency.length >= 3 && (
               <polygon
                 points={skill_proficiency.map((s, i) => {
                    const angle = (Math.PI * 2 * i) / skill_proficiency.length - Math.PI / 2;
                    const r = (s.A / s.fullMark) * 100;
                    return `${r * Math.cos(angle)},${r * Math.sin(angle)}`;
                 }).join(' ')}
                 fill="var(--ocean)" fillOpacity="0.12" stroke="var(--ocean)" strokeWidth="2"
               />
            )}

            {skill_proficiency && skill_proficiency.length ? skill_proficiency.map((s, i) => {
               const angle = (Math.PI * 2 * i) / skill_proficiency.length - Math.PI / 2;
               const tx = 115 * Math.cos(angle);
               const ty = 115 * Math.sin(angle);
               return (
                 <text key={i} x={tx} y={ty} textAnchor="middle" fontSize="11" fill="var(--text-secondary)">{s.subject}</text>
               );
            }) : null}
          </svg>
          {(!skill_proficiency || skill_proficiency.length === 0) && (
            <p className="absolute text-sm text-text-secondary">Chưa có dữ liệu kỹ năng.</p>
          )}
        </div>
      </div>
    </section>
  );
}

/* BLOCK 3: Recent Feedback (3-column grid) */
function BlockFeedback({ recent_feedback }) {
  const navigate = useNavigate();
  const [showAllFeedback, setShowAllFeedback] = useState(false);
  const visibleFeedback = Array.isArray(recent_feedback) ? recent_feedback.slice(0, 3) : [];
  const allFeedback = Array.isArray(recent_feedback) ? recent_feedback : [];
  const avgScore = allFeedback.length
    ? allFeedback.reduce((sum, item) => sum + Number(item.score || 0), 0) / allFeedback.length
    : 0;
  return (
    <section className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-[24px] font-semibold text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>Recent Feedback</h2>
          <p className="font-body text-[15px] text-text-secondary">Insights from your latest mock interviews</p>
        </div>
        <button onClick={() => setShowAllFeedback(true)} className="font-body text-[13px] text-primary hover:text-primary-hover font-semibold transition-colors flex items-center gap-1">
          View All <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {visibleFeedback.map((item) => (
          <div key={item.id} className="bg-surface border border-border-subtle rounded-xl p-6 hover:-translate-y-[2px] transition-all duration-200 shadow-sm hover:shadow-md flex flex-col h-full group">
            <div className="flex justify-between items-start gap-3 mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full border border-border-subtle bg-surface-container flex items-center justify-center text-text-secondary shrink-0">
                  <span className="material-symbols-outlined text-[20px]">robot_2</span>
                </div>
                <div className="min-w-0">
                  <h4 className="text-[15px] font-semibold text-text-primary truncate whitespace-nowrap">{item.interviewer}</h4>
                  <p className="text-xs text-text-secondary truncate whitespace-nowrap">{item.role}</p>
                </div>
              </div>
              <div className={`${getScoreTone(item.score)} border px-2 py-1 rounded text-[13px] font-semibold shrink-0`}>{item.score?.toFixed(1)}</div>
            </div>
            <p className="text-[15px] text-text-secondary italic flex-1 mb-4 leading-relaxed">&ldquo;{item.feedback}&rdquo;</p>
            <div className="mt-auto border-t border-border-subtle pt-4 flex justify-between items-center">
              <span className="text-xs text-text-secondary">
                {timeAgo(item.date)}
              </span>
              <button 
                onClick={() => navigate(`/zen-interview/report?sessionId=${encodeURIComponent(item.id)}`)}
                className="text-xs text-primary font-semibold group-hover:underline"
              >
                Details
              </button>
            </div>
          </div>
        ))}
        {(!recent_feedback || recent_feedback.length === 0) && (
          <div className="col-span-full py-12 text-center bg-surface-container-low rounded-xl border border-dashed border-border-subtle">
            <p className="text-text-secondary">Chưa có feedback nào. Hãy bắt đầu luyện tập!</p>
          </div>
        )}
      </div>
      {showAllFeedback && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(12,35,64,0.26)] backdrop-blur-sm px-4 py-6" onClick={() => setShowAllFeedback(false)}>
          <div className="w-full max-w-4xl max-h-[86vh] overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-2xl" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Recent feedback">
            <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Last 30 days</p>
                <h3 className="mt-1 text-xl font-bold text-text-primary">Completed Interview Feedback</h3>
              </div>
              <button className="rounded-lg p-2 text-text-secondary hover:bg-surface-container hover:text-primary" onClick={() => setShowAllFeedback(false)} title="Close">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-border-subtle bg-surface-container-low px-6 py-4">
              <div className="rounded-xl border border-border-subtle bg-surface p-4">
                <p className="text-[11px] uppercase text-text-secondary">Completed</p>
                <p className="mt-1 text-2xl font-bold text-text-primary">{allFeedback.length}</p>
              </div>
              <div className="rounded-xl border border-border-subtle bg-surface p-4">
                <p className="text-[11px] uppercase text-text-secondary">Average Score</p>
                <p className="mt-1 text-2xl font-bold text-text-primary">{avgScore.toFixed(1)}</p>
              </div>
              <div className="rounded-xl border border-border-subtle bg-surface p-4">
                <p className="text-[11px] uppercase text-text-secondary">Window</p>
                <p className="mt-1 text-2xl font-bold text-text-primary">30d</p>
              </div>
            </div>

            <div className="max-h-[calc(86vh-190px)] overflow-y-auto px-6 py-5">
              {allFeedback.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-subtle py-12 text-center text-sm text-text-secondary">
                  Chưa có feedback hoàn thành trong 30 ngày gần nhất.
                </div>
              ) : (
                <div className="space-y-3">
                  {allFeedback.map((item) => (
                    <div key={`modal-${item.id}`} className="rounded-xl border border-border-subtle bg-surface p-4 hover:border-primary/40 transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[18px] text-text-secondary">robot_2</span>
                            <h4 className="truncate whitespace-nowrap text-sm font-semibold text-text-primary">{item.interviewer}</h4>
                            <span className="text-xs text-text-secondary">·</span>
                            <p className="truncate whitespace-nowrap text-xs text-text-secondary">{item.role}</p>
                          </div>
                          <p className="mt-3 text-sm leading-6 text-text-secondary italic">&ldquo;{item.feedback}&rdquo;</p>
                          <p className="mt-3 text-xs text-text-secondary">{timeAgo(item.date)}</p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-3">
                          <span className={`${getScoreTone(item.score)} border px-2 py-1 rounded text-[13px] font-semibold`}>{item.score?.toFixed(1)}</span>
                          <button
                            onClick={() => navigate(`/zen-interview/report?sessionId=${encodeURIComponent(item.id)}`)}
                            className="text-xs text-primary font-semibold hover:underline"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* BLOCK 4: MCP + Emails (left/right split) */
function BlockLeftRight({ mcp_connections, recent_emails, onRefreshMcp, refreshingMcp }) {
  const navigate = useNavigate();
  const [selectedService, setSelectedService] = useState(null);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [emailDetail, setEmailDetail] = useState(null);
  const [emailDetailLoading, setEmailDetailLoading] = useState(false);
  const [emailDetailError, setEmailDetailError] = useState('');
  const services = (mcp_connections || []).filter((mcp) => mcp.connected);
  const openEmail = async (email) => {
    setSelectedEmail(email);
    setEmailDetail(null);
    setEmailDetailError('');
    if (!email?.message_id) return;
    setEmailDetailLoading(true);
    try {
      setEmailDetail(await getDashboardGmailMessage(email.message_id));
    } catch (err) {
      setEmailDetailError(err.message || 'Không tải được nội dung email.');
    } finally {
      setEmailDetailLoading(false);
    }
  };
  const serviceIcon = (type) => (
    ['gmail', 'groq_gmail', 'outlook'].includes(type)
      ? 'mail'
      : ['google_calendar', 'groq_googlecalendar'].includes(type)
        ? 'calendar_month'
        : type === 'github'
          ? 'code'
          : type === 'linkedin'
            ? 'business_center'
            : 'extension'
  );
  const serviceTone = (type) => getServiceTone(type);
  const closeEmailModal = () => {
    setSelectedEmail(null);
    setEmailDetail(null);
    setEmailDetailError('');
  };
  const emailBody = emailDetail?.body || selectedEmail?.snippet || '';

  return (
    <>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* MCP Connections */}
      <div className="bg-surface border border-border-subtle rounded-xl p-6 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-[20px] font-semibold text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>Các dịch vụ đã kết nối</h3>
            <p className="text-xs text-text-secondary mt-1">Dịch vụ đang hoạt động theo tài khoản này.</p>
          </div>
          <button onClick={() => navigate('/profile')} className="text-text-secondary hover:text-primary transition-colors"><span className="material-symbols-outlined">settings</span></button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {services?.map((mcp) => (
            <button key={mcp.name} type="button" className="text-left p-4 rounded-xl border border-border-subtle bg-surface-container-low hover:bg-surface hover:border-primary/40 hover:shadow-sm transition-all group" onClick={() => setSelectedService(mcp)}>
              <div className="flex items-start gap-3">
                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${serviceTone(mcp.type)}`}>
                  <span className="material-symbols-outlined text-[21px]">{serviceIcon(mcp.type)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-[14px] font-semibold text-text-primary group-hover:text-primary transition-colors truncate">{mcp.name}</h4>
                  <p className="text-xs text-text-secondary mt-1">Đang hoạt động</p>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-success shadow-[0_0_0_4px_rgba(34,197,94,0.12)] mt-1" />
              </div>
            </button>
          ))}
          {(!services || services.length === 0) && (
            <div className="sm:col-span-2 text-center text-xs text-text-secondary py-8 border border-dashed border-border-subtle rounded-xl">
              Chưa có dịch vụ nào được kết nối cho tài khoản này.
              <button className="block mx-auto mt-3 text-primary font-semibold" onClick={() => navigate('/profile')}>Kết nối dịch vụ</button>
            </div>
          )}
        </div>
        {selectedService && (
          <div className="mt-4 p-4 rounded-xl border border-primary/20 bg-[color:color-mix(in_oklab,var(--mist)_18%,white)]">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${serviceTone(selectedService.type)}`}>
                <span className="material-symbols-outlined text-[20px]">{serviceIcon(selectedService.type)}</span>
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-text-primary">{selectedService.name}</h4>
                    <p className="text-xs text-text-secondary mt-1">Kết nối qua {selectedService.source || 'dịch vụ tích hợp'} và đang dùng cho dashboard của tài khoản hiện tại.</p>
                  </div>
                  <button className="text-text-secondary hover:text-primary" onClick={() => setSelectedService(null)}><span className="material-symbols-outlined text-[18px]">close</span></button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Application Emails */}
      <div className="bg-surface border border-border-subtle rounded-xl p-6 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-[20px] font-semibold text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>Mail ứng tuyển gần đây</h3>
            <p className="text-xs text-text-secondary mt-1">Quét cả email đã nhận và đã gửi từ Gmail đã kết nối.</p>
          </div>
          <button
            type="button"
            onClick={onRefreshMcp}
            disabled={refreshingMcp}
            className="text-text-secondary hover:text-primary transition-colors disabled:opacity-50"
            title="Đồng bộ Gmail và Calendar ngay"
          >
            <span className={`material-symbols-outlined ${refreshingMcp ? 'animate-spin' : ''}`}>sync</span>
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {recent_emails?.map((email) => {
            const type = email.type || 'pending';
            const isInterview = type === 'interview';
            const isRejected = type === 'rejected';
            const color = getEmailTone(type);
            
            return (
              <button key={email.id} type="button" className="text-left flex items-center gap-3 p-3 rounded-lg border border-border-subtle hover:border-primary hover:bg-surface-container-low transition-colors cursor-pointer group" onClick={() => openEmail(email)}>
                <div className={`w-10 h-10 rounded-lg border flex items-center justify-center text-[18px] ${color}`}>
                  <span className="material-symbols-outlined">
                    {isInterview ? 'video_call' : type === 'applied' ? 'send' : isRejected ? 'close' : 'schedule'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-[14px] font-semibold text-text-primary group-hover:text-primary transition-colors truncate">{email.company} — {email.role}</h4>
                  <p className="text-xs text-text-secondary truncate">
                    {email.subject || email.snippet || email.source || 'Email evidence'} · {email.direction === 'sent' ? 'Đã gửi' : 'Đã nhận'} · {timeAgo(email.time)}
                  </p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${color}`}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </span>
              </button>
            );
          })}
          {(!recent_emails || recent_emails.length === 0) && (
            <div className="text-center text-xs text-text-secondary py-8 border border-dashed border-border-subtle rounded-xl">
              {refreshingMcp ? 'Đang quét Gmail và Calendar đã kết nối...' : 'Chưa có email ứng tuyển nào. Bấm đồng bộ để quét Gmail ngay.'}
            </div>
          )}
        </div>
      </div>
    </div>
    {selectedEmail && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(12,35,64,0.26)] backdrop-blur-sm px-4 py-6" onClick={closeEmailModal}>
        <div
          className="w-full max-w-3xl max-h-[88vh] overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-2xl"
          onClick={(event) => event.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Chi tiết email"
        >
          <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Email ứng tuyển</p>
              <h4 className="mt-1 text-lg font-bold text-text-primary truncate">{selectedEmail.company} — {selectedEmail.role}</h4>
              <p className="mt-1 text-xs text-text-secondary">
                {selectedEmail.source || 'Gmail'} · {selectedEmail.direction === 'sent' ? 'Đã gửi' : 'Đã nhận'} · {timeAgo(selectedEmail.time)}
              </p>
            </div>
            <button className="shrink-0 rounded-lg p-2 text-text-secondary hover:bg-surface-container hover:text-primary" onClick={closeEmailModal} title="Đóng">
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          <div className="max-h-[calc(88vh-96px)] overflow-y-auto px-5 py-4">
            <div className="mb-4 rounded-lg border border-border-subtle bg-surface-container-low px-4 py-3 text-xs text-text-secondary">
              {(emailDetail?.subject || selectedEmail.subject) && (
                <p className="mb-1"><span className="font-semibold text-text-primary">Subject:</span> {emailDetail?.subject || selectedEmail.subject}</p>
              )}
              {emailDetail?.from && <p className="mb-1"><span className="font-semibold text-text-primary">From:</span> {emailDetail.from}</p>}
              {emailDetail?.to && <p><span className="font-semibold text-text-primary">To:</span> {emailDetail.to}</p>}
            </div>

            {emailDetailLoading && <p className="text-sm text-text-secondary leading-6">Đang tải nội dung email...</p>}
            {emailDetailError && <p className="text-sm text-[color:var(--error)] leading-6">{emailDetailError}</p>}
            {!emailDetailLoading && !emailDetailError && (
              <div className="space-y-4">
                {renderEmailText(emailBody)}
              </div>
            )}
          </div>
        </div>
      </div>
    )}
    </>
  );
}

/* BLOCK 5: Timeline + Sessions (2/3 + 1/3 split) */
function BlockBottom({ timeline_stats, timeline_events, upcoming_sessions }) {
  const navigate = useNavigate();
  const defaultScheduleTime = () => {
    const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
    date.setMinutes(0, 0, 0);
    return date.toISOString().slice(0, 16);
  };
  const [showSchedule, setShowSchedule] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    title: 'Zen Interview Practice',
    scheduled_at: defaultScheduleTime(),
    duration_minutes: 45,
    target_role: 'AI Engineer',
    target_industry: 'Technology',
    send_email: true,
    create_calendar: true,
  });
  const [scheduleStatus, setScheduleStatus] = useState(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const setScheduleField = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setScheduleForm((prev) => ({ ...prev, [field]: value }));
  };
  const submitSchedule = async (event) => {
    event.preventDefault();
    setScheduleLoading(true);
    setScheduleStatus(null);
    try {
      const result = await scheduleDashboardSession({
        ...scheduleForm,
        duration_minutes: Number(scheduleForm.duration_minutes),
        scheduled_at: new Date(scheduleForm.scheduled_at).toISOString(),
      });
      setScheduleStatus({ ok: true, result });
    } catch (err) {
      setScheduleStatus({ ok: false, message: err.message || 'Không tạo được lịch.' });
    } finally {
      setScheduleLoading(false);
    }
  };
  const openHistory = async () => {
    setShowHistory(true);
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const data = await getDashboardSessionHistory(30);
      setHistoryItems(Array.isArray(data?.items) ? data.items : []);
    } catch (err) {
      setHistoryError(err.message || 'Không tải được lịch sử.');
    } finally {
      setHistoryLoading(false);
    }
  };
  return (
    <>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Timeline — 2/3 width */}
      <div className="lg:col-span-2 bg-surface border border-border-subtle rounded-xl p-6 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-[20px] font-semibold text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>Thời gian ứng tuyển</h3>
          <button className="text-text-secondary hover:text-primary transition-colors"><span className="material-symbols-outlined">more_horiz</span></button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Tổng đơn', value: timeline_stats?.total || 0, icon: 'send', color: STATUS_TONE.pending },
            { label: 'Đã phỏng vấn', value: timeline_stats?.interview || 0, icon: 'video_call', color: STATUS_TONE.positive },
            { label: 'Từ chối', value: timeline_stats?.rejected || 0, icon: 'close', color: STATUS_TONE.danger },
            { label: 'Đang chờ', value: timeline_stats?.pending || 0, icon: 'schedule', color: STATUS_TONE.warning },
          ].map((stat) => (
            <div key={stat.label} className="flex items-center gap-3 p-3 rounded-lg border border-border-subtle bg-surface-container-low">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${stat.color}`}>
                <span className="material-symbols-outlined text-[18px]">{stat.icon}</span>
              </div>
              <div>
                <p className="text-[20px] font-bold text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>{stat.value}</p>
                <p className="text-[11px] text-text-secondary">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border-subtle" />
          <div className="flex flex-col gap-4">
            {timeline_events?.map((event, i) => (
              <div key={i} className="flex items-center gap-4 pl-0 group">
                <div className="w-3 h-3 rounded-full border-2 border-white shadow-sm z-10 shrink-0" style={{ backgroundColor: event.color }} />
                <button type="button" onClick={() => setSelectedEvent(event)} className="text-left flex-1 flex items-center justify-between p-3 rounded-lg border border-border-subtle hover:border-primary hover:bg-surface-container-low transition-colors cursor-pointer">
                  <div>
                    <h4 className="text-[14px] font-semibold text-text-primary group-hover:text-primary transition-colors">{event.company} — {event.role}</h4>
                    <p className="text-xs text-text-secondary">
                      {timeAgo(event.date)}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold text-white" style={{ backgroundColor: event.color }}>{event.stage}</span>
                </button>
              </div>
            ))}
            {(!timeline_events || timeline_events.length === 0) && (
              <p className="text-center text-xs text-text-secondary py-4 ml-8">Chưa có lịch sử ứng tuyển nào.</p>
            )}
          </div>
        </div>
      </div>

      {/* Sessions — 1/3 width */}
      <div className="bg-surface border border-border-subtle rounded-xl p-6 flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-[20px] font-semibold text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>Upcoming Sessions</h2>
          <div className="flex items-center gap-2">
            <button className="w-9 h-9 rounded-lg border border-border-subtle flex items-center justify-center hover:border-primary hover:text-primary transition-colors" onClick={openHistory} title="Lịch sử 30 ngày">
              <History size={17} />
            </button>
            <button className="w-9 h-9 rounded-lg border border-border-subtle flex items-center justify-center hover:border-primary hover:text-primary transition-colors" onClick={() => setShowSchedule((v) => !v)} title="Lên lịch phiên mới">
              <Plus size={17} />
            </button>
          </div>
        </div>
        {showSchedule && (
          <form onSubmit={submitSchedule} className="mb-5 p-4 rounded-xl border border-primary/20 bg-surface-container-low flex flex-col gap-3">
            <input className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-surface text-sm text-text-primary placeholder:text-text-secondary" value={scheduleForm.title} onChange={setScheduleField('title')} placeholder="Tên phiên" />
            <input className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-surface text-sm text-text-primary" type="datetime-local" value={scheduleForm.scheduled_at} onChange={setScheduleField('scheduled_at')} />
            <div className="grid grid-cols-2 gap-2">
              <input className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-surface text-sm text-text-primary placeholder:text-text-secondary" value={scheduleForm.target_role} onChange={setScheduleField('target_role')} placeholder="Role" />
              <input className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-surface text-sm text-text-primary" type="number" min="15" max="180" step="15" value={scheduleForm.duration_minutes} onChange={setScheduleField('duration_minutes')} />
            </div>
            <input className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-surface text-sm text-text-primary placeholder:text-text-secondary" value={scheduleForm.target_industry} onChange={setScheduleField('target_industry')} placeholder="Industry" />
            <label className="flex items-center gap-2 text-xs text-text-secondary">
              <input type="checkbox" checked={scheduleForm.send_email} onChange={setScheduleField('send_email')} />
              Gửi mail nhắc lịch kèm link Zen Interview
            </label>
            <label className="flex items-center gap-2 text-xs text-text-secondary">
              <input type="checkbox" checked={scheduleForm.create_calendar} onChange={setScheduleField('create_calendar')} />
              Tạo Google Calendar nếu đã kết nối
            </label>
            <button disabled={scheduleLoading} className="w-full py-2 px-4 rounded-lg font-semibold text-white bg-primary hover:bg-primary-hover disabled:opacity-60 transition-colors">
              {scheduleLoading ? 'Đang lên lịch...' : 'Lên lịch'}
            </button>
            {scheduleStatus && (
              <div className={`text-xs leading-5 ${scheduleStatus.ok ? 'text-[color:var(--success)]' : 'text-[color:var(--error)]'}`}>
                {scheduleStatus.ok ? (
                  <>
                    Đã tạo phiên. Email: {scheduleStatus.result.email_sent ? 'đã gửi' : 'chưa gửi'}.
                    {scheduleStatus.result.calendar?.created && <a className="block text-primary font-semibold" href={scheduleStatus.result.calendar.html_link} target="_blank" rel="noreferrer">Mở Google Calendar</a>}
                    <a className="block text-primary font-semibold" href={scheduleStatus.result.session.link}>Mở Zen Interview</a>
                  </>
                ) : scheduleStatus.message}
              </div>
            )}
          </form>
        )}
        <div className="flex flex-col gap-4 flex-1">
          {upcoming_sessions?.map((session) => {
            const dateObj = new Date(session.time);
            const isValid = !isNaN(dateObj.getTime());
            return (
              <div key={session.id} className={`flex gap-4 p-3 rounded-lg border transition-colors cursor-pointer group border-border-subtle hover:border-primary`}>
                <div className={`flex flex-col items-center justify-center rounded-md w-12 h-12 shrink-0 border bg-surface-container border-border-subtle`}>
                  <span className={`font-overline text-[11px] uppercase text-text-secondary`}>{isValid ? dateObj.toLocaleString('en-US', { weekday: 'short' }) : 'Day'}</span>
                  <span className="font-subhead text-[18px] text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>{isValid ? dateObj.getDate() : '??'}</span>
                </div>
                <div className="flex flex-col justify-center">
                  <h4 className="font-semibold text-text-primary group-hover:text-primary transition-colors">{session.title}</h4>
                  <p className="text-xs text-text-secondary flex items-center gap-1 mt-1">
                    <span className="material-symbols-outlined text-[14px]">schedule</span>
                    {isValid ? dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : session.time} ({session.duration})
                  </p>
                </div>
              </div>
            );
          })}
          {(!upcoming_sessions || upcoming_sessions.length === 0) && (
            <p className="text-center text-xs text-text-secondary py-4">Không có phiên sắp tới.</p>
          )}
        </div>
        <button className="mt-6 w-full py-2 px-4 border border-border-subtle rounded-lg font-semibold text-text-primary hover:bg-surface-container transition-colors flex items-center justify-center gap-2" onClick={() => navigate('/zen-interview/setup')}>
          <Zap size={16} />
          Schedule New
        </button>
      </div>
    </div>
    {selectedEvent && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(12,35,64,0.26)] backdrop-blur-sm px-4 py-6" onClick={() => setSelectedEvent(null)}>
        <div className="w-full max-w-xl overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-2xl" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Chi tiết ứng tuyển">
          <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Chi tiết ứng tuyển</p>
              <h4 className="mt-1 text-lg font-bold text-text-primary">{selectedEvent.company} — {selectedEvent.role}</h4>
            </div>
            <button className="rounded-lg p-2 text-text-secondary hover:bg-surface-container hover:text-primary" onClick={() => setSelectedEvent(null)} title="Đóng">
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
          <div className="space-y-4 px-5 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-border-subtle bg-surface-container-low p-3">
                <p className="text-[11px] uppercase text-text-secondary">Trạng thái</p>
                <p className="mt-1 text-sm font-semibold text-text-primary">{selectedEvent.stage || selectedEvent.status}</p>
              </div>
              <div className="rounded-lg border border-border-subtle bg-surface-container-low p-3">
                <p className="text-[11px] uppercase text-text-secondary">Thời gian</p>
                <p className="mt-1 text-sm font-semibold text-text-primary">{timeAgo(selectedEvent.date)}</p>
              </div>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface-container-low p-3">
              <p className="text-[11px] uppercase text-text-secondary">Nguồn</p>
              <p className="mt-1 text-sm text-text-primary">{selectedEvent.source || 'Gmail'}</p>
            </div>
          </div>
        </div>
      </div>
    )}
    {showHistory && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(12,35,64,0.26)] backdrop-blur-sm px-4 py-6" onClick={() => setShowHistory(false)}>
        <div className="w-full max-w-2xl max-h-[84vh] overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-2xl" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Lịch sử lên lịch">
          <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Schedule History</p>
              <h4 className="mt-1 text-lg font-bold text-text-primary">Lịch sử 30 ngày</h4>
            </div>
            <button className="rounded-lg p-2 text-text-secondary hover:bg-surface-container hover:text-primary" onClick={() => setShowHistory(false)} title="Đóng">
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
          <div className="max-h-[calc(84vh-82px)] overflow-y-auto px-5 py-4">
            {historyLoading && <p className="text-sm text-text-secondary">Đang tải lịch sử...</p>}
            {historyError && <p className="text-sm text-[color:var(--error)]">{historyError}</p>}
            {!historyLoading && !historyError && historyItems.length === 0 && (
              <div className="rounded-xl border border-dashed border-border-subtle py-10 text-center text-sm text-text-secondary">Chưa có phiên đã lên lịch trong 30 ngày.</div>
            )}
            {!historyLoading && !historyError && historyItems.length > 0 && (
              <div className="space-y-3">
                {historyItems.map((item) => {
                  const dateObj = new Date(item.time);
                  const isValid = !isNaN(dateObj.getTime());
                  return (
                    <div key={item.schedule_id || item.id} className="flex items-center gap-3 rounded-xl border border-border-subtle bg-surface-container-low p-3">
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-border-subtle bg-surface">
                        <span className="text-[10px] uppercase text-text-secondary">{isValid ? dateObj.toLocaleString('en-US', { month: 'short' }) : 'Date'}</span>
                        <span className="text-base font-bold text-text-primary">{isValid ? dateObj.getDate() : '--'}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h5 className="truncate text-sm font-semibold text-text-primary">{item.title}</h5>
                        <p className="text-xs text-text-secondary">{item.target_role || 'Interview Practice'} · {isValid ? dateObj.toLocaleString() : item.time} · {item.duration}</p>
                      </div>
                      {item.link && <a className="text-xs font-semibold text-primary hover:underline" href={item.link}>Open</a>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    )}
    </>
  );
}

/* ── Block renderer map ── */
const BLOCK_RENDERERS = {
  stats: BlockStats,
  analytics: BlockAnalytics,
  feedback: BlockFeedback,
  left_right: BlockLeftRight,
  bottom: BlockBottom,
};

/* ── Helper ── */
function arrayMove_safe(arr, oldIndex, newIndex) {
  const result = [...arr];
  const [removed] = result.splice(oldIndex, 1);
  result.splice(newIndex, 0, removed);
  return result;
}

/* ═══════════════════════════════════════════
   MAIN DASHBOARD
   ═══════════════════════════════════════════ */
export default function Dashboard() {
  useRegisterTour(DASHBOARD_TOUR_STEPS);
  const [profile, setProfile] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshingMcp, setRefreshingMcp] = useState(false);
  const [blocks, setBlocks] = useState(DEFAULT_BLOCKS);
  const [activeId, setActiveId] = useState(null);
  const [showConfig, setShowConfig] = useState(false);

  const loadDashboard = useCallback(async ({ refreshMcp = false } = {}) => {
    if (refreshMcp) setRefreshingMcp(true);
    else setLoading(true);
    try {
      const nextData = await getDashboardSummary({ refreshMcp });
      setData(nextData);
    } catch (e) {
      console.error('Dashboard fetch error:', e);
    } finally {
      if (refreshMcp) setRefreshingMcp(false);
      else setLoading(false);
    }
  }, []);

  useEffect(() => {
    authMe().then(setProfile).catch(() => { });
    loadDashboard();

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setBlocks(parsed);
      }
    } catch { /* ignore */ }
  }, [loadDashboard]);

  const saveLayout = (newBlocks) => {
    setBlocks(newBlocks);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(newBlocks)); } catch { /* ignore */ }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const activeIds = blocks.map((b) => b.id);

  const handleDragStart = (event) => setActiveId(event.active.id);

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);
    if (over && active.id !== over.id) {
      const oldIndex = blocks.findIndex((b) => b.id === active.id);
      const newIndex = blocks.findIndex((b) => b.id === over.id);
      saveLayout(arrayMove_safe(blocks, oldIndex, newIndex));
    }
  };

  const handleToggle = (id) => {
    if (activeIds.includes(id)) {
      if (activeIds.length > 1) saveLayout(blocks.filter((b) => b.id !== id));
    } else {
      const target = DEFAULT_BLOCKS.find((b) => b.id === id);
      if (target) saveLayout([...blocks, target]);
    }
  };

  const firstName = profile?.full_name?.split(' ')?.[0] || profile?.name?.split(' ')?.[0] || 'Alex';
  const nextSession = data?.upcoming_sessions?.[0];
  const nextSessionTime = nextSession ? timeUntil(nextSession.time) : null;

  return (
    <div className="space-y-8">

      {/* Header */}
      <section data-tour="dashboard-greeting" className="space-y-1 flex items-start justify-between">
        <div>
          <h1 className="text-[32px] font-bold text-text-primary" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.03em', lineHeight: 1.2 }}>
            {getGreeting()}, {firstName}
          </h1>
          <p className="font-body text-[15px] text-text-secondary">
            {nextSession
              ? `Your next interview practice is scheduled ${nextSessionTime}. Keep up the momentum!`
              : 'No interview practice is scheduled yet. Connect Calendar or schedule a new session.'}
          </p>
        </div>
        <button
          onClick={() => setShowConfig(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border-subtle bg-surface hover:bg-surface-container transition-colors text-[13px] font-semibold text-text-primary shadow-sm shrink-0"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          <span className="hidden sm:inline">Tuỳ chỉnh</span>
        </button>
      </section>

      {loading && !data && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[0, 1, 2].map((item) => (
            <div key={item} className="bg-surface border border-border-subtle rounded-xl p-6 shadow-sm animate-pulse">
              <div className="h-4 w-28 bg-surface-container-high rounded mb-5" />
              <div className="h-8 w-24 bg-surface-container-high rounded mb-4" />
              <div className="h-3 w-36 bg-surface-container-high rounded" />
            </div>
          ))}
          <div className="md:col-span-3 text-center text-sm text-text-secondary">
            Đang tải dữ liệu dashboard từ báo cáo phỏng vấn và MCP...
          </div>
        </section>
      )}

      {/* Draggable blocks */}
      {data && (
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <SortableContext items={activeIds} strategy={verticalListSortingStrategy}>
          {blocks.map((block) => {
            const BlockComponent = BLOCK_RENDERERS[block.id];
            if (!BlockComponent) return null;
            return (
              <div key={block.id} data-tour={`block-${block.id}`} className="relative group">
                <DragHandle blockId={block.id} />
                <button
                  onClick={() => setShowConfig(true)}
                  className="absolute top-3 right-3 z-20 p-1.5 rounded-lg bg-surface border border-border-subtle opacity-0 group-hover:opacity-100 transition-all text-text-secondary hover:text-primary hover:border-primary shadow-sm"
                  title="Sửa cấu hình"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                </button>
                <div className="pt-8 transition-opacity duration-500">
                  <BlockComponent {...(data || {})} onRefreshMcp={() => loadDashboard({ refreshMcp: true })} refreshingMcp={refreshingMcp} />
                </div>
              </div>
            );
          })}
        </SortableContext>

        <DragOverlay>
          {activeId ? (
            <div className="bg-surface border-2 border-primary rounded-xl p-4 shadow-2xl opacity-95">
              <div className="flex items-center gap-2 text-primary">
                <GripVertical size={16} />
                <span className="text-[14px] font-semibold">{blocks.find((b) => b.id === activeId)?.label || activeId}</span>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      )}

      {showConfig && (
        <SectionConfigModal
          blocks={DEFAULT_BLOCKS}
          activeIds={activeIds}
          onToggle={handleToggle}
          onClose={() => setShowConfig(false)}
        />
      )}
    </div>
  );
}
