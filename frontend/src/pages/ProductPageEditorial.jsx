import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Brain,
  Check,
  CheckCircle,
  ChevronDown,
  Clock,
  Cpu,
  Crown,
  Download,
  Edit3,
  Eye,
  FileText,
  FileBarChart,
  Gauge,
  Globe,
  GraduationCap,
  Headphones,
  HelpCircle,
  Layers,
  LayoutDashboard,
  Lightbulb,
  MessageSquare,
  Mic,
  Play,
  Plus,
  Radar,
  RefreshCw,
  ScrollText,
  Search,
  Shield,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Tv,
  Video,
  Wand2,
  Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/authContext';

const PRODUCTS = [
  {
    id: 'ai-interview',
    icon: MessageSquare,
    badge: 'Core',
    badgeColor: '#1a4a6e',
    title: 'AI Interviewer',
    tagline: 'Your always-available AI interview partner',
    description:
      'Experience a fully immersive mock interview with our AI interviewer. It asks relevant questions, listens to your answers, and follows up naturally — just like a real human interviewer. Available 24/7, in any language.',
    features: [
      'Adaptive question generation from your CV & target role',
      'Dynamic follow-up questions based on your responses',
      'STAR method guidance and prompting',
      'Support for behavioral, technical, and situational questions',
      'Multi-language support (English, Vietnamese, and more)',
      'Simulates 20+ interviewer personalities',
    ],
    gradient: 'linear-gradient(135deg, #0c2340 0%, #1a4a6e 55%, #2d8a9e 100%)',
    darkGradient: 'linear-gradient(135deg, #0c2340 0%, #153d5d 55%, #256f80 100%)',
    accentColor: '#1a4a6e',
    bgColor: 'rgba(26,74,110,0.06)',
    preview: 'ai-interview',
  },
  {
    id: 'nlp-analysis',
    icon: Brain,
    badge: 'Intelligence',
    badgeColor: '#2d8a9e',
    title: 'NLP Analysis Engine',
    tagline: 'Understand the words you speak — and how you speak them',
    description:
      'Advanced natural language processing analyzes your answers in real time. From sentiment and keyword relevance to filler word detection and speaking pace — get data-backed insights that help you refine your communication.',
    features: [
      'Real-time speech-to-text transcription',
      'Sentiment & tone analysis per answer',
      'Keyword relevance scoring against job requirements',
      'Filler word detection (um, uh, like, you know)',
      'Speaking pace (WPM) tracking with target zone',
      'Structured vs. unstructured answer detection',
    ],
    gradient: 'linear-gradient(135deg, #1a4a6e 0%, #2d8a9e 52%, #5cbdb9 100%)',
    darkGradient: 'linear-gradient(135deg, #153d5d 0%, #256f80 52%, #3ea4a0 100%)',
    accentColor: '#2d8a9e',
    bgColor: 'rgba(45,138,158,0.06)',
    preview: 'nlp-analysis',
  },
  {
    id: 'cv-review',
    icon: FileText,
    badge: 'Foundation',
    badgeColor: '#1f5f7a',
    title: 'CV Review & Scoring',
    tagline: 'Know your resume score before recruiters do',
    description:
      'Upload your CV and receive a comprehensive analysis. Our AI evaluates structure, keywords, impact statements, and relevance to your target role — then scores it against industry benchmarks.',
    features: [
      'Upload PDF or DOCX resumes instantly',
      'Overall CV score out of 10',
      'Section-by-section breakdown',
      'Keyword gap analysis against target job descriptions',
      'Strength & growth area identification',
      'ATS compatibility scoring',
    ],
    gradient: 'linear-gradient(135deg, #0c2340 0%, #1f5f7a 50%, #2d8a9e 100%)',
    darkGradient: 'linear-gradient(135deg, #0c2340 0%, #17485f 50%, #256f80 100%)',
    accentColor: '#1f5f7a',
    bgColor: 'rgba(31,95,122,0.06)',
    preview: 'cv-review',
  },
  {
    id: 'webcam-analysis',
    icon: Eye,
    badge: 'Visual',
    badgeColor: '#2d8a9e',
    title: 'Webcam Analysis',
    tagline: 'See yourself through the interviewer\'s eyes',
    description:
      'Real-time computer vision tracks eye contact, facial expressions, and posture throughout your interview. Identify unconscious habits that might hurt your impression — and fix them before the real thing.',
    features: [
      'Eye contact percentage tracking',
      'Facial expression recognition (confident, nervous, engaged)',
      'Posture & body language scoring',
      'Distraction detection (looking away, phone checks)',
      'Gaze heatmap visualization',
      'Side-by-side webcam + score overlay',
    ],
    gradient: 'linear-gradient(135deg, #1a4a6e 0%, #2d8a9e 50%, #5cbdb9 100%)',
    darkGradient: 'linear-gradient(135deg, #153d5d 0%, #256f80 50%, #3ea4a0 100%)',
    accentColor: '#2d8a9e',
    bgColor: 'rgba(45,138,158,0.06)',
    preview: 'webcam',
  },
  {
    id: 'report-feedback',
    icon: ScrollText,
    badge: 'Review',
    badgeColor: '#1f5f7a',
    title: 'Performance Reports',
    tagline: 'Every session ends with a full breakdown',
    description:
      'After each mock interview, receive a detailed performance report. From overall scores to per-question breakdowns, radar charts to actionable recommendations — everything you need to track and improve.',
    features: [
      'Overall interview score + letter grade',
      'Per-question score with AI-generated model answer',
      'Radar chart across 10+ skill dimensions',
      'Session timeline with highlight moments',
      'Comparison with previous sessions',
      'Exportable PDF report',
    ],
    gradient: 'linear-gradient(135deg, #0c2340 0%, #1a4a6e 48%, #2d8a9e 100%)',
    darkGradient: 'linear-gradient(135deg, #0c2340 0%, #153d5d 48%, #256f80 100%)',
    accentColor: '#1f5f7a',
    bgColor: 'rgba(26,74,110,0.06)',
    preview: 'report',
  },
  {
    id: 'progress-tracking',
    icon: TrendingUp,
    badge: 'Growth',
    badgeColor: '#2d8a9e',
    title: 'Progress Tracking',
    tagline: 'Watch yourself improve over every session',
    description:
      'Every session builds your profile. Track improvement across sessions, see which skills need attention, and set personal goals. Progress tracking turns scattered practice into structured growth.',
    features: [
      'Session history with score trends',
      'Skill dimension progress over time',
      'Personal best scores & streaks',
      'Goal setting per skill area',
      'Comparative benchmarks vs. peers',
      'Customizable dashboard widgets',
    ],
    gradient: 'linear-gradient(135deg, #1a4a6e 0%, #2d8a9e 50%, #5cbdb9 100%)',
    darkGradient: 'linear-gradient(135deg, #153d5d 0%, #256f80 50%, #3ea4a0 100%)',
    accentColor: '#2d8a9e',
    bgColor: 'rgba(45,138,158,0.06)',
    preview: 'progress',
  },
];

