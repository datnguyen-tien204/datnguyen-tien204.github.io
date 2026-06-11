import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSubscription, PaywallModal } from '../contexts/subscriptionContext';
import {
  ArrowLeft, CheckCircle, Star, PlayCircle,
  Award, Loader, Users, Globe, Clock,
  FileText, Headphones, ChevronDown, BookOpen,
  Infinity as InfinityIcon, Share2, Bookmark,
  MessageSquare, Shield, Zap, Play,
  GraduationCap, Mic, Brain, Target, MessageCircle, Lightbulb, Trophy, Lock
} from 'lucide-react';
import AppShell from '../components/PlainShell';
import { useAuth } from '../contexts/authContext';
import {
  getLearningPathDetail,
  enrollLearningPath,
  getLearningPath,
  getLesson,
  askLearningPathCoach,
  analyzeLearningPathFit,
} from '../services/learning_path/api_learning_path';

const BRAND_BLUE = '#0056d2';
const BRAND_NAME = 'InterviewAI';

// ─── ICONS FOR LESSONS ────────────────────────────────────────────────────────
const LESSON_ICONS = [
  <MessageCircle size={20} />,
  <Users size={20} />,
  <Target size={20} />,
  <Brain size={20} />,
  <Lightbulb size={20} />,
  <GraduationCap size={20} />,
  <Mic size={20} />,
  <Trophy size={20} />,
];

// ─── TOP NAVIGATION ───────────────────────────────────────────────────────────
function TopNav({ category, subcategory, onBack }) {
  return (
    <nav className="cdc-top-nav">
      <button type="button" className="cdc-top-back" onClick={onBack}>
        <ArrowLeft size={16} />
        Learning Paths
      </button>
      <span className="cdc-sep">›</span>
      <span>{category || 'Interview Prep'}</span>
      <span className="cdc-sep">›</span>
      <span>{subcategory || 'Courses'}</span>
    </nav>
  );
}

// ─── HERO SECTION ─────────────────────────────────────────────────────────────
function HeroSection({ 
  courseName, 
  description, 
  instructors, 
  rating, 
  reviewCount, 
  enrolledCount, 
  duration,
  difficulty,
  color,
  enrolled,
  progressPercent,
  onEnroll,
  onContinue,
  onAskCoach,
  onAnalyzeFit,
  enrolling 
}) {
  return (
    <section className="cdc-hero">
      <div className="cdc-hero-inner">
        {/* Left Content */}
        <div className="cdc-hero-left">
          <div className="cdc-kicker">
            <span>InterviewAI Professional Suite</span>
            <strong>{difficulty || 'Intermediate'}</strong>
          </div>
          <div className="cdc-hero-logos">
            <img className="cdc-logo-image" src="/InterviewAI_Logo.png" alt="InterviewAI" />
            <div className="cdc-logo-text">{BRAND_NAME}</div>
          </div>
          <h1>{courseName}</h1>
          <p className="cdc-hero-desc">{description}</p>
          <div className="cdc-hero-instructors">
            <div className="cdc-avatars">
              {instructors?.map((inst, idx) => (
                <div key={idx} className="cdc-avatar" style={{ background: inst.color || BRAND_BLUE }}>
                  {inst.name?.charAt(0) || 'AI'}
                </div>
              )) || <div className="cdc-avatar" style={{ background: BRAND_BLUE }}>AI</div>}
            </div>
            <span>Instructors: <a className="cdc-instructor-link" href="#">AI Interview Coach</a></span>
          </div>
          <div className="cdc-hero-metrics">
            <span><Clock size={15} /> {duration}</span>
            <span><Star size={15} fill="currentColor" /> {rating || 4.7} rating</span>
            <span><Users size={15} /> {(enrolledCount || 0).toLocaleString()} learners</span>
          </div>
        </div>

        {/* Right Card */}
        <div className="cdc-hero-right">
          <div className="cdc-hero-card">
            <div className="cdc-hero-card-img" style={{ background: `linear-gradient(135deg, ${color || BRAND_BLUE} 0%, ${color || BRAND_BLUE}cc 100%)` }}>
              <div className="cdc-card-logo">
                <GraduationCap size={40} color="#fff" />
                <span>Interview Coach</span>
              </div>
            </div>
            <div className="cdc-hero-card-body">
              {enrolled ? (
                <>
                  <div className="cdc-progress-section">
                    <div className="cdc-progress-bar-wrapper">
                      <div 
                        className="cdc-progress-fill" 
                        style={{ width: `${progressPercent || 0}%`, background: color || BRAND_BLUE }}
                      />
                    </div>
                    <span className="cdc-progress-text">{progressPercent || 0}% complete</span>
                  </div>
                  <button 
                    className="cdc-enroll-btn" 
                    style={{ background: color || BRAND_BLUE }}
                    onClick={onContinue}
                  >
                    <Play size={16} style={{ marginRight: 8 }} />
                    {progressPercent > 0 ? 'Continue Learning' : 'Start Course'}
                  </button>
                </>
              ) : (
                <button 
                  className="cdc-enroll-btn" 
                  style={{ background: BRAND_BLUE }}
                  onClick={onEnroll}
                  disabled={enrolling}
                >
                  {enrolling ? (
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                      <div className="cdc-btn-spinner" />
                      Enrolling...
                    </span>
                  ) : (
                    <>Enroll for Free<br /><span style={{ fontSize: 12, fontWeight: 400 }}>Free enrollment</span></>
                  )}
                </button>
              )}
              <p className="cdc-enroll-sub">Full access to lessons, practice tasks, and AI coaching.</p>
              <p className="cdc-enrolled-count">{enrolledCount?.toLocaleString() || 0} students enrolled</p>
              <div className="cdc-coursera-plus-badge">
                <span className="cdc-badge">FREE</span>
                <span>100% free access</span>
              </div>
              <div className="cdc-hero-ask">
                <button className="cdc-btn-ask" onClick={onAskCoach}>Ask AI Coach</button>
                <button className="cdc-btn-ask" onClick={onAnalyzeFit}>Is this right for me?</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="cdc-stats-bar">
        <div className="cdc-stats-inner">
          <div className="cdc-stat-item">
            <div className="cdc-stat-label">{duration}</div>
            <div className="cdc-stat-val">Total duration</div>
          </div>
          <div className="cdc-stat-item">
            <div className="cdc-stat-val">
              <span className="cdc-star">★</span> {rating || 4.7}
            </div>
            <div className="cdc-stat-sub">{reviewCount?.toLocaleString() || 0} reviews</div>
          </div>
          <div className="cdc-stat-item">
            <div className="cdc-stat-label">{difficulty || 'Intermediate'}</div>
            <div className="cdc-stat-val">Skill level</div>
          </div>
          <div className="cdc-stat-item">
            <div className="cdc-stat-label">Self-paced</div>
            <div className="cdc-stat-val">Learn at your pace</div>
          </div>
          <div className="cdc-stat-item">
            <div className="cdc-stat-label">Mobile friendly</div>
            <div className="cdc-stat-val">Learn anywhere</div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── COURSE TABS ───────────────────────────────────────────────────────────────
function CourseTabs({ activeTab, onTabChange }) {
  const tabs = [
    { id: 'about', label: 'About' },
    { id: 'outcomes', label: 'Outcomes' },
    { id: 'courses', label: 'Courses' },
    { id: 'testimonials', label: 'Testimonials' },
  ];

  const handleClick = (tabId) => {
    onTabChange(tabId);
    const element = document.getElementById(`section-${tabId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="cdc-course-tabs">
      <div className="cdc-tabs-inner">
        {tabs.map(tab => (
          <span 
            key={tab.id}
            className={`cdc-tab-link ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => handleClick(tab.id)}
          >
            {tab.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── WHAT YOU'LL LEARN ────────────────────────────────────────────────────────
function WhatYouLearn({ learningGoals, color }) {
  return (
    <div className="cdc-section">
      <h2 className="cdc-section-title">What you'll learn</h2>
      <div className="cdc-learn-grid">
        {(learningGoals || [
          'Master the STAR method for behavioral interviews',
          'Build confidence in answering tough questions',
          'Learn from AI-powered practice sessions',
          'Understand common interview patterns',
        ]).map((goal, idx) => (
          <div key={idx} className="cdc-learn-item">
            <span className="cdc-check" style={{ color: color || BRAND_BLUE }}>✓</span>
            <span>{goal}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── SKILLS TAGS ───────────────────────────────────────────────────────────────
function SkillsTags({ skills }) {
  const defaultSkills = ['STAR Method', 'Behavioral Questions', 'Communication', 'Problem Solving', 'Leadership', 'Interview Prep'];
  return (
    <div className="cdc-section">
      <h2 className="cdc-section-title">Skills you'll gain</h2>
      <div className="cdc-tags-wrap">
        {(skills || defaultSkills).map((skill, idx) => (
          <span key={idx} className="cdc-tag">{skill}</span>
        ))}
      </div>
    </div>
  );
}

// ─── DETAILS TO KNOW ─────────────────────────────────────────────────────────
function DetailsToKnow({ language }) {
  return (
    <div className="cdc-section">
      <h2 className="cdc-section-title">Details to know</h2>
      <div className="cdc-details-grid">
        <div className="cdc-detail-item">
          <div className="cdc-detail-icon">
            <Award size={22} color={BRAND_BLUE} />
          </div>
          <div className="cdc-detail-title">Shareable certificate</div>
          <div className="cdc-detail-sub">Add to your profile</div>
        </div>
        <div className="cdc-detail-item">
          <div className="cdc-detail-icon">
            <Globe size={22} color={BRAND_BLUE} />
          </div>
          <div className="cdc-detail-title">Available in {language || 'English & Vietnamese'}</div>
          <div className="cdc-detail-sub">Learn in your preferred language</div>
        </div>
      </div>
    </div>
  );
}

// ─── COURSE LIST ───────────────────────────────────────────────────────────────
function CourseList({ lessons, onLessonClick }) {
  const gradientColors = [
    ['#667eea', '#764ba2'],
    ['#f093fb', '#f5576c'],
    ['#4facfe', '#00f2fe'],
    ['#43e97b', '#38f9d7'],
    ['#fa709a', '#fee140'],
    ['#a18cd1', '#fbc2eb'],
    ['#ff9a9e', '#fecfef'],
    ['#ffecd2', '#fcb69f'],
  ];

  return (
    <div className="cdc-course-list">
      {(lessons || []).map((lesson, idx) => {
        const gradients = gradientColors[idx % gradientColors.length];
        return (
          <div 
            key={lesson.lesson_id || idx} 
            className="cdc-course-item"
            onClick={() => onLessonClick?.(lesson, idx)}
          >
            <div 
              className="cdc-course-thumb" 
              style={{ background: `linear-gradient(135deg, ${gradients[0]}, ${gradients[1]})` }}
            >
              {LESSON_ICONS[idx % LESSON_ICONS.length]}
            </div>
            <div className="cdc-course-info">
              <div className="cdc-course-name">{lesson.title || `Lesson ${idx + 1}`}</div>
              <div className="cdc-course-meta">
                {lessonKind(lesson, idx)} · {lesson.estimated_minutes || 15} min
              </div>
            </div>
            <span className="cdc-course-chevron"><ChevronDown size={18} /></span>
          </div>
        );
      })}
      <div className="cdc-course-item cdc-course-cert">
        <div className="cdc-course-thumb" style={{ background: 'linear-gradient(135deg, #f5af19, #f12711)' }}>
          <Award size={20} color="#fff" />
        </div>
        <div className="cdc-course-info">
          <div className="cdc-course-name">Earn a career certificate</div>
          <div className="cdc-course-meta">Add this credential to your profile and share it on social media.</div>
        </div>
      </div>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
function Sidebar({ instructors, color }) {
  return (
    <div className="cdc-sidebar">
      {/* Instructors */}
      <div className="cdc-sidebar-section">
        <h3 className="cdc-sidebar-title">Instructors</h3>
        {(instructors || [{ name: 'AI Interview Coach', company: 'AI Coach', courses: 1, learners: 1234 }]).map((inst, idx) => (
          <div key={idx} className="cdc-instructor-item">
            <div className="cdc-instructor-avatar" style={{ background: inst.color || color || BRAND_BLUE }}>
              {inst.name?.charAt(0) || 'AI'}
            </div>
            <div className="cdc-instructor-info">
              <div className="cdc-instructor-name">{inst.name || 'AI Interview Coach'}</div>
              <div className="cdc-instructor-company">{inst.company || 'AI Coach'}</div>
              <div className="cdc-instructor-stats">{inst.courses || 1} Course{inst.courses !== 1 ? 's' : ''} · {(inst.learners || 0).toLocaleString()} learners</div>
            </div>
          </div>
        ))}
      </div>

      {/* Offered By */}
      <div className="cdc-sidebar-section">
        <h3 className="cdc-sidebar-title">Offered by</h3>
        <div className="cdc-offered-item">
          <div className="cdc-offered-logo">
            <GraduationCap size={24} color={BRAND_BLUE} />
          </div>
          <div className="cdc-offered-info">
            <div className="cdc-offered-name">{BRAND_NAME}</div>
            <a href="#" className="cdc-offered-link">Learn more</a>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── TESTIMONIALS ──────────────────────────────────────────────────────────────
function Testimonials({ testimonials }) {
  const defaultTestimonials = [
    { name: 'Minh T.', text: 'This course helped me ace my interview at a top tech company. The AI practice sessions are incredibly realistic.' },
    { name: 'Lan P.', text: 'Great structure and very practical. I love how I can practice anytime with the AI coach.' },
    { name: 'Hoang V.', text: 'The STAR method training is excellent. I feel much more confident now.' },
    { name: 'Thu H.', text: 'Best interview prep course I have taken. Highly recommended!' },
  ];

  const avatars = ['#667eea', '#f093fb', '#4facfe', '#43e97b'];

  return (
    <div className="cdc-testimonials-section">
      <div className="cdc-testimonials-inner">
        <h2>Why people choose this course for their career</h2>
        <div className="cdc-testimonials-grid">
          {(testimonials || defaultTestimonials).map((t, idx) => (
            <div key={idx} className="cdc-testimonial-card">
              <div className="cdc-testimonial-avatar" style={{ background: avatars[idx % avatars.length] }}>
                {t.name?.charAt(0) || 'L'}
              </div>
              <div className="cdc-testimonial-name">{t.name}</div>
              <div className="cdc-testimonial-text">"{t.text}"</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── PROMO CARDS ──────────────────────────────────────────────────────────────
function PromoCards() {
  return (
    <div className="cdc-promo-section">
      <div className="cdc-promo-card cdc-promo-blue">
        <div className="cdc-promo-logo">
          <GraduationCap size={20} color={BRAND_BLUE} />
          <span>{BRAND_NAME}</span>
        </div>
        <div className="cdc-promo-title">Open new doors with AI Coaching</div>
        <div className="cdc-promo-sub">Get personalized interview prep with AI-powered practice sessions and feedback</div>
        <a href="#" className="cdc-promo-link">Learn more →</a>
      </div>
      <div className="cdc-promo-card cdc-promo-dark">
        <div className="cdc-promo-title">Advance your career today</div>
        <div className="cdc-promo-sub">Master interview skills with our AI-powered platform</div>
        <a href="#" className="cdc-promo-link">Explore courses →</a>
      </div>
      <div className="cdc-promo-card cdc-promo-light">
        <div className="cdc-promo-title">Join thousands of successful learners</div>
        <div className="cdc-promo-sub">Our AI coaching has helped thousands ace their interviews</div>
        <a href="#" className="cdc-promo-link">Start learning →</a>
      </div>
    </div>
  );
}

function buildProfileSummary(user) {
  const cvProfile = user?.cv_profile || {};
  const skills = cvProfile.skills || user?.skills || [];
  return {
    name: user?.full_name || user?.name || 'there',
    targetRole: user?.target_role || cvProfile.target_role || 'your target role',
    experience: user?.years_experience ?? user?.years_of_experience ?? cvProfile.years_experience ?? 0,
    hasCv: Boolean(user?.cv_filename || user?.cv_summary || cvProfile.summary),
    skills: Array.isArray(skills) ? skills.slice(0, 6) : [],
  };
}

function lessonKind(lesson, idx = 0) {
  const raw = String(lesson?.lesson_type || lesson?.content_type || '').toLowerCase();
  if (raw.includes('practice') || idx === 3 || idx === 4) return 'Practice';
  if (raw.includes('summary') || idx === 5) return 'Summary';
  if (raw.includes('checkpoint')) return 'Video practice';
  return 'Video';
}

function lessonFocusText(lesson) {
  return lesson?.description || `Bài học này tập trung vào: ${lesson?.title || 'nội dung chính của khóa học'}. Hãy ghi nhớ mục tiêu chính, chuẩn bị một ví dụ cá nhân, và luyện cách trình bày câu trả lời thật ngắn gọn nhưng có bằng chứng.`;
}

function coachReplyFor(question, path, user) {
  const profile = buildProfileSummary(user);
  const text = String(question || '').toLowerCase();
  const title = path?.name || 'this learning path';
  if (text.includes('fit') || text.includes('right') || text.includes('phù hợp')) {
    return `${title} looks useful for ${profile.targetRole}. It is especially relevant if you want structured interview answers, clearer examples, and more confident delivery.`;
  }
  if (text.includes('time') || text.includes('long') || text.includes('bao lâu')) {
    return `Plan for about ${path?.estimated_hours || 3} focused hours. A good rhythm is one lesson, one practice answer, then a short reflection after each session.`;
  }
  if (text.includes('start') || text.includes('bắt đầu')) {
    return `Start with lesson 1, then write one answer from your real experience. If you have a CV uploaded, reuse projects and achievements from it so your answers sound specific.`;
  }
  return `For ${profile.name}, I would use ${title} as a practical prep track: skim the lessons first, pick 2-3 weak spots, then practice answers against your target role: ${profile.targetRole}.`;
}

function AiCoachModal({ open, pathId, path, user, onClose }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    const profile = buildProfileSummary(user);
    setMessages([
      {
        role: 'coach',
        text: `Hi ${profile.name}. I can help you decide how to use "${path?.name || 'this course'}" for ${profile.targetRole}. Ask me about fit, time, or how to start.`,
      },
    ]);
    setDraft('');
  }, [open, path?.name, user]);

  if (!open) return null;

  const send = async (preset) => {
    const question = (preset || draft).trim();
    if (!question) return;
    const outgoing = [...messages, { role: 'user', text: question }];
    setMessages([...outgoing, { role: 'coach', text: 'Đang suy nghĩ...' }]);
    setDraft('');
    setSending(true);
    try {
      const result = await askLearningPathCoach(pathId, { question, conversation: messages });
      setMessages([...outgoing, { role: 'coach', text: result?.answer || coachReplyFor(question, path, user) }]);
    } catch (err) {
      console.error('AI coach failed:', err);
      setMessages([...outgoing, { role: 'coach', text: coachReplyFor(question, path, user) }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="cdc-ai-backdrop" onClick={onClose}>
      <section className="cdc-ai-chat" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="AI Coach">
        <div className="cdc-ai-head">
          <div>
            <span>AI Coach</span>
            <h3>Ask about this course</h3>
          </div>
          <button onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="cdc-ai-messages">
          {messages.map((message, idx) => (
            <div key={idx} className={`cdc-ai-msg ${message.role}`}>
              {message.text}
            </div>
          ))}
        </div>
        <div className="cdc-ai-prompts">
          {['Is this right for me?', 'How should I start?', 'How long will this take?'].map((prompt) => (
            <button key={prompt} onClick={() => send(prompt)} disabled={sending}>{prompt}</button>
          ))}
        </div>
        <div className="cdc-ai-input">
          <input value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') send(); }} placeholder="Ask the AI coach..." disabled={sending} />
          <button onClick={() => send()} disabled={sending}>{sending ? '...' : 'Send'}</button>
        </div>
      </section>
    </div>
  );
}

function FitAnalysisModal({ open, pathId, path, user, lessons, onClose }) {
  const [activeStep, setActiveStep] = useState(0);
  const [done, setDone] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const requestedFitKeyRef = useRef('');
  const profile = buildProfileSummary(user);
  const category = String(path?.category || 'general').replace(/_/g, ' ');
  const defaultSteps = [
    { title: 'Reading your profile', detail: profile.hasCv ? 'CV profile found and included in the match.' : 'No CV profile found, using account goals and course signals.' },
    { title: 'Checking target role fit', detail: `${path?.name || 'This path'} supports ${profile.targetRole} preparation through ${category} practice.` },
    { title: 'Comparing skill coverage', detail: profile.skills.length ? `Detected skills: ${profile.skills.join(', ')}.` : 'No extracted skills yet, so this course can serve as a structured baseline.' },
    { title: 'Reviewing lesson depth', detail: `${lessons?.length || 0} lessons, about ${path?.estimated_hours || 3} hours, ${path?.difficulty || 'intermediate'} difficulty.` },
    { title: 'Recommendation', detail: `Recommended if your next interview requires clearer stories, structured answers, or confidence under follow-up questions.` },
  ];
  const steps = analysis?.steps?.length ? analysis.steps : defaultSteps;

  useEffect(() => {
    if (!open) {
      requestedFitKeyRef.current = '';
      return;
    }
    const requestKey = `${pathId}:${user?.user_id || user?.email || 'anonymous'}`;
    if (requestedFitKeyRef.current === requestKey) return;
    requestedFitKeyRef.current = requestKey;
    setAnalysis(null);
    analyzeLearningPathFit(pathId, { language: 'vi' })
      .then((result) => setAnalysis(result))
      .catch((err) => {
        console.error('Course fit analysis failed:', err);
        requestedFitKeyRef.current = '';
      });
  }, [open, pathId, user?.email, user?.user_id]);

  useEffect(() => {
    if (!open) return;
    setActiveStep(0);
    setDone(false);
    const interval = setInterval(() => {
      setActiveStep((prev) => {
        if (prev >= steps.length - 1) {
          clearInterval(interval);
          setDone(true);
          return prev;
        }
        return prev + 1;
      });
    }, 850);
    return () => clearInterval(interval);
  }, [open, steps.length, analysis]);

  if (!open) return null;

  return (
    <div className="cdc-ai-backdrop" onClick={onClose}>
      <section className="cdc-fit-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Course fit analysis">
        <div className="cdc-ai-head">
          <div>
            <span>Course Fit Analysis</span>
          <h3>Is this right for you?</h3>
          </div>
          <button onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="cdc-fit-summary">
          <strong>{done ? (analysis?.verdict || 'Phù hợp') : 'Đang phân tích...'}</strong>
          <p>{done ? (analysis?.summary || `Course này là một sprint luyện phỏng vấn thực tế cho ${profile.targetRole}.`) : 'Đang kiểm tra hồ sơ, CV, tiến độ học hiện tại, mục tiêu nghề nghiệp và cấu trúc bài học.'}</p>
          {done && typeof analysis?.score === 'number' && <span className="cdc-fit-score">{analysis.score}/100</span>}
        </div>
        <div className="cdc-fit-steps">
          {steps.map((step, idx) => {
            const complete = idx < activeStep || done;
            const active = idx === activeStep && !done;
            return (
              <div key={step.title} className={`cdc-fit-step ${complete ? 'complete' : ''} ${active ? 'active' : ''}`}>
                <span className="cdc-step-status">{complete ? <CheckCircle size={17} /> : <span className="cdc-mini-spinner" />}</span>
                <div>
                  <h4>{step.title}</h4>
                  {(idx <= activeStep || done) && <p>{step.detail}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function LessonPreviewModal({ lesson, index, lessons, path, progressPercent, completedCount, totalLessons, enrolled, onClose, onStart, onSelectLesson }) {
  if (!lesson) return null;
  const kind = lessonKind(lesson, index);
  const previewMinutes = Math.min(3, Math.max(2, Math.ceil((lesson.estimated_minutes || 15) * 0.15)));
  return (
    <div className="cdc-ai-backdrop" onClick={onClose}>
      <section className="cdc-lesson-modal cdc-course-player-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Course table of contents">
        <aside className="cdc-player-side">
          <div className="cdc-player-course-card">
            <h3>{path?.name || 'Learning Path'}</h3>
            <p>{completedCount}/{totalLessons} learning items</p>
            <div className="cdc-player-progress"><span style={{ width: `${progressPercent || 0}%` }} /></div>
            <strong>{progressPercent || 0}%</strong>
            <div className="cdc-player-stars"><Star size={14} /><Star size={14} /><Star size={14} /></div>
            {!enrolled && <button onClick={onStart}><Lock size={15} /> Unlock full access</button>}
          </div>
          <div className="cdc-player-side-head">
            <h4>{path?.name || 'Course content'}</h4>
          </div>
          <div className="cdc-player-list">
            {(lessons || []).map((item, idx) => (
              <button
                key={item.lesson_id || idx}
                className={`cdc-player-list-item ${idx === index ? 'active' : ''}`}
                onClick={() => onSelectLesson?.(item, idx)}
              >
                <span>{item.title || `Lesson ${idx + 1}`}</span>
                <small>{lessonKind(item, idx)} · {item.estimated_minutes || 15} min</small>
              </button>
            ))}
            <div className="cdc-player-checkpoint">
              <strong>Stage Interview Practice</strong>
              <small>Video practice · Section checkpoint</small>
            </div>
          </div>
        </aside>
        <main className="cdc-player-main">
          <div className="cdc-player-topbar">
            <div>
              <span>{kind} · Lesson {index + 1}</span>
              <h3>{lesson.title || `Lesson ${index + 1}`}</h3>
            </div>
          <button onClick={onClose} aria-label="Close">×</button>
          </div>
          <div className="cdc-video-shell">
            <div className="cdc-video-unavailable">{kind === 'Video' ? `${previewMinutes}-minute video preview` : `${kind} preview`}</div>
            <div className="cdc-video-controls">
              <PlayCircle size={20} />
              <div className="cdc-video-bar"><span /></div>
              <small>0:00 / {String(previewMinutes).padStart(2, '0')}:00 preview</small>
            </div>
          </div>
          <div className="cdc-player-tabs">
            {['Save note', 'Transcript', 'Notes', 'Downloads', 'Exercises'].map((tab) => <button key={tab}>{tab}</button>)}
          </div>
          <article className="cdc-player-lesson-copy">
            <h4>{lesson.title || `Lesson ${index + 1}`}</h4>
            <p>{lessonFocusText(lesson)}</p>
          </article>
          <button className="cdc-player-primary" onClick={onStart}>
            {enrolled ? 'Open full lesson' : 'Complete checks first'}
          </button>
        </main>
      </section>
    </div>
  );
}

// ─── MAIN PAGE ───────────────────────────────────────────────────────────────
export default function CourseDetailPage() {
  const { pathId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canUse, recordUsage } = useSubscription();
  const [showPaywall, setShowPaywall] = useState(false);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [error, setError] = useState('');
  const [courseData, setCourseData] = useState(null);
  const [pathInfo, setPathInfo] = useState(null);
  const [activeTab, setActiveTab] = useState('about');
  const [showCoach, setShowCoach] = useState(false);
  const [showFitAnalysis, setShowFitAnalysis] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState(null);

  useEffect(() => {
    loadCourseData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathId]);

  const loadCourseData = async () => {
    setLoading(true);
    setError('');
    try {
      const pathResult = await getLearningPath(pathId);
      setPathInfo(pathResult);

      const detailResult = await getLearningPathDetail(pathId);
      setCourseData(detailResult);

      if (detailResult?.progress?.status !== 'not_started') {
        setEnrolled(true);
      }
    } catch (err) {
      setError('Failed to load course information.');
      console.error('Error loading course:', err);
    } finally {
      setLoading(false);
    }
  };

  const getFirstLessonId = (detail = courseData) => (
    detail?.progress?.current_lesson_id ||
    detail?.lessons?.find((item) => !item?.is_completed)?.lesson?.lesson_id ||
    detail?.lessons?.[0]?.lesson?.lesson_id
  );

  const openCourseLesson = async (detail = courseData) => {
    const lessonId = getFirstLessonId(detail);
    if (lessonId) {
      await getLesson(pathId, lessonId).catch(() => null);
      navigate(`/learning-paths/${pathId}/lesson/${lessonId}`);
      return;
    }
    navigate(`/course/${pathId}`);
  };

  const handleEnroll = async () => {
    if (!user) {
      navigate('/auth', { state: { from: `/course/${pathId}` } });
      return;
    }

    setEnrolling(true);
    setError('');
    try {
      await enrollLearningPath(pathId);
      setEnrolled(true);
      const detailResult = await getLearningPathDetail(pathId);
      setCourseData(detailResult);
      await openCourseLesson(detailResult);
    } catch (err) {
      const errMsg = err?.message || '';
      if (errMsg.includes('401') || errMsg.includes('đăng nhập') || errMsg.includes('hết hạn')) {
        navigate('/auth', { state: { from: `/course/${pathId}` } });
        return;
      }
      setError('Failed to enroll. Please try again.');
    } finally {
      setEnrolling(false);
    }
  };

  const handleContinue = () => {
    if (!user) {
      navigate('/auth', { state: { from: `/learning-paths/${pathId}` } });
      return;
    }
    openCourseLesson();
  };

  const handleStartSelectedLesson = async () => {
    if (!selectedLesson?.lesson?.lesson_id && !selectedLesson?.lesson_id) return;
    const lessonId = selectedLesson.lesson?.lesson_id || selectedLesson.lesson_id;
    if (!user) {
      navigate('/auth', { state: { from: `/course/${pathId}` } });
      return;
    }
    if (!enrolled) {
      setEnrolling(true);
      try {
        await enrollLearningPath(pathId);
        setEnrolled(true);
        const detailResult = await getLearningPathDetail(pathId);
        setCourseData(detailResult);
      } catch (err) {
        console.error('Enroll before lesson failed:', err);
        setError('Failed to enroll. Please try again.');
        setEnrolling(false);
        return;
      } finally {
        setEnrolling(false);
      }
    }
    if (!canUse('lessons')) { setShowPaywall(true); return; }
    recordUsage('lessons');
    navigate(`/learning-paths/${pathId}/lesson/${lessonId}`);
  };

  if (loading) {
    return (
      <div className="cdc-loading">
        <div className="cdc-spinner" />
        <span>Loading course...</span>
      </div>
    );
  }

  if (error || !pathInfo) {
    return (
      <AppShell>
        <div className="cdc-error-container">
          <div className="cdc-error-icon"><GraduationCap size={64} /></div>
          <h2>Course not found</h2>
          <p>{error || 'This course does not exist or has been removed.'}</p>
          <button className="cdc-back-btn" onClick={() => navigate('/learning-paths')}>
            <ArrowLeft size={18} />
            Back to courses
          </button>
        </div>
      </AppShell>
    );
  }

  const path = pathInfo.path || pathInfo;
  const color = path.color || BRAND_BLUE;
  const lessons = courseData?.lessons || [];
  const completedCount = courseData?.completed_lessons || 0;
  const totalLessons = courseData?.total_lessons || lessons.length;
  const progressPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
  const lessonItems = lessons.map((l) => ({
    ...l.lesson,
    lesson_id: l.lesson?.lesson_id,
  }));

  return (
    <div className="cdc-page">
      {/* Top Nav */}
      <TopNav 
        category="Interview Prep" 
        subcategory={path.category || 'Courses'} 
        onBack={() => navigate('/learning-paths')}
      />

      {/* Hero Section */}
      <HeroSection
        courseName={path.name}
        description={path.description}
        rating={4.7}
        reviewCount={234}
        enrolledCount={12453}
        duration={`${path.estimated_hours || 2.5} hours`}
        difficulty={path.difficulty || 'Intermediate'}
        color={color}
        enrolled={enrolled}
        progressPercent={progressPercent}
        onEnroll={handleEnroll}
        onContinue={handleContinue}
        onAskCoach={() => setShowCoach(true)}
        onAnalyzeFit={() => setShowFitAnalysis(true)}
        enrolling={enrolling}
      />

      {/* Course Tabs */}
      <CourseTabs 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
      />

      {/* Main Content - Full Width */}
      <div className="cdc-content-wrapper">
        <div className="cdc-content-layout">
          {/* Left Column */}
          <div className="cdc-content-left">
            <section id="section-about">
              <WhatYouLearn 
                learningGoals={path.learning_goals}
                color={color}
              />
              <SkillsTags skills={path.skills} />
              <DetailsToKnow language="English & Vietnamese" />
            </section>

            <section id="section-courses">
              <div className="cdc-section">
                <h2 className="cdc-section-title">
                  {totalLessons} Lesson{totalLessons !== 1 ? 's' : ''}
                </h2>
                <CourseList 
                  lessons={lessonItems}
                  onLessonClick={(lesson, idx) => setSelectedLesson({ ...lesson, index: idx })}
                />
              </div>
            </section>
          </div>

          {/* Right Sidebar */}
          <div className="cdc-content-right">
            <Sidebar 
              instructors={[{ name: 'AI Interview Coach', company: BRAND_NAME }]}
              color={color}
            />
          </div>
        </div>
      </div>

      {/* Testimonials */}
      <section id="section-testimonials">
        <Testimonials />
      </section>

      {/* Promo Cards */}
      <PromoCards />

      <AiCoachModal
        open={showCoach}
        pathId={pathId}
        path={path}
        user={user}
        onClose={() => setShowCoach(false)}
      />
      <FitAnalysisModal
        open={showFitAnalysis}
        pathId={pathId}
        path={path}
        user={user}
        lessons={lessons}
        onClose={() => setShowFitAnalysis(false)}
      />
      <LessonPreviewModal
        lesson={selectedLesson}
        index={selectedLesson?.index || 0}
        lessons={lessonItems}
        path={path}
        progressPercent={progressPercent}
        completedCount={completedCount}
        totalLessons={totalLessons}
        enrolled={enrolled}
        onClose={() => setSelectedLesson(null)}
        onStart={handleStartSelectedLesson}
        onSelectLesson={(lesson, idx) => setSelectedLesson({ ...lesson, index: idx })}
      />

      <style>{`
        /* Page Container */
        .cdc-page {
          min-height: 100vh;
          background: #fff;
          font-family: 'Source Sans 3', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        /* Loading */
        .cdc-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 60vh;
          gap: 16px;
          color: #636363;
        }
        .cdc-spinner {
          width: 40px;
          height: 40px;
          border: 3px solid #f0f0f0;
          border-top-color: ${BRAND_BLUE};
          border-radius: 50%;
          animation: cdc-spin 0.8s linear infinite;
        }
        @keyframes cdc-spin {
          to { transform: rotate(360deg); }
        }

        /* Error */
        .cdc-error-container {
          max-width: 500px;
          margin: 80px auto;
          text-align: center;
          padding: 40px;
        }
        .cdc-error-icon { color: #999; margin-bottom: 24px; }
        .cdc-error-container h2 { font-size: 24px; font-weight: 700; margin-bottom: 12px; color: #1f1f1f; }
        .cdc-error-container p { color: #666; margin-bottom: 24px; }
        .cdc-back-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 12px 24px;
          background: ${BRAND_BLUE};
          color: white;
          border: none;
          border-radius: 4px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
        }

        /* Top Nav */
        .cdc-top-nav {
          background: #fff;
          border-bottom: 1px solid #e0e0e0;
          padding: 0 32px;
          height: 56px;
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          color: #636363;
          position: sticky;
          top: 0;
          z-index: 100;
        }
        .cdc-brand-logo {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .cdc-brand-logo-img {
          width: 26px;
          height: 26px;
          border-radius: 7px;
          object-fit: contain;
        }
        .cdc-brand-name {
          font-size: 18px;
          font-weight: 700;
          color: ${BRAND_BLUE};
        }
        .cdc-top-nav a { color: #636363; }
        .cdc-sep { color: #ccc; }

        /* Hero */
        .cdc-hero {
          background: linear-gradient(135deg, #0f172a 0%, #1e40af 50%, #0369a1 100%);
          color: #fff;
          padding: 48px 0 0;
        }
        .cdc-hero-inner {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 32px;
          display: grid;
          grid-template-columns: 1fr 360px;
          gap: 40px;
        }
        .cdc-hero-logos { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
        .cdc-logo-icon {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          background: rgba(255,255,255,0.2);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .cdc-logo-image {
          width: 46px;
          height: 46px;
          border-radius: 10px;
          object-fit: contain;
          background: rgba(255,255,255,0.95);
          box-shadow: 0 8px 22px rgba(0,0,0,0.18);
        }
        .cdc-logo-text { font-size: 22px; font-weight: 700; letter-spacing: -0.5px; }
        .cdc-hero h1 { font-size: 32px; font-weight: 700; line-height: 1.25; margin-bottom: 16px; }
        .cdc-hero-desc { font-size: 16px; opacity: 0.9; line-height: 1.6; margin-bottom: 20px; }
        .cdc-hero-instructors { display: flex; align-items: center; gap: 10px; font-size: 14px; }
        .cdc-avatars { display: flex; }
        .cdc-avatar {
          width: 32px; height: 32px; border-radius: 50%;
          border: 2px solid rgba(255,255,255,0.5);
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 600;
          margin-right: -8px;
        }
        .cdc-instructor-link { color: #fff; opacity: 0.9; }

        .cdc-hero-right { padding-top: 0; }
        .cdc-hero-card {
          background: #fff;
          color: #1f1f1f;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 8px 32px rgba(0,0,0,0.15);
        }
        .cdc-hero-card-img {
          height: 180px;
          display: flex; align-items: center; justify-content: center;
        }
        .cdc-card-logo { 
          text-align: center;
          color: #fff;
        }
        .cdc-card-logo span { 
          display: block; 
          font-size: 12px; 
          opacity: 0.8; 
          margin-top: 8px; 
        }
        .cdc-hero-card-body { padding: 24px; }
        .cdc-enroll-btn {
          display: block; width: 100%;
          background: ${BRAND_BLUE}; color: #fff;
          border: none; border-radius: 6px;
          padding: 14px 20px;
          font-size: 16px; font-weight: 600;
          cursor: pointer; text-align: center;
          margin-bottom: 12px;
        }
        .cdc-enroll-btn:hover { background: #004ab3; }
        .cdc-enroll-btn:disabled { opacity: 0.7; cursor: not-allowed; }
        .cdc-btn-spinner {
          width: 16px; height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: cdc-spin 0.6s linear infinite;
          display: inline-block;
        }
        .cdc-enroll-sub { font-size: 12px; color: #888; text-align: center; margin-bottom: 8px; }
        .cdc-enrolled-count { font-size: 13px; font-weight: 600; text-align: center; margin-bottom: 8px; }
        .cdc-coursera-plus-badge { 
          display: flex; align-items: center; justify-content: center;
          gap: 8px; font-size: 12px; color: #666;
          margin-bottom: 16px;
        }
        .cdc-badge { 
          background: #10b981; color: #fff; 
          font-size: 10px; font-weight: 700; 
          padding: 2px 8px; border-radius: 4px; 
        }
        .cdc-hero-ask { display: flex; gap: 8px; }
        .cdc-btn-ask { 
          flex: 1;
          border: 1px solid #e0e0e0; 
          background: #f8f9fa; 
          color: #333; 
          padding: 10px 12px; 
          border-radius: 6px; 
          font-size: 13px; 
          cursor: pointer; 
        }
        .cdc-btn-ask:hover { background: #f0f0f0; }

        .cdc-progress-section { margin-bottom: 16px; }
        .cdc-progress-bar-wrapper { 
          height: 8px; 
          background: #e0e0e0; 
          border-radius: 4px; 
          overflow: hidden; 
          margin-bottom: 8px; 
        }
        .cdc-progress-fill { height: 100%; border-radius: 4px; transition: width 0.5s ease; }
        .cdc-progress-text { font-size: 12px; color: #666; text-align: center; display: block; }

        /* Stats Bar */
        .cdc-stats-bar {
          background: rgba(255,255,255,0.1);
          margin-top: 32px;
        }
        .cdc-stats-inner {
          max-width: 1200px; 
          margin: 0 auto; 
          padding: 0 32px;
          display: flex; 
        }
        .cdc-stat-item {
          flex: 1; 
          padding: 20px 24px 20px 0;
          border-right: 1px solid rgba(255,255,255,0.2);
          text-align: center;
        }
        .cdc-stat-item:last-child { border-right: none; }
        .cdc-stat-label { font-size: 15px; font-weight: 600; color: #fff; margin-bottom: 4px; }
        .cdc-stat-val { font-size: 14px; font-weight: 500; color: rgba(255,255,255,0.9); display: flex; align-items: center; justify-content: center; gap: 6px; }
        .cdc-star { color: #ffd700; }
        .cdc-stat-sub { font-size: 13px; color: rgba(255,255,255,0.75); margin-top: 2px; }

        /* Course Tabs */
        .cdc-course-tabs {
          background: rgba(15, 23, 42, 0.97);
          backdrop-filter: blur(10px);
          border-bottom: none;
          position: sticky;
          top: 56px;
          z-index: 90;
        }
        .cdc-tabs-inner { 
          max-width: 1200px; 
          margin: 0 auto; 
          padding: 0 32px; 
          display: flex; 
        }
        .cdc-tab-link {
          padding: 16px 24px; 
          font-size: 14px; font-weight: 600; 
          color: rgba(255,255,255,0.7);
          border-bottom: 3px solid transparent; 
          cursor: pointer;
          transition: all 0.2s;
        }
        .cdc-tab-link.active, .cdc-tab-link:hover { 
          color: #38bdf8; 
          border-bottom-color: #38bdf8; 
        }

        /* Content Wrapper - Full Width */
        .cdc-content-wrapper {
          background: #fff;
          padding: 40px 0;
        }
        .cdc-content-layout {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 32px;
          display: grid;
          grid-template-columns: 1fr 320px;
          gap: 48px;
        }
        .cdc-content-left { min-width: 0; }

        /* Section */
        .cdc-section { margin-bottom: 40px; }
        .cdc-section-title { font-size: 22px; font-weight: 700; color: #1f1f1f; margin-bottom: 20px; }

        /* Learn Grid */
        .cdc-learn-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 32px; }
        .cdc-learn-item { display: flex; gap: 12px; align-items: flex-start; font-size: 15px; line-height: 1.5; }
        .cdc-check { color: ${BRAND_BLUE}; font-size: 18px; flex-shrink: 0; margin-top: 2px; }

        /* Tags */
        .cdc-tags-wrap { display: flex; flex-wrap: wrap; gap: 10px; }
        .cdc-tag {
          border: 1px solid #e0e0e0; 
          border-radius: 20px;
          padding: 6px 16px; 
          font-size: 14px; 
          color: #333;
          background: #fafafa;
        }

        /* Details */
        .cdc-details-grid { display: flex; gap: 48px; }
        .cdc-detail-item { display: flex; flex-direction: column; gap: 6px; }
        .cdc-detail-icon { margin-bottom: 4px; }
        .cdc-detail-title { font-size: 14px; font-weight: 700; display: flex; align-items: center; }
        .cdc-detail-sub { font-size: 13px; color: #666; }
        .cdc-detail-sub a { color: ${BRAND_BLUE}; }

        /* Course List */
        .cdc-course-list { border: 1px solid #e8e8e8; border-radius: 8px; overflow: hidden; }
        .cdc-course-item { 
          display: flex; align-items: center; 
          padding: 16px 20px; 
          border-bottom: 1px solid #eee; 
          gap: 16px; 
          cursor: pointer;
          transition: background 0.15s;
        }
        .cdc-course-item:last-child { border-bottom: none; }
        .cdc-course-item:hover { background: #f8f9fa; }
        .cdc-course-thumb {
          width: 56px; height: 56px; 
          border-radius: 8px; 
          flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          color: #fff;
        }
        .cdc-course-info { flex: 1; }
        .cdc-course-name { font-size: 15px; font-weight: 600; color: #1f1f1f; margin-bottom: 4px; }
        .cdc-course-meta { font-size: 13px; color: #888; }
        .cdc-course-chevron { color: #ccc; font-size: 16px; }
        .cdc-course-cert { background: #fffef5; }
        .cdc-course-cert .cdc-course-name { color: #1f1f1f; }

        /* Sidebar */
        .cdc-content-right { position: sticky; top: 120px; height: fit-content; }
        .cdc-sidebar {}
        .cdc-sidebar-section { margin-bottom: 28px; }
        .cdc-sidebar-title { font-size: 16px; font-weight: 700; margin-bottom: 16px; }
        .cdc-instructor-item { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 16px; }
        .cdc-instructor-avatar { 
          width: 44px; height: 44px; border-radius: 50%; 
          background: ${BRAND_BLUE}; flex-shrink: 0; 
          display: flex; align-items: center; justify-content: center; 
          color: #fff; font-weight: 700; font-size: 16px; 
        }
        .cdc-instructor-info { flex: 1; }
        .cdc-instructor-name { font-size: 14px; font-weight: 600; color: ${BRAND_BLUE}; margin-bottom: 2px; }
        .cdc-instructor-company { font-size: 12px; color: #666; }
        .cdc-instructor-stats { font-size: 12px; color: #888; margin-top: 4px; }
        .cdc-offered-item { display: flex; gap: 12px; align-items: center; }
        .cdc-offered-logo { 
          width: 48px; height: 48px; 
          background: #f0f4ff; 
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
        }
        .cdc-offered-info .cdc-offered-name { font-size: 14px; font-weight: 600; margin-bottom: 2px; }
        .cdc-offered-link { font-size: 12px; color: ${BRAND_BLUE}; }

        /* Testimonials */
        .cdc-testimonials-section { 
          padding: 48px 0; 
          background: #f8f9fc;
        }
        .cdc-testimonials-inner { 
          max-width: 1200px; 
          margin: 0 auto; 
          padding: 0 32px; 
        }
        .cdc-testimonials-inner h2 { font-size: 22px; font-weight: 700; margin-bottom: 24px; }
        .cdc-testimonials-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
        .cdc-testimonial-card { 
          background: #fff; 
          border-radius: 10px; 
          padding: 20px; 
          box-shadow: 0 2px 8px rgba(0,0,0,0.06);
        }
        .cdc-testimonial-avatar { 
          width: 48px; height: 48px; border-radius: 50%; 
          margin-bottom: 12px; 
          display: flex; align-items: center; justify-content: center; 
          font-weight: 700; font-size: 18px; color: #fff; 
        }
        .cdc-testimonial-name { font-size: 14px; font-weight: 700; margin-bottom: 12px; }
        .cdc-testimonial-text { font-size: 13px; color: #555; line-height: 1.6; }

        /* Promo */
        .cdc-promo-section { 
          max-width: 1200px; 
          margin: 0 auto; 
          padding: 40px 32px;
          display: grid; 
          grid-template-columns: repeat(3, 1fr); 
          gap: 20px; 
        }
        .cdc-promo-card { 
          border-radius: 10px; 
          padding: 24px; 
          min-height: 180px;
        }
        .cdc-promo-blue { background: #e8f0fe; }
        .cdc-promo-dark { background: linear-gradient(135deg, #0f172a, #1e40af); color: #fff; }
        .cdc-promo-light { background: #f5f5f5; }
        .cdc-promo-logo { 
          display: flex; align-items: center; gap: 8px;
          font-size: 14px; font-weight: 700; 
          color: ${BRAND_BLUE}; 
          margin-bottom: 12px; 
        }
        .cdc-promo-title { 
          font-size: 16px; font-weight: 700; 
          margin-bottom: 8px; line-height: 1.4;
          color: #1f1f1f;
        }
        .cdc-promo-dark .cdc-promo-title { color: #fff; }
        .cdc-promo-sub { 
          font-size: 13px; 
          color: #666; 
          margin-bottom: 16px;
          line-height: 1.5;
        }
        .cdc-promo-dark .cdc-promo-sub { color: rgba(255,255,255,0.8); }
        .cdc-promo-link { color: ${BRAND_BLUE}; font-size: 14px; font-weight: 600; }
        .cdc-promo-dark .cdc-promo-link { color: #fff; }

        /* Professional detail refresh */
        .cdc-page {
          background: #f8fafc;
          color: #0f172a;
          font-family: Inter, 'Source Sans 3', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }
        .cdc-top-nav {
          height: 54px;
          border-bottom: 1px solid #e2e8f0;
          background: rgba(255,255,255,0.92);
          backdrop-filter: blur(14px);
          color: #64748b;
          box-shadow: 0 1px 0 rgba(15,23,42,0.03);
        }
        .cdc-top-back {
          border: 0;
          background: transparent;
          color: #0f172a;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 10px;
          border-radius: 9px;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }
        .cdc-top-back:hover {
          background: #eff6ff;
          color: ${BRAND_BLUE};
        }
        .cdc-sep {
          color: #cbd5e1;
        }
        .cdc-hero {
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(circle at 14% 8%, rgba(56,189,248,0.16), transparent 28%),
            radial-gradient(circle at 92% 0%, rgba(99,102,241,0.13), transparent 28%),
            linear-gradient(180deg, #ffffff 0%, #eef6ff 100%);
          color: #0f172a;
          padding: 42px 0 0;
          border-bottom: 1px solid #dbeafe;
        }
        .cdc-hero-inner {
          grid-template-columns: minmax(0, 1fr) 350px;
          align-items: start;
          gap: 52px;
        }
        .cdc-kicker {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 18px;
          padding: 6px 8px 6px 12px;
          border: 1px solid #dbeafe;
          border-radius: 999px;
          background: #fff;
          color: #2563eb;
          font-size: 12px;
          font-weight: 800;
          box-shadow: 0 6px 18px rgba(15,23,42,0.05);
        }
        .cdc-kicker strong {
          border-radius: 999px;
          background: #eff6ff;
          color: #0f172a;
          padding: 4px 8px;
          text-transform: capitalize;
        }
        .cdc-hero-logos {
          margin-bottom: 18px;
        }
        .cdc-logo-image {
          width: 40px;
          height: 40px;
          border: 1px solid #dbeafe;
          box-shadow: 0 8px 20px rgba(15,23,42,0.08);
        }
        .cdc-logo-text {
          color: #1e40af;
          font-size: 18px;
          font-weight: 900;
          letter-spacing: 0;
        }
        .cdc-hero h1 {
          max-width: 760px;
          margin: 0 0 16px;
          color: #0f172a;
          font-size: 42px;
          line-height: 1.08;
          font-weight: 900;
          letter-spacing: 0;
        }
        .cdc-hero-desc {
          max-width: 760px;
          margin-bottom: 20px;
          color: #475569;
          font-size: 17px;
          line-height: 1.7;
          opacity: 1;
        }
        .cdc-hero-instructors {
          color: #475569;
        }
        .cdc-instructor-link {
          color: ${BRAND_BLUE};
          opacity: 1;
          font-weight: 800;
        }
        .cdc-avatar {
          border-color: #fff;
          color: #fff;
          box-shadow: 0 4px 12px rgba(15,23,42,0.14);
        }
        .cdc-hero-metrics {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 22px;
        }
        .cdc-hero-metrics span {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          min-height: 34px;
          padding: 0 12px;
          border: 1px solid #dbeafe;
          border-radius: 999px;
          background: rgba(255,255,255,0.82);
          color: #334155;
          font-size: 13px;
          font-weight: 800;
        }
        .cdc-hero-card {
          border: 1px solid #dbeafe;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 24px 60px rgba(15,23,42,0.16);
        }
        .cdc-hero-card-img {
          height: 150px;
        }
        .cdc-card-logo span {
          font-size: 13px;
          font-weight: 800;
          opacity: 0.92;
        }
        .cdc-hero-card-body {
          padding: 22px;
        }
        .cdc-enroll-btn {
          min-height: 52px;
          border-radius: 11px;
          font-size: 15px;
          font-weight: 900;
          box-shadow: 0 10px 22px rgba(0,86,210,0.24);
        }
        .cdc-enroll-btn span {
          margin-top: 2px;
        }
        .cdc-enroll-sub {
          color: #64748b;
          font-size: 13px;
          line-height: 1.45;
        }
        .cdc-enrolled-count {
          color: #0f172a;
          font-size: 13px;
        }
        .cdc-coursera-plus-badge {
          padding: 10px 12px;
          border-radius: 10px;
          background: #f0fdf4;
          color: #166534;
        }
        .cdc-badge {
          border-radius: 999px;
        }
        .cdc-btn-ask {
          border-color: #dbe3ef;
          background: #f8fafc;
          border-radius: 10px;
          color: #0f172a;
          font-weight: 800;
        }
        .cdc-stats-bar {
          margin-top: 38px;
          background: transparent;
        }
        .cdc-stats-inner {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 12px;
          padding-bottom: 24px;
        }
        .cdc-stat-item {
          border: 1px solid #dbeafe;
          border-radius: 14px;
          background: rgba(255,255,255,0.86);
          padding: 14px 12px;
          box-shadow: 0 8px 22px rgba(15,23,42,0.05);
        }
        .cdc-stat-label,
        .cdc-stat-val {
          color: #0f172a;
        }
        .cdc-stat-sub {
          color: #64748b;
        }
        .cdc-course-tabs {
          top: 54px;
          background: rgba(255,255,255,0.94);
          border-bottom: 1px solid #e2e8f0;
        }
        .cdc-tabs-inner {
          gap: 4px;
        }
        .cdc-tab-link {
          color: #475569;
          border-bottom-width: 2px;
          font-weight: 800;
        }
        .cdc-tab-link.active,
        .cdc-tab-link:hover {
          color: ${BRAND_BLUE};
          border-bottom-color: ${BRAND_BLUE};
        }
        .cdc-content-wrapper {
          background: #f8fafc;
          padding: 44px 0 28px;
        }
        .cdc-content-layout {
          grid-template-columns: minmax(0, 1fr) 300px;
          gap: 36px;
        }
        .cdc-section,
        .cdc-sidebar-section {
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          background: #fff;
          padding: 24px;
          box-shadow: 0 10px 28px rgba(15,23,42,0.045);
        }
        .cdc-section-title,
        .cdc-sidebar-title {
          color: #0f172a;
          font-size: 20px;
          font-weight: 900;
          letter-spacing: 0;
        }
        .cdc-learn-grid {
          gap: 12px;
        }
        .cdc-learn-item {
          padding: 13px 14px;
          border: 1px solid #eef2f7;
          border-radius: 12px;
          background: #f8fafc;
          color: #334155;
          font-size: 14px;
        }
        .cdc-check {
          width: 22px;
          height: 22px;
          border-radius: 999px;
          background: #eff6ff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: 900;
        }
        .cdc-tags-wrap {
          gap: 9px;
        }
        .cdc-tag {
          border-color: #dbeafe;
          background: #eff6ff;
          color: #1e40af;
          font-size: 13px;
          font-weight: 800;
        }
        .cdc-details-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        .cdc-detail-item {
          border: 1px solid #eef2f7;
          border-radius: 13px;
          background: #f8fafc;
          padding: 16px;
        }
        .cdc-detail-title {
          color: #0f172a;
          font-weight: 900;
        }
        .cdc-course-list {
          border: 0;
          border-radius: 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          overflow: visible;
        }
        .cdc-course-item {
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          background: #fff;
          padding: 14px 16px;
          gap: 14px;
          box-shadow: 0 6px 16px rgba(15,23,42,0.035);
        }
        .cdc-course-item:hover {
          background: #f8fafc;
          border-color: #bfdbfe;
          transform: translateY(-1px);
        }
        .cdc-course-thumb {
          width: 48px;
          height: 48px;
          border-radius: 13px;
        }
        .cdc-course-name {
          color: #0f172a;
          font-size: 15px;
          font-weight: 900;
        }
        .cdc-course-meta {
          color: #64748b;
          font-size: 13px;
        }
        .cdc-course-chevron {
          color: #94a3b8;
          display: inline-flex;
        }
        .cdc-course-cert {
          background: #fffbeb;
          border-color: #fde68a;
        }
        .cdc-content-right {
          top: 126px;
        }
        .cdc-sidebar-section {
          margin-bottom: 16px;
        }
        .cdc-instructor-avatar,
        .cdc-offered-logo {
          border-radius: 14px;
        }
        .cdc-instructor-name {
          color: #0f172a;
          font-weight: 900;
        }
        .cdc-instructor-company,
        .cdc-instructor-stats {
          color: #64748b;
        }
        .cdc-testimonials-section {
          background: #f8fafc;
          padding: 28px 0 44px;
        }
        .cdc-testimonials-inner h2 {
          color: #0f172a;
          font-weight: 900;
        }
        .cdc-testimonial-card,
        .cdc-promo-card {
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          box-shadow: 0 10px 28px rgba(15,23,42,0.05);
        }
        .cdc-promo-section {
          padding-top: 0;
        }
        .cdc-promo-blue,
        .cdc-promo-light {
          background: #fff;
        }
        .cdc-ai-backdrop {
          position: fixed;
          inset: 0;
          z-index: 200;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          background: rgba(15, 23, 42, 0.52);
          backdrop-filter: blur(8px);
        }
        .cdc-ai-chat,
        .cdc-fit-modal,
        .cdc-lesson-modal {
          width: min(720px, 100%);
          max-height: min(86vh, 760px);
          overflow: hidden;
          border: 1px solid #dbeafe;
          border-radius: 18px;
          background: #fff;
          box-shadow: 0 30px 80px rgba(15,23,42,0.32);
          display: flex;
          flex-direction: column;
        }
        .cdc-ai-chat {
          width: min(680px, 100%);
        }
        .cdc-ai-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 20px 22px;
          border-bottom: 1px solid #eef2f7;
          background: linear-gradient(180deg, #ffffff, #f8fbff);
        }
        .cdc-ai-head span {
          display: block;
          margin-bottom: 3px;
          color: ${BRAND_BLUE};
          font-size: 12px;
          font-weight: 900;
          text-transform: uppercase;
        }
        .cdc-ai-head h3 {
          margin: 0;
          color: #0f172a;
          font-size: 20px;
          font-weight: 900;
        }
        .cdc-ai-head button {
          width: 36px;
          height: 36px;
          border: 1px solid #dbe3ef;
          border-radius: 11px;
          background: #fff;
          color: #334155;
          font-size: 22px;
          line-height: 1;
          cursor: pointer;
        }
        .cdc-ai-messages {
          flex: 1;
          overflow-y: auto;
          padding: 20px 22px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: #f8fafc;
        }
        .cdc-ai-msg {
          max-width: 82%;
          padding: 12px 14px;
          border-radius: 15px;
          font-size: 14px;
          line-height: 1.55;
        }
        .cdc-ai-msg.coach {
          align-self: flex-start;
          border: 1px solid #dbeafe;
          background: #fff;
          color: #334155;
        }
        .cdc-ai-msg.user {
          align-self: flex-end;
          background: ${BRAND_BLUE};
          color: #fff;
        }
        .cdc-ai-prompts {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          padding: 12px 22px 0;
        }
        .cdc-ai-prompts button {
          border: 1px solid #dbeafe;
          border-radius: 999px;
          background: #eff6ff;
          color: #1e40af;
          padding: 8px 11px;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }
        .cdc-ai-input {
          display: flex;
          gap: 10px;
          padding: 14px 22px 20px;
        }
        .cdc-ai-input input {
          flex: 1;
          min-width: 0;
          border: 1px solid #dbe3ef;
          border-radius: 12px;
          padding: 0 13px;
          min-height: 44px;
          outline: 0;
        }
        .cdc-ai-input button {
          border: 0;
          border-radius: 12px;
          background: ${BRAND_BLUE};
          color: #fff;
          padding: 0 18px;
          font-weight: 900;
          cursor: pointer;
        }
        .cdc-fit-summary {
          position: relative;
          margin: 18px 22px 0;
          padding: 16px;
          border: 1px solid #dbeafe;
          border-radius: 14px;
          background: #eff6ff;
        }
        .cdc-fit-summary strong {
          color: #0f172a;
          font-size: 18px;
          font-weight: 900;
        }
        .cdc-fit-summary p {
          margin: 6px 0 0;
          color: #475569;
          line-height: 1.55;
        }
        .cdc-fit-score {
          position: absolute;
          top: 14px;
          right: 14px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 58px;
          min-height: 34px;
          border-radius: 999px;
          background: #fff;
          color: ${BRAND_BLUE};
          font-weight: 900;
          box-shadow: 0 8px 18px rgba(15,23,42,0.08);
        }
        .cdc-fit-steps {
          padding: 18px 22px 22px;
          overflow-y: auto;
        }
        .cdc-fit-step {
          display: flex;
          gap: 12px;
          padding: 14px 0;
          border-bottom: 1px solid #eef2f7;
          opacity: 0.58;
        }
        .cdc-fit-step.active,
        .cdc-fit-step.complete {
          opacity: 1;
        }
        .cdc-step-status {
          width: 28px;
          height: 28px;
          border-radius: 999px;
          background: #f1f5f9;
          color: #16a34a;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .cdc-fit-step h4 {
          margin: 0;
          color: #0f172a;
          font-size: 14px;
          font-weight: 900;
        }
        .cdc-fit-step p {
          margin: 4px 0 0;
          color: #64748b;
          font-size: 13px;
          line-height: 1.5;
        }
        .cdc-mini-spinner {
          width: 16px;
          height: 16px;
          border: 2px solid #dbe3ef;
          border-top-color: ${BRAND_BLUE};
          border-radius: 999px;
          animation: cdc-spin 0.7s linear infinite;
        }
        .cdc-course-player-modal {
          width: min(1060px, 100%);
          max-height: min(90vh, 760px);
          display: grid;
          grid-template-columns: minmax(270px, 340px) minmax(0, 1fr);
          padding: 0;
        }
        .cdc-player-side {
          min-height: 0;
          overflow-y: auto;
          border-right: 1px solid #e2e8f0;
          background: #f8fafc;
        }
        .cdc-player-course-card {
          margin: 16px;
          padding: 16px;
          border: 1px solid #dbeafe;
          border-radius: 14px;
          background: #fff;
          box-shadow: 0 12px 28px rgba(15,23,42,0.06);
        }
        .cdc-player-course-card h3 {
          margin: 0 0 6px;
          color: #0f172a;
          font-weight: 900;
          font-size: 17px;
        }
        .cdc-player-course-card p {
          margin: 0 0 10px;
          color: #64748b;
          font-size: 13px;
          font-weight: 800;
        }
        .cdc-player-course-card strong {
          display: inline-block;
          margin-top: 8px;
          color: #0f172a;
          font-size: 20px;
        }
        .cdc-player-progress {
          height: 8px;
          border-radius: 999px;
          background: #e2e8f0;
          overflow: hidden;
        }
        .cdc-player-progress span {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: ${BRAND_BLUE};
        }
        .cdc-player-stars {
          display: flex;
          gap: 3px;
          margin: 8px 0 12px;
          color: #f59e0b;
        }
        .cdc-player-course-card button,
        .cdc-player-primary {
          border: 0;
          border-radius: 12px;
          background: ${BRAND_BLUE};
          color: #fff;
          min-height: 42px;
          padding: 0 14px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          font-weight: 900;
          cursor: pointer;
        }
        .cdc-player-side-head {
          padding: 4px 18px 10px;
        }
        .cdc-player-side-head h4 {
          margin: 0;
          color: #0f172a;
          font-size: 14px;
          font-weight: 900;
        }
        .cdc-player-list {
          padding: 0 10px 16px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .cdc-player-list-item {
          width: 100%;
          border: 1px solid transparent;
          border-radius: 10px;
          background: transparent;
          padding: 12px;
          text-align: left;
          cursor: pointer;
        }
        .cdc-player-list-item:hover,
        .cdc-player-list-item.active {
          border-color: #bfdbfe;
          background: #eff6ff;
        }
        .cdc-player-list-item span,
        .cdc-player-checkpoint strong {
          display: block;
          color: #0f172a;
          font-size: 14px;
          font-weight: 900;
        }
        .cdc-player-list-item small,
        .cdc-player-checkpoint small {
          display: block;
          margin-top: 4px;
          color: #64748b;
          font-size: 12px;
          font-weight: 700;
        }
        .cdc-player-checkpoint {
          margin: 8px 6px 0;
          padding: 13px 12px;
          border: 1px dashed #bfdbfe;
          border-radius: 12px;
          background: #fff;
        }
        .cdc-player-main {
          min-width: 0;
          min-height: 0;
          overflow-y: auto;
          background: #fff;
        }
        .cdc-player-topbar {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          padding: 20px 22px 16px;
          border-bottom: 1px solid #eef2f7;
        }
        .cdc-player-topbar span {
          color: ${BRAND_BLUE};
          font-size: 12px;
          font-weight: 900;
          text-transform: uppercase;
        }
        .cdc-player-topbar h3 {
          margin: 4px 0 0;
          color: #0f172a;
          font-size: 22px;
          font-weight: 900;
        }
        .cdc-player-topbar button {
          width: 36px;
          height: 36px;
          border: 1px solid #dbe3ef;
          border-radius: 11px;
          background: #fff;
          color: #334155;
          font-size: 22px;
          line-height: 1;
          cursor: pointer;
        }
        .cdc-video-shell {
          margin: 22px;
          border-radius: 14px;
          overflow: hidden;
          background: #0f172a;
          color: #fff;
          box-shadow: 0 18px 40px rgba(15,23,42,0.2);
        }
        .cdc-video-unavailable {
          aspect-ratio: 16 / 9;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #cbd5e1;
          font-weight: 900;
        }
        .cdc-video-controls {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          gap: 12px;
          align-items: center;
          padding: 12px 14px;
          background: #111827;
        }
        .cdc-video-bar {
          height: 6px;
          border-radius: 999px;
          background: #334155;
          overflow: hidden;
        }
        .cdc-video-bar span {
          display: block;
          width: 8%;
          height: 100%;
          border-radius: inherit;
          background: #60a5fa;
        }
        .cdc-player-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          padding: 0 22px 16px;
        }
        .cdc-player-tabs button {
          border: 1px solid #dbeafe;
          border-radius: 999px;
          background: #eff6ff;
          color: #1e40af;
          padding: 8px 12px;
          font-size: 12px;
          font-weight: 900;
        }
        .cdc-player-lesson-copy {
          margin: 0 22px 18px;
          padding: 18px;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          background: #f8fafc;
        }
        .cdc-player-lesson-copy h4 {
          margin: 0 0 8px;
          color: #0f172a;
          font-size: 17px;
          font-weight: 900;
        }
        .cdc-player-lesson-copy p {
          margin: 0;
          color: #475569;
          line-height: 1.65;
        }
        .cdc-player-primary {
          margin: 0 22px 24px;
        }

        /* Responsive */
        @media (max-width: 1024px) {
          .cdc-hero-inner { grid-template-columns: 1fr; }
          .cdc-content-layout { grid-template-columns: 1fr; }
          .cdc-content-right { position: static; }
          .cdc-testimonials-grid { grid-template-columns: repeat(2, 1fr); }
          .cdc-promo-section { grid-template-columns: 1fr; }
        }
        @media (max-width: 768px) {
          .cdc-stats-inner { flex-wrap: wrap; }
          .cdc-stat-item { flex: 1 1 45%; }
          .cdc-learn-grid { grid-template-columns: 1fr; }
          .cdc-details-grid { flex-wrap: wrap; }
          .cdc-testimonials-grid { grid-template-columns: 1fr; }
          .cdc-hero h1 { font-size: 24px; }
          .cdc-course-player-modal { grid-template-columns: 1fr; }
          .cdc-player-side { max-height: 42vh; border-right: 0; border-bottom: 1px solid #e2e8f0; }
        }
      `}</style>
      {showPaywall && <PaywallModal type="lessons" onClose={() => setShowPaywall(false)} />}
    </div>
  );
}