const PRODUCT_PREVIEWS = {
  'ai-interview': {
    labels: ['Behavioral', 'STAR Format', 'Follow-up', 'Technical'],
    bars: [92, 87, 78, 65],
    highlight: 'Adaptive questions based on your CV',
  },
  'nlp-analysis': {
    labels: ['Clarity', 'Sentiment', 'Relevance', 'Pace'],
    bars: [88, 91, 85, 72],
    highlight: 'Real-time NLP scoring as you speak',
  },
  'cv-review': {
    labels: ['Structure', 'Keywords', 'Impact', 'ATS Score'],
    bars: [80, 95, 70, 88],
    highlight: 'CV scored 8.4/10 — above average',
  },
  'webcam': {
    labels: ['Eye Contact', 'Posture', 'Expression', 'Engagement'],
    bars: [85, 90, 78, 82],
    highlight: 'Eye contact maintained for 82% of session',
  },
  'report': {
    labels: ['Content', 'Delivery', 'Structure', 'Confidence'],
    bars: [88, 84, 91, 79],
    highlight: 'Overall grade: A- (87/100)',
  },
  'progress': {
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    bars: [62, 71, 78, 85],
    highlight: '+23 points improvement over 4 weeks',
  },
};

const PLANS = [
  {
    id: 'free',
    name: 'Starter',
    price: '$0',
    period: 'forever',
    description: 'Perfect for getting started with interview practice.',
    accentColor: '#5c748f',
    features: [
      '3 mock interview sessions/month',
      'Basic CV upload & scoring',
      'Simple performance report',
      'Standard question bank',
      'Email support',
    ],
    notIncluded: [
      'Advanced NLP analysis',
      'Webcam eye contact tracking',
      'Adaptive question generation',
      'Progress tracking over time',
    ],
    cta: 'Get Started',
    popular: false,
  },
  {
    id: 'pro',
    name: 'Professional',
    price: '$19',
    period: '/month',
    description: 'For serious job seekers who want every advantage.',
    accentColor: '#1a4a6e',
    features: [
      'Unlimited mock interview sessions',
      'Full CV review with ATS scoring',
      'Advanced NLP analysis engine',
      'Webcam eye contact & posture tracking',
      'Full performance reports + radar charts',
      'Progress tracking & trend analysis',
      'Adaptive question generation',
      'STAR method coaching',
      'Priority support',
    ],
    notIncluded: [],
    cta: 'Start Free Trial',
    popular: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    period: 'contact us',
    description: 'For teams, bootcamps, and organizations.',
    accentColor: '#1f5f7a',
    features: [
      'Everything in Professional',
      'Team management dashboard',
      'Bulk session assignment',
      'Custom question bank & rubrics',
      'White-label reports',
      'API access',
      'Dedicated account manager',
      'SLA guarantees',
    ],
    notIncluded: [],
    cta: 'Contact Sales',
    popular: false,
  },
];

function AnimatedSection({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setVisible(true), delay);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [delay]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(40px)',
        transition: 'opacity 0.7s cubic-bezier(0.4,0,0.2,1), transform 0.7s cubic-bezier(0.4,0,0.2,1)',
      }}
    >
      {children}
    </div>
  );
}

function MiniChart({ preview }) {
  const data = PRODUCT_PREVIEWS[preview];
  if (!data) return null;
  const maxBar = Math.max(...data.bars);

  return (
    <div className="product-preview-chart">
      <div className="product-preview-chart-bars">
        {data.bars.map((val, i) => (
          <div key={i} className="product-preview-bar-wrap">
            <div
              className="product-preview-bar"
              style={{
                height: `${(val / maxBar) * 100}%`,
              }}
            />
            <span className="product-preview-bar-label">{data.labels[i]}</span>
          </div>
        ))}
      </div>
      <div className="product-preview-highlight">{data.highlight}</div>
    </div>
  );
}

export default function ProductPageEditorial() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [openFaq, setOpenFaq] = useState(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleCTA = () => {
    if (user) navigate('/dashboard');
    else navigate('/auth');
  };

  const filteredProducts =
    activeTab === 'all'
      ? PRODUCTS
      : PRODUCTS.filter((p) => {
          if (activeTab === 'core') return ['ai-interview', 'cv-review'].includes(p.id);
          if (activeTab === 'intelligence') return ['nlp-analysis', 'webcam-analysis'].includes(p.id);
          if (activeTab === 'review') return ['report-feedback', 'progress-tracking'].includes(p.id);
          return true;
        });

  const FAQS = [
    {
      q: 'How does the AI interviewer work?',
      a: 'The AI interviewer reads your uploaded CV and target role to generate relevant, personalized questions. It listens to your answers via your microphone, transcribes them in real time, and can ask intelligent follow-up questions — just like a human interviewer would.',
    },
    {
      q: 'Is webcam analysis available on all plans?',
      a: 'Eye contact and posture tracking via webcam is available on the Professional plan. The Starter plan includes text-based answer review only. Webcam features require browser permissions and work best in Chrome or Edge.',
    },
    {
      q: 'Can I practice for specific companies or roles?',
      a: 'Yes! When you set up a session, you can specify your target company, job title, and industry. The AI interviewer will tailor its questions to match the role\'s expectations and common interview patterns for that company.',
    },
    {
      q: 'How accurate is the NLP analysis?',
      a: 'Our NLP engine achieves 94%+ transcription accuracy and uses fine-tuned models for sentiment, filler word, and relevance scoring. Scores are calibrated against expert-reviewed datasets and improve over time through feedback loops.',
    },
    {
      q: 'Can I review my past sessions?',
      a: 'All sessions are stored in your profile. You can review full transcripts, watch the webcam recording (if enabled), and compare scores across sessions in the Progress section. PDF reports can be downloaded at any time.',
    },
    {
      q: 'Is my data secure?',
      a: 'Absolutely. All video and audio data is encrypted in transit (TLS) and at rest (AES-256). Webcam footage is processed locally in your browser and is never stored on our servers. You can request full data deletion at any time.',
    },
  ];

  return (
    <div className="landing-page">
      {/* Navigation */}
      <nav className={`landing-nav${scrolled ? ' scrolled' : ''}`}>
        <div className="landing-nav-inner">
          <Link to="/" className="landing-logo">
            <img className="landing-logo-image" src="/InterviewAI_Logo.png" alt="InterviewAI" />
            <span>InterviewAI</span>
          </Link>

          <div className="landing-nav-links">
            <Link to="/">Home</Link>
            <Link to="/products" style={{ color: 'var(--primary-500)', fontWeight: 600 }}>Products</Link>
          </div>

          <div className="landing-nav-actions">
            {user ? (
              <>
                <Link to="/dashboard" className="btn btn-ghost btn-sm">Dashboard</Link>
                <button className="btn btn-primary btn-sm" onClick={() => navigate('/setup')}>New Session</button>
              </>
            ) : (
              <>
                <Link to="/auth" className="btn btn-ghost btn-sm">Sign in</Link>
                <button className="btn btn-primary btn-sm" onClick={handleCTA}>Get Started</button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="product-hero">
        <div className="hero-bg-orbs">
          <div className="hero-orb hero-orb-1" />
          <div className="hero-orb hero-orb-2" />
        </div>
        <div className="product-hero-content">
          <div className="hero-badge animate-fadeIn">
            <Layers size={13} />
            <span>Product Suite</span>
          </div>
          <h1 className="hero-title animate-fadeIn stagger-1">
            The complete toolkit for<br />
            <span className="hero-title-accent">interview mastery</span>
          </h1>
          <p className="hero-subtitle animate-fadeIn stagger-2">
            Six interconnected products — from AI interviewing to webcam analysis — work
            together to give you a complete, data-driven practice experience.
          </p>
          <div className="hero-actions animate-fadeIn stagger-3">
            <button className="btn btn-primary btn-lg" onClick={handleCTA}>
              Try All Products Free
              <ArrowRight size={18} />
            </button>
            <a
              href="#products-list"
              className="btn btn-outline btn-lg"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('products-list')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Explore Products
            </a>
          </div>
        </div>
      </section>

      {/* Filter tabs */}
      <section className="product-filter-section" id="products-list">
        <div className="landing-container">
          <div className="product-filter-tabs">
            {[
              { id: 'all', label: 'All Products' },
              { id: 'core', label: 'Core Experience' },
              { id: 'intelligence', label: 'Intelligence' },
              { id: 'review', label: 'Review & Growth' },
            ].map((tab) => (
              <button
                key={tab.id}
                className={`product-filter-tab${activeTab === tab.id ? ' active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Products list */}
      <section className="landing-section">
        <div className="landing-container">
          <div className="products-list">
            {filteredProducts.map((product, i) => {
              const Icon = product.icon;
              return (
                <AnimatedSection key={product.id} delay={i * 80}>
                  <div className="product-card" id={product.id}>
                    <div className="product-card-left">
                      <div
                        className="product-card-badge"
                        style={{ background: `${product.accentColor}20`, color: product.accentColor }}
                      >
                        <Icon size={12} />
                        {product.badge}
                      </div>
                      <h2 className="product-card-title">{product.title}</h2>
                      <p className="product-card-tagline">{product.tagline}</p>
                      <p className="product-card-desc">{product.description}</p>
                      <ul className="product-card-features">
                        {product.features.map((f, j) => (
                          <li key={j}>
                            <Check size={14} style={{ color: product.accentColor, flexShrink: 0 }} />
                            {f}
                          </li>
                        ))}
                      </ul>
                      <button
                        className="btn btn-primary"
                        style={{ marginTop: '24px' }}
                        onClick={handleCTA}
                      >
                        Try This Product
                        <ArrowRight size={16} />
                      </button>
                    </div>

                    <div className="product-card-right">
                      <div
                        className="product-preview"
                        style={{ background: product.bgColor, borderColor: `${product.accentColor}20` }}
                      >
                        <div className="product-preview-header">
                          <div className="product-preview-dots">
                            <span /><span /><span />
                          </div>
                          <span className="product-preview-title">{product.title}</span>
                        </div>
                        <div className="product-preview-body">
                          <MiniChart preview={product.preview} />
                        </div>
                      </div>
                    </div>
                  </div>
                </AnimatedSection>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="landing-section landing-section-alt">
        <div className="landing-container">
          <AnimatedSection>
            <div className="landing-section-label">Pricing</div>
            <h2 className="landing-section-title">
              Simple, transparent{' '}
              <span className="landing-section-title-accent">pricing</span>
            </h2>
            <p className="landing-section-sub">
              Start free. Upgrade when you are ready. No hidden fees, no lock-in.
            </p>
          </AnimatedSection>

          <div className="pricing-grid">
            {PLANS.map((plan, i) => (
              <AnimatedSection key={plan.id} delay={i * 100}>
                <div className={`pricing-card${plan.popular ? ' pricing-card-popular' : ''}`}>
                  {plan.popular && (
                    <div className="pricing-popular-badge">
                      <Sparkles size={12} />
                      Most Popular
                    </div>
                  )}
                  <div className="pricing-header">
                    <h3 className="pricing-name" style={{ color: plan.accentColor }}>{plan.name}</h3>
                    <div className="pricing-price">
                      <span className="pricing-price-val">{plan.price}</span>
                      <span className="pricing-price-period">{plan.period}</span>
                    </div>
                    <p className="pricing-desc">{plan.description}</p>
                  </div>
                  <ul className="pricing-features">
                    {plan.features.map((f, j) => (
                      <li key={j}>
                        <CheckCircle size={14} style={{ color: plan.accentColor, flexShrink: 0 }} />
                        {f}
                      </li>
                    ))}
                    {plan.notIncluded.map((f, j) => (
                      <li key={`ni-${j}`} className="pricing-feature-not">
                        <CheckCircle size={14} style={{ color: '#94a3b8', flexShrink: 0 }} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    className={`btn ${plan.popular ? 'btn-primary' : 'btn-secondary'} btn-lg`}
                    style={{ width: '100%', marginTop: 'auto' }}
                    onClick={handleCTA}
                  >
                    {plan.cta}
                  </button>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="landing-section">
        <div className="landing-container">
          <AnimatedSection>
            <div className="landing-section-label">FAQ</div>
            <h2 className="landing-section-title">
              Frequently asked{' '}
              <span className="landing-section-title-accent">questions</span>
            </h2>
          </AnimatedSection>

          <div className="faq-list">
            {FAQS.map((faq, i) => (
              <AnimatedSection key={i} delay={i * 60}>
                <div
                  className={`faq-item${openFaq === i ? ' open' : ''}`}
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <div className="faq-question">
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={18}
                      style={{
                        transition: 'transform 0.3s ease',
                        transform: openFaq === i ? 'rotate(180deg)' : 'rotate(0)',
                        color: 'var(--primary-500)',
                        flexShrink: 0,
                      }}
                    />
                  </div>
                  <div
                    className="faq-answer"
                    style={{
                      maxHeight: openFaq === i ? '400px' : '0',
                      opacity: openFaq === i ? 1 : 0,
                      overflow: 'hidden',
                      transition: 'max-height 0.35s cubic-bezier(0.4,0,0.2,1), opacity 0.3s ease',
                    }}
                  >
                    <p>{faq.a}</p>
                  </div>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="landing-cta-section">
        <div className="landing-cta-inner">
          <AnimatedSection>
            <div className="landing-cta-glow" />
            <div className="landing-cta-badge">
              <Zap size={14} />
              All 6 products included in Pro
            </div>
            <h2 className="landing-cta-title">
              Start using every product<br />today — free
            </h2>
            <p className="landing-cta-sub">
              No credit card required. Full access to all features for your first 3 sessions.
            </p>
            <div className="landing-cta-actions">
              <button className="btn btn-white btn-lg" onClick={handleCTA}>
                Get Started Free
                <ArrowRight size={18} />
              </button>
              <Link to="/" className="btn btn-white-outline btn-lg">
                Back to Home
              </Link>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand">
            <div className="landing-logo" style={{ color: 'var(--text-secondary)' }}>
              <img className="landing-logo-image" src="/InterviewAI_Logo.png" alt="InterviewAI" />
              <span>InterviewAI</span>
            </div>
            <p>AI-powered interview practice for modern job seekers.</p>
          </div>
          <div className="landing-footer-links">
            <div className="landing-footer-col">
              <h4>Product</h4>
              <Link to="/products">All Products</Link>
              <a href="#">Pricing</a>
              <a href="#">Changelog</a>
            </div>
            <div className="landing-footer-col">
              <h4>Account</h4>
              <Link to="/auth">Sign In</Link>
              <Link to="/auth">Create Account</Link>
              <Link to="/dashboard">Dashboard</Link>
            </div>
            <div className="landing-footer-col">
              <h4>Company</h4>
              <a href="#">About</a>
              <a href="#">Blog</a>
              <a href="#">Contact</a>
            </div>
          </div>
        </div>
        <div className="landing-footer-bottom">
          <span>2026 InterviewAI. All rights reserved.</span>
          <div className="landing-footer-bottom-links">
            <a href="#">Privacy</a>
            <a href="#">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
