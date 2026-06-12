import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { posts as mdPosts, getPostBySlug, categories as mdCategories } from './lib/posts';
import { T } from './lib/translations';
import Giscus from '@giscus/react';
import 'katex/dist/katex.min.css';

/* ══ THEME CONTEXT ══ */
const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });
const useTheme = () => useContext(ThemeContext);

/* ══ LANG CONTEXT ══ */
const LANG_LABELS = { vi: 'VI', en: 'EN', zh: '中' };
const NEXT_LANG = { vi: 'en', en: 'zh', zh: 'vi' };
const LangContext = createContext({ lang: 'vi', setLang: () => {} });
const useLang = () => useContext(LangContext);

const navKeys = [
  { key: 'home',         to: '/' },
  { key: 'about',        to: '/about' },
  { key: 'publications', to: '/publications' },
  { key: 'blogs',        to: '/blogs' },
];

/* Helper: safely read a nested translation key */
const tx = (lang, ...path) => path.reduce((o, k) => o?.[k], T[lang]);


const footerLinks = [
  { label: 'Google Scholar', to: 'https://scholar.google.com/citations?user=mtr7I-AAAAAJ&hl=en' },
  { label: 'ORCID', to: 'https://orcid.org/0009-0007-1147-1958' },
  { label: 'GitHub', to: 'https://github.com/datnguyen-tien204' },
];

const socialLinks = [
  { label: 'GitHub', icon: 'code', url: 'https://github.com/datnguyen-tien204', handle: 'datnguyen-tien204' },
  { label: 'Scholar', icon: 'school', url: 'https://scholar.google.com/citations?user=mtr7I-AAAAAJ&hl=en', handle: 'Tien-Dat Nguyen' },
  { label: 'ORCID', icon: 'fingerprint', url: 'https://orcid.org/0009-0007-1147-1958', handle: '0009-0007-1147-1958' },
  { label: 'LinkedIn', icon: 'work', url: 'https://www.linkedin.com/in/dat-nguyentien204', handle: 'dat-nguyentien204' },
  { label: 'Kaggle', icon: 'analytics', url: 'https://www.kaggle.com/tnguynfew', handle: 'tnguynfew' },
  { label: 'Personal', icon: 'language', url: 'http://tiendatnguyen204.dev/', handle: 'tiendatnguyen204.dev' },
];

function Icon({ name, className = '' }) {
  return <span className={`material-symbols-outlined ${className}`}>{name}</span>;
}

function SpotlightSurface({ as: Tag = 'div', className = '', children, ...props }) {
  const rafRef = useRef(null);

  const updateSpotlight = (event) => {
    const el = event.currentTarget;
    const cx = event.clientX;
    const cy = event.clientY;
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const { left, top } = el.getBoundingClientRect();
      el.style.setProperty('--spot-x', `${cx - left}px`);
      el.style.setProperty('--spot-y', `${cy - top}px`);
    });
  };

  const clearSpotlight = (event) => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    event.currentTarget.style.removeProperty('--spot-x');
    event.currentTarget.style.removeProperty('--spot-y');
  };

  return (
    <Tag
      {...props}
      className={`spotlight-surface ${className}`.trim()}
      onMouseEnter={updateSpotlight}
      onMouseMove={updateSpotlight}
      onMouseLeave={clearSpotlight}
    >
      {children}
    </Tag>
  );
}


function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function RippleClickOverlay() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId = null;
    const ripples = [];
    const DURATION = 520;
    const MAX_R = 52;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const now = performance.now();

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        const t = (now - r.t) / DURATION;
        if (t >= 1) { ripples.splice(i, 1); continue; }
        const eased = 1 - (1 - t) ** 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, eased * MAX_R, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0,74,198,${(1 - t) * 0.32})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (ripples.length > 0) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = null;
      }
    };

    const onClick = (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('button, a, input, select, textarea, [role="button"]')) return;
      ripples.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (!rafId) rafId = requestAnimationFrame(draw);
    };

    window.addEventListener('click', onClick, { passive: true });
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 40 }}
      aria-hidden="true"
    />
  );
}

function BackgroundOrbs() {
  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <div className="bg-orb orb-1" />
      <div className="bg-orb orb-2" />
      <div className="bg-orb orb-3" />
      <div className="bg-orb orb-4" />
      <div className="bg-orb orb-5" />
    </div>
  );
}

function Header() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 16) {
        setCollapsed(false);
      } else if (y > lastY) {
        setCollapsed(true);
      } else if (y < lastY) {
        setCollapsed(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { theme, toggleTheme } = useTheme();
  const { lang, setLang } = useLang();
  const t = T[lang].nav;

  return (
    <>
      <nav className={`dock${collapsed ? ' collapsed' : ''}`} role="banner">
        {/* Logo */}
        <NavLink to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          <div className="dock-logo-text" style={{ marginLeft: 0 }}>
            <span className="dock-name">Tien-Dat Nguyen</span>
            <span className="dock-sub">AI Researcher</span>
          </div>
        </NavLink>

        {/* Separator */}
        <div className="dock-sep" />

        {/* Nav links — hidden on mobile via CSS */}
        <div className="dock-links-wrap">
          <ul className="flex list-none items-center gap-0.5" style={{ margin: 0, padding: 0 }}>
            {navKeys.map((item) => (
              <li key={item.key}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    isActive
                      ? 'block rounded-full bg-primary/10 px-4 py-2 text-[13.5px] font-semibold text-primary'
                      : 'block rounded-full px-4 py-2 text-[13.5px] font-medium text-on-surface-variant transition-colors duration-150 hover:bg-black/5 dark:hover:bg-white/8 hover:text-on-surface'
                  }
                >
                  {t[item.key]}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>

        {/* Separator before controls */}
        <div className="dock-sep" />

        {/* Lang + Theme controls */}
        <div className="flex items-center gap-1 pr-2">
          {/* Language cycle button */}
          <button
            type="button"
            onClick={() => setLang(NEXT_LANG[lang])}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[12px] font-bold text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
            aria-label="Change language"
          >
            {LANG_LABELS[lang]}
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} className="text-[18px]" />
          </button>
        </div>

        {/* Hamburger — mobile only */}
        <button
          className="dock-hamburger"
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          <Icon name={mobileOpen ? 'close' : 'menu'} className="text-[20px]" />
        </button>

        {/* CTA */}
        <a className="dock-cta" href="mailto:nguyendatdtqn@gmail.com">
          <span className="dock-cta-full">{t.contact}</span>
          <span className="dock-cta-short">
            <Icon name="mail" className="text-[18px]" />
          </span>
        </a>
      </nav>

      {/* Mobile menu dropdown */}
      {mobileOpen && (
        <>
          <div className="fixed inset-0 z-[8998]" onClick={() => setMobileOpen(false)} />
          <div className="fixed inset-x-4 top-[74px] z-[8999] rounded-2xl border border-outline-variant/60 bg-surface-container-lowest/97 p-3 shadow-2xl backdrop-blur-xl">
            <ul className="space-y-0.5">
              {navKeys.map((item) => (
                <li key={item.key}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      isActive
                        ? 'block rounded-xl bg-primary/10 px-4 py-3 text-[15px] font-semibold text-primary'
                        : 'block rounded-xl px-4 py-3 text-[15px] font-medium text-on-surface-variant hover:bg-surface-container'
                    }
                    onClick={() => setMobileOpen(false)}
                  >
                    {t[item.key]}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </>
  );
}

function Footer() {
  return (
    <footer className="w-full">
      <div className="mx-auto max-w-container-max px-4 pb-8 pt-12 md:px-8 md:pb-10 md:pt-16">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
          <div className="text-center md:text-left">
            <div className="mb-1 text-[15px] font-bold text-on-surface">Tien-Dat Nguyen</div>
            <p className="text-[13px] text-outline">
              © 2025 · UTEHY Vision and Learning Lab
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            {socialLinks.map((s) => (
              <a
                key={s.label}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative flex flex-col items-center"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-container text-on-surface-variant transition-[background-color,color] duration-200 group-hover:bg-primary/8 group-hover:text-primary">
                  <Icon name={s.icon} className="text-[17px]" />
                </span>
                <span className="pointer-events-none absolute bottom-11 z-10 min-w-max rounded-lg bg-on-surface px-3 py-2 text-center opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100">
                  <span className="block text-[12px] font-semibold text-inverse-on-surface">{s.label}</span>
                  <span className="block text-[11px] text-inverse-on-surface/70">{s.handle}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

function HomePage() {
  const { lang } = useLang();
  const t = T[lang].home;
  const baseResources = [
    {
      title: 'YOLOv12-NAE',
      badge: 'Object Detection',
      date: '2024 • Computer Vision',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBNcUGDHcqfds6aw2g4MU2StqZcH8M4TFMMy6QHLxewrW-ydQaWVU9z1ADuVrHiaMVuoqEygOzKAHtWcfYBunUZEBsiW4K8aUy6jtgmLTUAZZ8KyI5A01uVEjxboGp2AhDRc2ShuybhtQsa9tjfg4uV-2IMYrtl1ITiDM7Ih-L_JxmNGm6eIMY8bD7SbqUkPJIZS1-_WYuuQ2iD0TSyjOIqP_kAUxwFsrUVEGh2zwcYHkjO3iUBfvLlnfBn8UwqRjsdGBOOi8a79wm3',
      url: 'https://github.com/val-utehy/YOLOv12-NAE',
    },
    {
      title: 'PT-Net',
      badge: 'Image Synthesis',
      date: '2024 • Computer Vision',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBj52HG62xf0MO96XW8i5cq_Gp7xavBCKTTbGaDRflJ5SBX01knE9VfGjdy7EdQXMiaMnlMI0l-O4KFVXiwljQiNtp3jxndd6TGf0wUxs9XtlzbiNBh-MBVZTLbZDa5zXpnmDkH6DdnvTkHwtawC5SgGc6d0m393ZL1JEGJ55GYJmhJHaVrLsWGIYFh8CsGBYS0Y1HMdTdmnkpdPZ-M-XNuizsJGAC9jeBOir8v9NHvVPrNBfW0dRRx2M_sa8JEMOU3UiShTcB75XG3',
      url: 'https://github.com/val-utehy/PT-Net',
    },
  ];
  const resources = baseResources.map((item, i) => ({
    ...item,
    description: t.resourceDescs[i],
    link: t.resourceLinks[i],
  }));

  return (
    <>
      <Header />
      <main className="relative pt-24">
        <div className="hero-orb -left-24 top-32 h-72 w-72 bg-primary/20" />
        <div className="hero-orb right-0 top-64 h-80 w-80 bg-secondary/20" />
        <section className="mx-auto mb-section-padding max-w-container-max px-4 md:px-8">
          <div className="grid items-center gap-8 lg:gap-12 lg:grid-cols-12">

            {/* ── Left ── */}
            <div className="lg:col-span-7">
              <span className="section-kicker mb-5 hero-animate inline-flex items-center gap-2" style={{ animationDelay: '0ms' }}>
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
                {t.kicker}
              </span>
              <h1 className="mb-6 font-display-lg leading-[1.08] tracking-tight text-on-surface"
                  style={{ fontSize: 'clamp(38px, 5vw, 58px)', fontWeight: 700 }}>
                <span className="hero-animate block" style={{ animationDelay: '100ms' }}>
                  {t.heroLine1}
                </span>
                <span className="hero-animate block" style={{ animationDelay: '200ms' }}>
                  {t.heroLine2.replace(t.heroGradient, '')}{' '}
                  <span style={{ background: 'linear-gradient(135deg, #004ac6 0%, #4f8ef7 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                    {t.heroGradient}
                  </span>
                </span>
              </h1>
              <p className="mb-8 max-w-xl text-[17px] leading-relaxed text-on-surface-variant hero-animate" style={{ animationDelay: '330ms' }}>
                {t.heroBioPrefix}<strong className="font-semibold text-on-surface">{t.heroBioName}</strong>{t.heroBioSuffix}
              </p>

              <div className="mb-10 flex flex-wrap gap-3 hero-animate" style={{ animationDelay: '460ms' }}>
                <NavLink to="/about"
                  className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-[14px] font-bold text-white shadow-lg transition-all hover:opacity-90 active:scale-95 md:px-7 md:py-3.5"
                  style={{ boxShadow: '0 8px 24px rgba(0,74,198,0.22)' }}>
                  {t.btnAbout} <Icon name="arrow_forward" className="text-[18px]" />
                </NavLink>
                <NavLink to="/publications"
                  className="flex items-center gap-2 rounded-xl border border-outline/40 bg-surface-container-lowest px-6 py-3 text-[14px] font-bold text-on-surface transition-all hover:border-primary/40 hover:bg-surface-container-low md:px-7 md:py-3.5">
                  {t.btnPublications}
                </NavLink>
                <a href="/cv.pdf" download
                  className="flex items-center gap-2 rounded-xl border border-outline/40 bg-surface-container-lowest px-6 py-3 text-[14px] font-bold text-on-surface transition-all hover:border-primary/40 hover:bg-surface-container-low md:px-7 md:py-3.5">
                  <Icon name="download" className="text-[18px] text-primary" /> {t.btnCV}
                </a>
              </div>

              {/* Stats strip */}
              <div className="flex flex-wrap gap-3 hero-animate" style={{ animationDelay: '580ms' }}>
                {[
                  { icon: 'article',           value: '4+',        label: t.statPubs     },
                  { icon: 'folder_special',    value: '10+',       label: t.statProjects },
                  { icon: 'workspace_premium', value: '9',         label: t.statAwards   },
                  { icon: 'psychology',        value: 'CV & GenAI',label: t.statFocus    },
                ].map((s) => (
                  <div key={s.label} className="surface-panel flex items-center gap-3 rounded-2xl border border-outline-variant/40 px-4 py-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/8">
                      <Icon name={s.icon} className="text-[17px] text-primary" />
                    </div>
                    <div>
                      <div className="text-[16px] font-bold leading-tight text-on-surface">{s.value}</div>
                      <div className="text-[10px] font-semibold uppercase tracking-widest text-outline">{s.label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Right ── */}
            <div className="relative lg:col-span-5 hero-animate" style={{ animationDelay: '200ms' }}>
              <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 blur-3xl" />

              {/* Availability badge — outside SpotlightSurface to stay above overflow:hidden */}
              <div className="absolute right-6 top-6 z-20 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-emerald-600 shadow-md backdrop-blur-sm">
                <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                {t.available}
              </div>

              <SpotlightSurface className="surface-panel relative overflow-hidden rounded-[2rem] p-3 shadow-2xl">

                {/* Photo */}
                <div className="aspect-[4/5] max-h-[420px] overflow-hidden rounded-[1.5rem] border border-outline-variant/20 md:max-h-none">
                  <img
                    alt="Tien-Dat Nguyen"
                    className="h-full w-full object-cover object-top scale-[1.05] origin-top"
                    src="/img_dat.jpg"
                  />
                </div>

                {/* Research chips */}
                <div className="mt-3 grid grid-cols-2 gap-2 px-1 pb-1">
                  {[
                    { icon: 'visibility',    label: t.chips[0] },
                    { icon: 'auto_awesome',  label: t.chips[1] },
                    { icon: 'tonality',      label: t.chips[2] },
                    { icon: 'hub',           label: t.chips[3] },
                  ].map((chip) => (
                    <div key={chip.label} className="flex items-center gap-2 rounded-xl bg-surface-container-low px-3 py-2.5">
                      <Icon name={chip.icon} className="shrink-0 text-[15px] text-primary/70" />
                      <span className="text-[12px] font-medium text-on-surface-variant">{chip.label}</span>
                    </div>
                  ))}
                </div>
              </SpotlightSurface>

              {/* Floating role card */}
              <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-outline-variant/30 bg-surface-container-lowest px-5 py-4 shadow-xl md:block">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <Icon name="smart_toy" className="text-[20px] text-primary" />
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-on-surface">{t.aiEngineerRole}</p>
                    <p className="text-[12px] text-on-surface-variant">{t.aiEngineerOrg}</p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </section>

        <section className="py-section-padding">
          <div className="mx-auto max-w-container-max px-4 md:px-8">
            <div className="mb-stack-lg flex items-end justify-between">
              <div>
                <span className="section-kicker mb-2 block">{t.featuredKicker}</span>
                <h2 className="font-headline-md text-headline-md text-on-surface">{t.featuredHeading}</h2>
                <div className="mt-2 h-1 w-20 bg-primary" />
              </div>
              <NavLink to="/publications" className="flex items-center gap-1 font-label-md text-label-md text-primary hover:underline">
                {t.allPapers} <Icon name="arrow_forward" className="text-[15px]" />
              </NavLink>
            </div>
            <SpotlightSurface className="group surface-panel rounded-[2rem] p-stack-lg transition-transform duration-300 hover:-translate-y-1">
              <div className="flex flex-col gap-gutter md:flex-row">
                <div className="md:w-1/3">
                  <CrossFadeVideo
                    videos={LTX_VIDEOS}
                    className="aspect-[3/4] rounded-[1.5rem] border border-outline-variant/30 bg-black shadow-lg"
                  />
                </div>
                <div className="flex flex-col justify-center md:w-2/3">
                  <div className="mb-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-violet-100 px-3 py-1 font-label-sm text-label-sm text-violet-700 shadow-sm dark:bg-violet-900/30 dark:text-violet-300">Generative AI</span>
                    <span className="rounded-full bg-cyan-100 px-3 py-1 font-label-sm text-label-sm text-cyan-700 shadow-sm dark:bg-cyan-900/30 dark:text-cyan-300">Audio-Visual</span>
                    <span className="rounded-full bg-secondary-fixed px-3 py-1 font-label-sm text-label-sm text-on-secondary-fixed shadow-sm">Lightricks · 2025</span>
                  </div>
                  <h3 className="mb-4 font-headline-sm text-headline-sm leading-tight text-on-surface">
                    LTX-2: Efficient Joint Audio-Visual Foundation Model
                  </h3>
                  <p className="mb-6 font-body-md text-body-md leading-relaxed text-on-surface-variant">
                    {t.featuredDesc}
                  </p>
                  <div className="flex items-center gap-4">
                    <a
                      href="https://arxiv.org/abs/2601.03233"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pointer-events-none inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-label-md text-label-md text-on-primary opacity-0 translate-y-2 transition-[opacity,transform] duration-300 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 hover:opacity-90"
                    >
                      <Icon name="open_in_new" className="text-[16px]" /> {t.readFullPaper}
                    </a>
                    <a
                      href="https://huggingface.co/papers/2601.03233"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pointer-events-none inline-flex items-center gap-2 font-label-md text-label-md text-on-surface-variant opacity-0 translate-y-2 transition-[opacity,transform] duration-300 delay-75 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 hover:text-primary"
                    >
                      <Icon name="hub" className="text-[16px]" /> {t.cite}
                    </a>
                  </div>
                </div>
              </div>
            </SpotlightSurface>
          </div>
        </section>

        <section className="py-section-padding">
          <div className="mx-auto max-w-container-max px-4 md:px-8">
            <div className="mb-stack-lg flex items-end justify-between gap-4">
              <div>
                <span className="section-kicker mb-2 block">{t.resourcesKicker}</span>
                <h2 className="font-headline-md text-headline-md text-on-surface">{t.resourcesHeading}</h2>
              </div>
              <p className="max-w-md text-right font-body-md text-body-md text-on-surface-variant">
                {t.resourcesDesc}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-2">
              {resources.map((item) => (
                <SpotlightSurface as="article" key={item.title} className="bento-card group flex flex-col overflow-hidden rounded-[1.5rem] border border-outline-variant bg-surface-container-lowest shadow-sm">
                  <div className="group relative h-64 overflow-hidden">
                    <img className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" alt={item.title} src={item.image} />
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-surface via-transparent to-transparent" />
                    <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 font-label-sm text-label-sm text-primary shadow-sm backdrop-blur">
                      {item.badge}
                    </div>
                  </div>
                  <div className="flex flex-grow flex-col p-stack-lg">
                    <p className="mb-2 font-label-md text-label-md text-on-surface-variant">{item.date}</p>
                    <h3 className="mb-4 font-headline-sm text-headline-sm text-on-surface">{item.title}</h3>
                    <p className="mb-6 flex-grow font-body-md text-body-md text-on-surface-variant">{item.description}</p>
                    <a className="inline-flex w-fit items-center gap-2 font-label-md text-label-md text-primary opacity-0 translate-y-2 pointer-events-none transition-[opacity,transform] duration-300 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100" href={item.url} target="_blank" rel="noopener noreferrer">
                      {item.link} <Icon name="arrow_forward" className="transition-transform group-hover:translate-x-1" />
                    </a>
                  </div>
                </SpotlightSurface>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto mb-section-padding max-w-container-max px-4 md:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#001233] px-6 py-12 md:px-16 md:py-16">
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-blue-400/15 blur-3xl" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent" />
            <div className="relative z-10 mx-auto max-w-2xl text-center">
              <span className="mb-3 block text-[11px] font-bold uppercase tracking-[0.2em] text-blue-300/80">{t.newsletterKicker}</span>
              <h2 className="mb-4 font-headline-md text-headline-md text-white">{t.newsletterHeading}</h2>
              <p className="mb-10 font-body-md text-body-md text-blue-100/65">
                {t.newsletterDesc}
              </p>
              <form className="flex flex-col gap-3 sm:flex-row">
                <input
                  className="flex-grow rounded-xl border border-white/10 bg-white/[0.08] px-6 py-4 font-body-md text-body-md text-blue-50 placeholder-blue-300/60 backdrop-blur-sm transition focus:border-white/25 focus:bg-white/[0.12] focus:outline-none focus:ring-2 focus:ring-white/15"
                  placeholder={t.newsletterPlaceholder}
                  type="email"
                />
                <button
                  className="shrink-0 rounded-xl bg-surface-container-lowest px-8 py-4 font-label-md text-label-md text-primary shadow-lg transition-all hover:bg-blue-50 active:scale-[0.97]"
                  type="submit"
                >
                  {t.subscribe}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function AboutPage() {
  const { lang } = useLang();
  const t = T[lang].about;
  const [activeSection, setActiveSection] = useState('introduction');

  useEffect(() => {
    const ids = ['introduction', 'work', 'studies', 'research', 'hates'];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { threshold: 0.3 },
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const links = [
    { id: 'introduction', label: t.links.introduction },
    { id: 'work',         label: t.links.work         },
    { id: 'studies',      label: t.links.studies      },
    { id: 'awards',       label: t.links.awards       },
    { id: 'research',     label: t.links.research     },
    { id: 'hates',        label: t.links.hates        },
  ];

  const chips = ['Computer Vision', 'Generative AI', 'Object Detection', 'Transformer Networks', 'Image Synthesis', 'Deep Learning', 'Python', 'PyTorch'];

  return (
    <>
      <Header />
      <main className="relative mx-auto flex max-w-container-max flex-col gap-12 px-4 pb-section-padding pt-24 md:flex-row md:px-8">
        <div className="hero-orb left-1/2 top-10 h-72 w-72 -translate-x-1/2 bg-primary/10" />

        {/* Mobile section nav — horizontal scrollable chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 md:hidden" style={{ scrollbarWidth: 'none' }}>
          {links.map((item) => (
            <a key={item.id} href={`#${item.id}`}
              className={`shrink-0 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors
                ${activeSection === item.id ? 'bg-primary text-white' : 'border border-outline-variant bg-surface-container-lowest text-on-surface-variant'}`}>
              {item.label}
            </a>
          ))}
        </div>

        <aside className="hidden w-64 shrink-0 md:block">
          <div className="sticky top-24 space-y-8">
            <nav className="flex flex-col gap-4">
              <h3 className="font-label-sm text-label-sm uppercase tracking-widest text-outline">{t.contents}</h3>
              <ul className="space-y-4">
                {links.map((item) => (
                  <li key={item.id}>
                    <a className={activeSection === item.id ? 'nav-active block font-label-md text-label-md' : 'block font-label-md text-label-md text-on-surface-variant transition-colors hover:text-primary'} href={`#${item.id}`}>
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="border-t border-outline-variant/30 pt-8">
              <button className="academic-card flex w-full items-center justify-center gap-2 rounded-xl bg-surface-container-lowest py-3 font-label-md text-label-md text-primary transition-all hover:bg-surface-container-low" type="button">
                <Icon name="calendar_today" className="text-[20px]" /> {t.scheduleCall}
              </button>
            </div>
          </div>
        </aside>

        <div className="flex-1 space-y-section-padding">
          <SpotlightSurface as="section" id="introduction" className="surface-panel space-y-stack-lg rounded-[2rem] p-8 md:p-10">
            <div className="flex flex-col items-start gap-10 md:flex-row">
              <div className="relative group">
                <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-primary to-secondary opacity-20 blur transition-opacity group-hover:opacity-40" />
                <img
                  alt="Tien-Dat Nguyen"
                  className="relative h-48 w-48 rounded-full border-4 border-white object-cover shadow-xl"
                  src="/img_dat.jpg"
                />
              </div>
              <div className="flex-1 space-y-4">
                <h1 className="font-display-lg text-display-lg text-on-surface">Tien-Dat Nguyen</h1>
                <p className="font-headline-sm text-headline-sm text-primary">{t.introRole}</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  {socialLinks.slice(0, 5).map((s) => (
                    <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer"
                       className="flex items-center gap-2 rounded-lg bg-surface-container-low px-3 py-1.5 font-label-md text-label-md text-on-surface-variant transition-colors hover:text-primary">
                      <Icon name={s.icon} className="text-[18px]" /> {s.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
            <div className="prose prose-slate max-w-none">
              <p className="font-body-lg text-body-lg leading-relaxed text-on-surface-variant"
                 dangerouslySetInnerHTML={{ __html: t.bio1 }} />
              <p className="mt-4 font-body-lg text-body-lg leading-relaxed text-on-surface-variant"
                 dangerouslySetInnerHTML={{ __html: t.bio2 }} />
            </div>
            <div className="space-y-4">
              <h3 className="font-label-sm text-label-sm uppercase tracking-widest text-outline">{t.coreCompetencies}</h3>
              <div className="flex flex-wrap gap-3">
                {chips.map((chip) => (
                  <span key={chip} className="rounded-full bg-secondary-container px-4 py-2 font-label-md text-label-md text-on-secondary-container">
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </SpotlightSurface>

          <section id="work" className="space-y-8">
            <div className="flex items-center gap-4">
              <h2 className="font-headline-md text-headline-md text-on-surface">{t.workHeading}</h2>
              <div className="h-px flex-1 bg-outline-variant/30" />
            </div>

            <div className="relative">
              <div className="absolute bottom-4 left-[19px] top-2 w-px bg-gradient-to-b from-primary via-primary/30 to-transparent" />
              <div className="space-y-6">

                {t.jobs.map((job, i) => (
                  <div key={job.org} className="relative flex gap-5">
                    <div className={`relative z-10 mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 bg-surface-container-lowest shadow-sm ${
                      i === 0 ? 'border-primary' : i === 1 ? 'border-primary/80' : i === 2 ? 'border-primary/65' : i === 3 ? 'border-primary/50' : 'border-primary/35'
                    }`}>
                      <Icon name={job.icon} className="text-[16px] text-primary" />
                    </div>
                    <SpotlightSurface className="surface-panel flex-1 rounded-[1.25rem] p-6">
                      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="text-[17px] font-semibold text-on-surface">{job.title}</h4>
                          <p className="mt-0.5 text-[14px] text-primary">{job.org}</p>
                        </div>
                        <span className="rounded-lg bg-primary/8 px-3 py-1 text-[11px] font-bold text-primary">{job.date}</span>
                      </div>
                      <p className="mb-4 text-[14px] leading-relaxed text-on-surface-variant">{job.desc}</p>
                      <div className="flex flex-wrap gap-2">
                        {job.tags.map((tag) => (
                          <span key={tag} className="rounded-md bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant">{tag}</span>
                        ))}
                      </div>
                    </SpotlightSurface>
                  </div>
                ))}

                {/* Milestone: ICTA 2024 */}
                <div className="relative flex gap-5">
                  <div className="relative z-10 mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-secondary/60 bg-surface-container-lowest shadow-sm">
                    <Icon name="menu_book" className="text-[16px] text-secondary" />
                  </div>
                  <div className="flex-1 rounded-[1.25rem] border border-dashed border-outline-variant/60 bg-surface-container-low px-6 py-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-secondary/70">{t.milestoneLabel}</span>
                        <h4 className="text-[14px] font-semibold text-on-surface">{t.milestoneTitle}</h4>
                        <p className="mt-0.5 text-[12px] text-on-surface-variant">An Efficient Approach for Stink Bug Detection, pp. 745–752</p>
                      </div>
                      <span className="rounded-lg bg-secondary/10 px-3 py-1 text-[11px] font-semibold text-secondary">Dec 2024</span>
                    </div>
                  </div>
                </div>

                {/* Anchor: B.Eng start */}
                <div className="relative flex gap-5">
                  <div className="relative z-10 mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-outline-variant bg-surface-container-lowest shadow-sm">
                    <Icon name="school" className="text-[16px] text-on-surface-variant" />
                  </div>
                  <div className="flex-1 py-2">
                    <p className="text-[13px] font-semibold text-on-surface-variant">{t.startedBSc}</p>
                    <p className="text-[12px] text-outline">August 2022</p>
                  </div>
                </div>

              </div>
            </div>
          </section>

          <section id="studies" className="space-y-8">
            <div className="flex items-center gap-4">
              <h2 className="font-headline-md text-headline-md text-on-surface">{t.eduHeading}</h2>
              <div className="h-px flex-1 bg-outline-variant/30" />
            </div>
            <div className="space-y-5">

              {/* VinUniversity */}
              <SpotlightSurface className="surface-panel rounded-[1.5rem] p-7">
                <div className="flex flex-col gap-5 md:flex-row md:items-start">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <Icon name="hub" className="text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="text-[17px] font-semibold text-on-surface">{t.eduVinTitle}</h4>
                        <p className="mt-0.5 text-[14px] text-primary">VinUniversity</p>
                      </div>
                      <span className="rounded-lg bg-primary/8 px-3 py-1 text-[11px] font-bold text-primary">Mar 2026 — Present</span>
                    </div>
                    <p className="mt-3 text-[14px] leading-relaxed text-on-surface-variant"
                       dangerouslySetInnerHTML={{ __html: t.eduVinProject }} />
                    <p className="mt-1.5 text-[13px] text-on-surface-variant"
                       dangerouslySetInnerHTML={{ __html: t.eduVinCoursework }} />
                    <div className="mt-3 flex flex-wrap gap-2">
                      {['PyTorch', 'Transformers', 'LLM APIs', 'RAG', 'Scalable AI'].map((t) => (
                        <span key={t} className="rounded-md bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant">{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </SpotlightSurface>

              {/* UTEHY */}
              <SpotlightSurface className="surface-panel rounded-[1.5rem] p-7">
                <div className="flex flex-col gap-5 md:flex-row md:items-start">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <Icon name="history_edu" className="text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="text-[17px] font-semibold text-on-surface">{t.eduUtehyTitle} <span className="text-[13px] font-normal text-outline">({t.eduUtehyExpected})</span></h4>
                        <p className="mt-0.5 text-[14px] text-primary">Hung Yen University of Technology and Education (UTEHY)</p>
                      </div>
                      <span className="rounded-lg bg-primary/8 px-3 py-1 text-[11px] font-bold text-primary">2022 — Present</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4">
                      <span className="text-[13px] text-on-surface-variant"><strong className="font-semibold text-on-surface">{t.eduUtehyGpaLabel}</strong> 3.8 / 4.0</span>
                      <span className="text-[13px] text-on-surface-variant"><strong className="font-semibold text-on-surface">{t.eduUtehyRankLabel}</strong> {t.eduUtehyRankValue}</span>
                    </div>
                    <p className="mt-1.5 text-[13px] text-on-surface-variant"
                       dangerouslySetInnerHTML={{ __html: t.eduUtehyCoursework }} />
                    <div className="mt-3 flex flex-wrap gap-2">
                      {['Computer Vision', 'Deep Learning', 'Machine Learning', 'Vision Lab'].map((t) => (
                        <span key={t} className="rounded-md bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant">{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </SpotlightSurface>

            </div>
          </section>

          <section id="awards" className="space-y-8">
            <div className="flex items-center gap-4">
              <h2 className="font-headline-md text-headline-md text-on-surface">{t.awardsHeading}</h2>
              <div className="h-px flex-1 bg-outline-variant/30" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { rank: '1st', title: 'School-Level Scientific Research Competition', org: 'UTEHY', date: 'Mar 2026', color: 'amber' },
                { rank: 'Merit', title: 'Certificate for Contributions to Provincial Innovation', org: 'Hung Yen Dept. of Science & Technology', date: 'Dec 2025', color: 'green' },
                { rank: '2nd', title: 'School-Level Start-up Competition', org: 'UTEHY', date: 'Oct 2025', color: 'blue' },
                { rank: '2nd', title: 'School-Level Scientific Research Competition', org: 'UTEHY', date: 'Mar 2025', color: 'blue' },
                { rank: 'Pub.', title: 'Paper Accepted · ICTA 2024, Springer Nature', org: 'International Conference (ICTA)', date: 'Dec 2024', color: 'purple' },
                { rank: '2nd', title: 'School Start-up Award', org: 'UTEHY', date: 'Nov 2024', color: 'blue' },
                { rank: '2nd', title: 'School-Level Scientific Research Competition', org: 'UTEHY', date: 'Apr 2024', color: 'blue' },
                { rank: 'Pub.', title: 'Paper Accepted · Journal of Applied Science and Technology', org: 'UTEHY Journal', date: 'Dec 2023', color: 'purple' },
                { rank: 'Incen.', title: 'Start-up Incentive Award', org: 'UTEHY', date: 'Oct 2023', color: 'green' },
              ].map((award) => {
                const colorMap = {
                  amber: { bg: 'bg-amber-50', border: 'border-amber-200/80', badge: 'bg-amber-100 text-amber-700', dot: 'bg-amber-400' },
                  blue: { bg: 'bg-primary/[0.03]', border: 'border-primary/20', badge: 'bg-primary/10 text-primary', dot: 'bg-primary' },
                  green: { bg: 'bg-emerald-50', border: 'border-emerald-200/80', badge: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-400' },
                  purple: { bg: 'bg-secondary/[0.04]', border: 'border-secondary/25', badge: 'bg-secondary/10 text-secondary', dot: 'bg-secondary' },
                };
                const c = colorMap[award.color];
                return (
                  <div key={award.title + award.date} className={`flex flex-col gap-3 rounded-[1.25rem] border p-5 ${c.bg} ${c.border}`}>
                    <div className="flex items-start justify-between gap-2">
                      <span className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${c.badge}`}>{award.rank}</span>
                      <span className="text-[11px] text-outline">{award.date}</span>
                    </div>
                    <p className="text-[13px] font-semibold leading-snug text-on-surface">{award.title}</p>
                    <p className="text-[12px] text-on-surface-variant">{award.org}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section id="research" className="space-y-8">
            <div className="flex items-center gap-4">
              <h2 className="font-headline-md text-headline-md text-on-surface">{t.researchHeading}</h2>
              <div className="h-px flex-1 bg-outline-variant/30" />
            </div>
            <SpotlightSurface className="surface-panel rounded-[1.5rem] p-8">
              <div className="flex flex-col gap-8 md:flex-row">
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                      <Icon name="biotech" className="text-primary" />
                    </div>
                    <div>
                      <h3 className="text-[17px] font-semibold text-on-surface">Vision and Learning Laboratory</h3>
                      <p className="text-[13px] text-primary">Hung Yen University of Technology and Education</p>
                    </div>
                  </div>
                  <p className="text-[14px] leading-relaxed text-on-surface-variant"
                     dangerouslySetInnerHTML={{ __html: t.researchGroupDesc }} />
                  <div className="flex flex-wrap gap-2">
                    {['YOLO', 'Transformers', 'Generative AI', 'Image Classification', 'Object Detection', 'Mentorship'].map((t) => (
                      <span key={t} className="rounded-md bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant">{t}</span>
                    ))}
                  </div>
                </div>
                <div className="w-full space-y-3 md:w-64">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-outline">{t.activeProjects}</p>
                  {[
                    { name: 'YOLOv12-NAE', desc: 'Small object detection · CITA 2026', url: 'https://github.com/val-utehy/YOLOv12-NAE' },
                    { name: 'PT-Net', desc: 'Physics-aware haze synthesis · EAAI under review', url: 'https://github.com/val-utehy/PT-Net' },
                    { name: 'CR-Net', desc: 'Low-light enhancement · IJCV under review', url: 'https://github.com/val-utehy/CR-Net' },
                  ].map((p) => (
                    <a key={p.name} href={p.url} target="_blank" rel="noopener noreferrer"
                       className="flex items-start gap-3 rounded-xl border border-outline-variant/40 bg-surface-container-low px-4 py-3 transition-colors hover:border-primary/30 hover:bg-primary/5">
                      <Icon name="folder_open" className="mt-0.5 shrink-0 text-[16px] text-primary/60" />
                      <div>
                        <p className="text-[13px] font-semibold text-on-surface">{p.name}</p>
                        <p className="text-[11px] text-on-surface-variant">{p.desc}</p>
                      </div>
                    </a>
                  ))}
                  <a href="https://github.com/val-utehy" target="_blank" rel="noopener noreferrer"
                     className="flex items-center gap-2 pt-1 text-[12px] text-primary/70 transition-colors hover:text-primary">
                    <Icon name="open_in_new" className="text-[14px]" /> {t.viewLabGitHub}
                  </a>
                </div>
              </div>
            </SpotlightSurface>
          </section>

          <section id="hates" className="space-y-6 rounded-[2rem] bg-error-container/20 p-12">
            <div className="flex items-center gap-3 text-error">
              <Icon name="sentiment_very_dissatisfied" />
              <h2 className="font-headline-md text-headline-md">{t.hatesHeading}</h2>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {t.hates.map((text, index) => (
                <SpotlightSurface key={text} className="rounded-[1.25rem] border border-error/10 bg-surface-container-lowest p-6 shadow-sm">
                  <p className="mb-2 font-label-md text-label-md text-error">0{index + 1}</p>
                  <p className="font-body-md text-body-md text-on-surface-variant">{text}</p>
                </SpotlightSurface>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

function PublicationsPage() {
  const { lang } = useLang();
  const t = T[lang].pub;
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const allPublications = [
    {
      title: 'YOLOv12-NAE: Narrow Attention Enhancement for Small Object Detection',
      authors: 'Nguyen, V.H., Nguyen, T.D., Tran, D.T.H., Nguyen, T.V.A., Hoang, T.H., Do, T.K., Hoang, Q.V., & Le, T.H.',
      venue: 'CITA 2026 – The 15th Conference on Information Technology and its Applications',
      year: 2026,
      type: 'Conference',
      status: 'Accepted',
      summary: 'Proposes a Narrow Attention Enhancement module for YOLOv12 targeting small object detection in UAV disaster imagery, improving mAP on challenging low-resolution targets.',
      tags: ['Object Detection', 'UAV', 'Conference'],
      doi: null,
      url: 'https://github.com/val-utehy/YOLOv12-NAE',
    },
    {
      title: 'Semantic Segmentation Approaches for Pothole Detection',
      authors: 'Pham, T.H., ..., Nguyen, T.D., et al.',
      venue: 'STAIS 2025',
      year: 2025,
      type: 'Conference',
      status: 'Accepted',
      summary: 'Evaluates modern semantic segmentation architectures for real-world pothole detection on road surface images, with analysis of performance under varying lighting and weather conditions.',
      tags: ['Semantic Segmentation', 'Road Detection', 'Conference'],
      doi: null,
      url: null,
    },
    {
      title: 'An Efficient Approach for Stink Bug Detection',
      authors: 'Le, T.H., Tran, D.T.H., Hoang, Q.V., Nguyen, D.T.A., Nguyen, C.T., Nguyen, T.D., et al.',
      venue: 'International Conference on Advanced Technologies for Communications (ICTA 2024) · Springer Nature, pp. 745–752',
      year: 2024,
      type: 'Conference',
      status: 'Published',
      summary: 'A novel detection pipeline for identifying stink bugs in agricultural imagery, combining efficient convolutional architectures with attention mechanisms. Published in Springer LNEE.',
      tags: ['Object Detection', 'Agriculture', 'Conference'],
      doi: 'https://doi.org/10.1007/978-3-031-80943-9_79',
      url: 'https://link.springer.com/chapter/10.1007/978-3-031-80943-9_79',
    },
    {
      title: 'ML-based Anomaly Detection in Examination Rooms',
      authors: 'Nguyen, T.D., Nguyen, T.P., & Pham, M.C.',
      venue: 'Journal of Applied Science and Technology (UTEHY), Vol. 40, pp. 27–32',
      year: 2023,
      type: 'Journal',
      status: 'Published',
      summary: 'Applies machine learning and image recognition to automatically detect abnormal activities in examination environments, improving academic integrity monitoring.',
      tags: ['Machine Learning', 'Image Recognition', 'Journal'],
      doi: null,
      url: 'https://jst.utehy.edu.vn/index.php/jst/article/view/650',
    },
  ];

  const submissions = [
    { title: 'CR-Net: A Continuous Rendering Network for Enhancing Processing in Low-Light Environments', venue: 'International Journal of Computer Vision (IJCV)', if: 'IF 9.3', year: 2026 },
    { title: 'PT-Net: A Physics-Aware Transformer Network for Arbitrary Haze Rendering', venue: 'Engineering Applications of Artificial Intelligence (EAAI, Elsevier)', if: 'IF 8.0', year: 2026 },
    { title: 'NAE-TransDQN: Hybrid Transformer–DQN for Dynamic Oil Price Prediction', venue: 'Transportation Research Record', if: null, year: 2025 },
  ];

  const researchProjects = [
    { title: 'YOLOv12-NAE', description: 'Narrow Attention Enhancement for Small Object Detection in UAV Disaster Imagery. CITA 2026 accepted.', tags: ['Object Detection', 'UAV', 'YOLOv12'], url: 'https://github.com/val-utehy/YOLOv12-NAE' },
    { title: 'PT-Net', description: 'Physics-Aware Transformer Network for arbitrary and continuous haze rendering with precise physical density control.', tags: ['Haze Synthesis', 'Transformer', 'Image-to-Image'], url: 'https://github.com/val-utehy/PT-Net' },
    { title: 'CR-Net', description: 'Continuous Rendering Network for low-light enhancement. Smooth illumination translation across day/night cycles.', tags: ['Low-light', 'Image Enhancement', 'Transformer'], url: 'https://github.com/val-utehy/CR-Net' },
  ];

  const q = query.toLowerCase();
  const filtered = allPublications.filter((p) => {
    const matchQuery = !q || p.title.toLowerCase().includes(q) || p.authors.toLowerCase().includes(q) || p.venue.toLowerCase().includes(q);
    const matchType = typeFilter === 'All' || p.type === typeFilter;
    return matchQuery && matchType;
  });

  const filterBtns = ['All', 'Journal', 'Conference'];

  return (
    <>
      <Header />
      <main className="relative mx-auto max-w-container-max px-4 pb-20 pt-24 md:px-8">
        <div className="hero-orb right-0 top-24 h-72 w-72 bg-secondary/10" />
        <SpotlightSurface as="header" className="surface-panel relative mb-12 overflow-hidden rounded-[2rem] p-8 md:p-10">
          <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-primary/10 to-transparent" />
          <div className="relative z-10">
            <span className="section-kicker mb-3 block">{t.kicker}</span>
            <h1 className="mb-3 font-display-lg text-display-lg-mobile text-on-surface md:text-display-lg">{t.heading}</h1>
            <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
              {t.desc}
            </p>
            <div className="mt-6 flex flex-wrap gap-5">
              {[{ value: '4', label: t.statsAccepted }, { value: '3', label: t.statsUnderReview }, { value: '2', label: t.statsJournals }, { value: '4', label: t.statsConferences }].map((s) => (
                <div key={s.label}>
                  <span className="text-[22px] font-bold text-primary">{s.value}</span>
                  <span className="ml-1.5 text-[13px] text-on-surface-variant">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </SpotlightSurface>

        {/* Search + filter */}
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="surface-panel relative w-full rounded-2xl sm:w-96">
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
            <input
              className="w-full rounded-2xl border-none bg-transparent py-3 pl-10 pr-4 text-[15px] text-on-surface placeholder-outline transition-all focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder={t.searchPlaceholder}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            {filterBtns.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setTypeFilter(f)}
                className={`whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                  typeFilter === f
                    ? 'bg-primary text-white'
                    : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest'
                }`}
              >
                {f === 'All' ? t.allTypes : (f === 'Journal' ? t.statsJournals : t.statsConferences)}
              </button>
            ))}
          </div>
        </div>

        {/* Publication list */}
        <div className="space-y-5">
          {filtered.length === 0 && (
            <div className="py-20 text-center text-on-surface-variant">
              <Icon name="search_off" className="mb-3 text-[40px] text-outline" />
              <p className="text-[15px]">{t.noResults}</p>
            </div>
          )}
          {filtered.map((item) => (
            <SpotlightSurface as="article" key={item.title} className="publication-card group surface-panel rounded-[1.5rem] p-7">
              <div className="flex flex-col gap-5 md:flex-row md:items-start">
                <div className="flex-1">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className={`rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${item.type === 'Journal' ? 'bg-secondary/10 text-secondary' : 'bg-primary/10 text-primary'}`}>
                      {item.type}
                    </span>
                    <span className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold ${item.status === 'Published' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {item.status}
                    </span>
                    {item.tags.slice(0, 2).map((tag) => (
                      <span key={tag} className="rounded-md bg-surface-container px-2.5 py-0.5 text-[11px] text-on-surface-variant">{tag}</span>
                    ))}
                  </div>
                  <h2 className="mb-1.5 text-[17px] font-semibold leading-snug text-on-surface">{item.title}</h2>
                  <p className="mb-0.5 text-[13px] font-medium text-primary">{item.authors}</p>
                  <p className="mb-3 text-[12px] text-on-surface-variant">{item.venue} · {item.year}</p>
                  <p className="mb-5 text-[14px] leading-relaxed text-on-surface-variant">{item.summary}</p>
                  <div className="flex flex-wrap gap-4">
                    {item.url && (
                      <a className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary opacity-0 translate-y-2 pointer-events-none transition-[opacity,transform] duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto hover:underline" href={item.url} target="_blank" rel="noopener noreferrer">
                        <Icon name="description" className="text-[18px]" /> {t.viewPaper}
                      </a>
                    )}
                    {item.doi && (
                      <a className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-on-surface-variant opacity-0 translate-y-2 pointer-events-none transition-[opacity,transform] duration-300 delay-75 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto hover:text-primary" href={item.doi} target="_blank" rel="noopener noreferrer">
                        <Icon name="link" className="text-[18px]" /> {t.doi}
                      </a>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="text-[32px] font-bold leading-none text-outline/40">{item.year}</span>
                </div>
              </div>
            </SpotlightSurface>
          ))}
        </div>

        {/* Under review */}
        <div className="mt-14">
          <div className="mb-6 flex items-center gap-4">
            <h2 className="font-headline-md text-headline-md text-on-surface">{t.underReviewHeading}</h2>
            <div className="h-px flex-1 bg-outline-variant/30" />
          </div>
          <div className="space-y-3">
            {submissions.map((s) => (
              <div key={s.title} className="flex flex-col gap-1 rounded-[1.25rem] border border-dashed border-outline-variant/60 bg-surface-container-low px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div>
                  <p className="text-[14px] font-semibold text-on-surface">{s.title}</p>
                  <p className="text-[12px] text-on-surface-variant">{s.venue}{s.if ? ` · ${s.if}` : ''}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-semibold text-amber-700">{t.underReviewBadge}</span>
                  <span className="text-[12px] text-outline">{s.year}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Research projects */}
        <div className="mt-14">
          <div className="mb-6 flex items-center gap-4">
            <h2 className="font-headline-md text-headline-md text-on-surface">{t.researchProjectsHeading}</h2>
            <div className="h-px flex-1 bg-outline-variant/30" />
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {researchProjects.map((proj) => (
              <SpotlightSurface as="article" key={proj.title} className="group surface-panel flex flex-col rounded-[1.5rem] p-6">
                <div className="mb-3 flex flex-wrap gap-2">
                  {proj.tags.map((tag) => (
                    <span key={tag} className="rounded-md bg-surface-container px-2.5 py-0.5 text-[11px] text-on-surface-variant">{tag}</span>
                  ))}
                </div>
                <h3 className="mb-2 text-[16px] font-semibold text-on-surface">{proj.title}</h3>
                <p className="mb-5 flex-1 text-[14px] leading-relaxed text-on-surface-variant">{proj.description}</p>
                <a href={proj.url} target="_blank" rel="noopener noreferrer"
                   className="inline-flex translate-y-1 items-center gap-1.5 text-[13px] font-semibold text-primary opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 hover:underline">
                  <Icon name="code" className="text-[18px]" /> {t.viewOnGitHub}
                </a>
              </SpotlightSurface>
            ))}
          </div>
        </div>

        {/* ── On My Radar hover-cards ── */}
        <div className="mt-14">
          <div className="mb-6 flex items-center gap-4">
            <h2 className="font-headline-md text-headline-md text-on-surface">{t.radarHeading}</h2>
            <div className="h-px flex-1 bg-outline-variant/30" />
          </div>
          <div className="grid grid-cols-1 gap-5">
            {[
              {
                name: 'FLUX.1', org: 'Black Forest Labs',
                tags: ['Flow Matching', 'Text-to-Image', 'Diffusion Transformer'],
                desc: 'State-of-the-art text-to-image using rectified flow transformers with superior prompt following and photorealism.',
                gradient: 'from-amber-400/30 via-orange-300/15 to-yellow-200/5',
                icon: 'image', mediaType: 'image',
                media: 'https://huggingface.co/black-forest-labs/FLUX.1-dev/media/main/dev_grid.jpg',
                paper: 'https://arxiv.org/abs/2408.11039', hf: 'https://huggingface.co/black-forest-labs/FLUX.1-dev',
              },
              {
                name: 'FLUX.2', org: 'Black Forest Labs',
                tags: ['Flow Matching', 'Text-to-Image', 'Image Editing'],
                desc: 'Enhanced 32B FLUX model unifying generation and editing with improved multi-subject composition.',
                gradient: 'from-amber-500/30 via-yellow-400/15 to-orange-300/5',
                icon: 'image', mediaType: 'image',
                media: 'https://huggingface.co/black-forest-labs/FLUX.2-dev/media/main/teaser_generation.png',
                paper: 'https://blackforestlabs.ai', hf: 'https://huggingface.co/black-forest-labs/FLUX.2-dev',
              },
              {
                name: 'Stable Diffusion 3', org: 'Stability AI',
                tags: ['Multimodal Diffusion Transformer', 'Text-to-Image', 'Triplane Latent'],
                desc: 'Multi-modal diffusion transformer with triplane latent space for high-fidelity controllable image synthesis.',
                gradient: 'from-violet-500/30 via-purple-400/15 to-fuchsia-300/5',
                icon: 'auto_awesome', mediaType: 'image',
                media: 'https://huggingface.co/stabilityai/stable-diffusion-3-medium/media/main/sd3demo.jpg',
                paper: 'https://arxiv.org/abs/2403.03206', hf: 'https://huggingface.co/stabilityai/stable-diffusion-3-medium',
              },
              {
                name: 'Stable Diffusion 3.5', org: 'Stability AI',
                tags: ['Multimodal Diffusion Transformer', 'Text-to-Image', 'Fast Inference'],
                desc: 'Improved SD3 with enhanced typography, complex prompt understanding, and resource-efficient inference at 8B parameters.',
                gradient: 'from-purple-500/30 via-violet-400/15 to-indigo-300/5',
                icon: 'auto_awesome', mediaType: 'image',
                media: 'https://huggingface.co/stabilityai/stable-diffusion-3.5-large/media/main/sd3.5_large_demo.png',
                paper: 'https://stability.ai/news/stable-diffusion-3-5', hf: 'https://huggingface.co/stabilityai/stable-diffusion-3.5-large',
              },
              {
                name: 'LTX-2', org: 'Lightricks',
                tags: ['Text-to-Video', 'Diffusion Transformer', 'Audio-Video'],
                desc: 'First open-source audio-video diffusion foundation model with near real-time generation and synchronized audio.',
                gradient: 'from-cyan-500/30 via-sky-400/15 to-blue-300/5',
                icon: 'videocam', mediaType: 'video',
                media: 'https://github.com/user-attachments/assets/4414adc0-086c-43de-b367-9362eeb20228',
                paper: 'https://arxiv.org/abs/2601.03233', hf: 'https://huggingface.co/Lightricks/LTX-2',
              },
              {
                name: 'SeeDance', org: 'ByteDance',
                tags: ['Human Motion', 'Pose-driven', 'Video Generation'],
                desc: 'Pose-driven human video synthesis enabling realistic dance and motion transfer from reference sequences.',
                gradient: 'from-rose-500/30 via-pink-400/15 to-red-300/5',
                icon: 'directions_run', mediaType: 'video',
                media: '/media/seedance.mp4',
                paper: 'https://seed.bytedance.com/en/seedance',
              },
              {
                name: 'Wan2.2', org: 'Alibaba DAMO',
                tags: ['Text-to-Video', 'Open-source', 'Multilingual'],
                desc: 'Open-source video generation with strong multilingual prompting and smooth temporal consistency.',
                gradient: 'from-emerald-500/30 via-teal-400/15 to-green-300/5',
                icon: 'movie', mediaType: 'video',
                media: 'https://github.com/user-attachments/assets/4aca6063-60bf-4953-bfb7-e265053f49ef',
                paper: 'https://arxiv.org/abs/2503.20314', github: 'https://github.com/Wan-Video/Wan2.1',
              },
            ].map(m => (
              <SpotlightSurface as="article" key={m.name}
                className="group surface-panel flex flex-col overflow-hidden rounded-[1.5rem] sm:flex-row"
                onMouseEnter={(e) => { const v = e.currentTarget.querySelector('video'); if (v) v.muted = false; }}
                onMouseLeave={(e) => { const v = e.currentTarget.querySelector('video'); if (v) v.muted = true; }}>
                {/* Media panel — top on mobile, left column on sm+ */}
                <div className="relative h-52 shrink-0 overflow-hidden sm:h-auto sm:w-80">
                  {m.mediaType === 'image' && (
                    <img src={m.media} alt={m.name}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  )}
                  {m.mediaType === 'video' && (
                    <video src={m.media} autoPlay muted playsInline
                      onEnded={(e) => { e.currentTarget.load(); e.currentTarget.play(); }}
                      className="absolute inset-0 h-full w-full object-cover" />
                  )}
                  {m.mediaType === 'none' && (
                    <div className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br ${m.gradient}`}>
                      <Icon name={m.icon} className="text-[56px] text-on-surface/10" />
                    </div>
                  )}
                  {/* Subtle right-edge fade into card on desktop */}
                  {m.mediaType !== 'none' && (
                    <div className="absolute inset-0 hidden bg-gradient-to-r from-transparent to-surface/20 sm:block" />
                  )}
                </div>
                {/* Content panel */}
                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {m.tags.map(tag => (
                      <span key={tag} className="rounded-md bg-surface-container px-2.5 py-0.5 text-[11px] text-on-surface-variant">{tag}</span>
                    ))}
                  </div>
                  <h3 className="mb-0.5 text-[16px] font-semibold text-on-surface">{m.name}</h3>
                  <p className="mb-2 text-[12px] font-medium text-primary">{m.org}</p>
                  <p className="mb-4 flex-1 text-[13px] leading-relaxed text-on-surface-variant">{m.desc}</p>
                  {/* Hover-reveal links */}
                  <div className="flex translate-y-1 flex-wrap gap-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    {m.paper && (
                      <a href={m.paper} target="_blank" rel="noopener noreferrer"
                         className="flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/20">
                        <Icon name="article" className="text-[13px]" /> Paper
                      </a>
                    )}
                    {m.hf && (
                      <a href={m.hf} target="_blank" rel="noopener noreferrer"
                         className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-high">
                        <Icon name="hub" className="text-[13px]" /> HF
                      </a>
                    )}
                    {m.github && (
                      <a href={m.github} target="_blank" rel="noopener noreferrer"
                         className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-high">
                        <Icon name="code" className="text-[13px]" /> GitHub
                      </a>
                    )}
                  </div>
                </div>
              </SpotlightSurface>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

function BlogCard({ post, featured = false }) {
  const { lang } = useLang();
  const t = T[lang].blogs;
  return (
    <NavLink to={`/blogs/${post.slug}`} className="group block h-full">
      <SpotlightSurface
        as="article"
        className={`surface-panel flex h-full overflow-hidden transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:shadow-xl ${
          featured ? 'flex-col md:flex-row rounded-[1.75rem]' : 'flex-col rounded-[1.5rem]'
        }`}
      >
        {/* Cover image */}
        <div className={`relative shrink-0 overflow-hidden ${featured ? 'h-56 md:h-auto md:w-2/5' : 'h-44'}`}>
          {post.coverImage ? (
            <img
              src={post.coverImage}
              alt={post.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/10">
              <Icon name="article" className="text-[48px] text-primary/30" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/5 to-transparent" />
          <span className={`absolute left-4 top-4 rounded-lg px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm shadow-sm
            ${post.category === 'Research' ? 'bg-primary/90 text-white' :
              post.category === 'Engineering' ? 'bg-emerald-600/90 text-white' :
              post.category === 'Personal' ? 'bg-secondary/90 text-white' :
              'bg-white/90 text-primary'}`}>
            {post.category}
          </span>
          {featured && (
            <span className="absolute right-4 top-4 flex items-center gap-1 rounded-lg bg-amber-400/90 px-2.5 py-1 text-[11px] font-bold text-amber-900 backdrop-blur-sm shadow-sm">
              <Icon name="bolt" className="text-[13px]" /> {t.latest}
            </span>
          )}
        </div>

        {/* Content */}
        <div className={`flex flex-1 flex-col ${featured ? 'p-7' : 'p-5'}`}>
          <div className="mb-2 flex items-center gap-2 text-[11px] text-outline">
            <Icon name="calendar_today" className="text-[13px]" />
            <span>{post.date}</span>
            <span>·</span>
            <Icon name="schedule" className="text-[13px]" />
            <span>{post.readTime}</span>
          </div>
          <h2 className={`mb-2.5 font-semibold leading-snug text-on-surface transition-colors group-hover:text-primary ${featured ? 'text-[20px]' : 'text-[16px]'}`}>
            {post.title}
          </h2>
          <p className={`flex-1 leading-relaxed text-on-surface-variant ${featured ? 'text-[15px] mb-5' : 'text-[13px] mb-4 line-clamp-3'}`}>
            {post.excerpt}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {post.tags.slice(0, featured ? 4 : 3).map((tag) => (
              <span key={tag} className="rounded-md bg-surface-container-low px-2 py-0.5 text-[11px] text-on-surface-variant">
                {tag}
              </span>
            ))}
          </div>
          <div className="mt-4 translate-y-2 opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
              {t.readPost} <Icon name="arrow_forward" className="text-[14px] transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </SpotlightSurface>
    </NavLink>
  );
}

const BLOG_PER_PAGE = 10;

function CrossFadeVideo({ videos, className = '' }) {
  const aRef = useRef(null);
  const bRef = useRef(null);
  const [aFront, setAFront] = useState(true);
  const idxRef = useRef({ a: 0, b: 1 });

  const handleEnded = useCallback((side) => {
    const isA = side === 'a';
    const backRef = isA ? bRef : aRef;
    if (backRef.current) backRef.current.play();
    setAFront(f => !f);
    setTimeout(() => {
      const n = videos.length;
      const { a, b } = idxRef.current;
      const next = ((isA ? b : a) + 1) % n;
      const staleRef = isA ? aRef : bRef;
      if (isA) idxRef.current.a = next;
      else idxRef.current.b = next;
      if (staleRef.current) {
        staleRef.current.src = videos[next];
        staleRef.current.load();
      }
    }, 600);
  }, [videos]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <video ref={aRef} src={videos[0]}
        autoPlay muted playsInline
        onEnded={() => handleEnded('a')}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${aFront ? 'opacity-100' : 'opacity-0'}`}
      />
      <video ref={bRef} src={videos[1]}
        muted playsInline preload="auto"
        onEnded={() => handleEnded('b')}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${!aFront ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
const LTX_VIDEOS = [
  'https://videos.ltx.io/LTX-2/LTX-2-model-page/capabilities/style-consistency/ModelP-06-StyleCon-02_opt.mp4',
  'https://videos.ltx.io/LTX-2/LTX-2-model-page/capabilities/style-consistency/ModelP-06-StyleCon-04_opt.mp4',
  'https://videos.ltx.io/LTX-2/LTX-2-model-page/capabilities/style-consistency/ModelP-06-StyleCon-03_opt.mp4',
];

function FloatingPagination({ page, totalPages, onPrev, onNext, onGoTo, t }) {
  if (totalPages <= 1) return null;

  /* show at most 5 page pills; abbreviate with ellipsis if more */
  const buildPages = () => {
    if (totalPages <= 6) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages = [];
    pages.push(1);
    if (page > 3) pages.push('…');
    for (let p = Math.max(2, page - 1); p <= Math.min(totalPages - 1, page + 1); p++) pages.push(p);
    if (page < totalPages - 2) pages.push('…');
    pages.push(totalPages);
    return pages;
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-1 rounded-2xl border border-outline-variant/50 bg-surface-container-lowest/95 p-1.5 shadow-2xl backdrop-blur-md">
      {/* Prev */}
      <button
        type="button"
        onClick={onPrev}
        disabled={page === 1}
        aria-label={t.prev}
        className="flex h-8 w-8 items-center justify-center rounded-xl text-on-surface-variant transition-all hover:bg-surface-container hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-30"
      >
        <Icon name="chevron_left" className="text-[20px]" />
      </button>

      {/* Page pills */}
      {buildPages().map((p, i) =>
        p === '…' ? (
          <span key={`ellipsis-${i}`} className="flex h-8 w-6 items-center justify-center text-[12px] text-outline select-none">
            ···
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onGoTo(p)}
            className={`h-8 min-w-[32px] rounded-xl px-1 text-[13px] font-semibold transition-all ${
              p === page
                ? 'bg-primary text-white shadow-sm scale-105'
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
          >
            {p}
          </button>
        )
      )}

      {/* Next */}
      <button
        type="button"
        onClick={onNext}
        disabled={page === totalPages}
        aria-label={t.next}
        className="flex h-8 w-8 items-center justify-center rounded-xl text-on-surface-variant transition-all hover:bg-surface-container hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-30"
      >
        <Icon name="chevron_right" className="text-[20px]" />
      </button>
    </div>
  );
}

function BlogsPage() {
  const { lang } = useLang();
  const t = T[lang].blogs;
  const [activeCategory, setActiveCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => { setPage(1); }, [activeCategory, query]);

  const q = query.toLowerCase();

  const matchesQuery = (p) =>
    !q ||
    p.title.toLowerCase().includes(q) ||
    (p.excerpt || '').toLowerCase().includes(q) ||
    (p.tags || []).some(tag => tag.toLowerCase().includes(q));

  const filtered = mdPosts.filter((p) => {
    const matchCat = activeCategory === 'All' || p.category === activeCategory;
    return matchCat && matchesQuery(p);
  });

  // Category badge counts follow the current search query
  const catCounts = Object.fromEntries(
    mdCategories.map(c => [
      c,
      c === 'All'
        ? mdPosts.filter(matchesQuery).length
        : mdPosts.filter(p => p.category === c && matchesQuery(p)).length,
    ])
  );

  // Featured hero only on page 1 — always the most-recent post in current filter
  const featuredPost = filtered[0] ?? null;
  const gridAll = filtered.filter(p => p.slug !== featuredPost?.slug);

  // Page 1 holds 9 grid items (1 slot taken by hero), page 2+ holds 10
  const p1Slots = featuredPost ? BLOG_PER_PAGE - 1 : BLOG_PER_PAGE;
  const gridSlice = page === 1
    ? gridAll.slice(0, p1Slots)
    : gridAll.slice(p1Slots + (page - 2) * BLOG_PER_PAGE, p1Slots + (page - 1) * BLOG_PER_PAGE);

  const totalPages = gridAll.length <= p1Slots
    ? 1
    : 1 + Math.ceil((gridAll.length - p1Slots) / BLOG_PER_PAGE);

  return (
    <>
      <ReadingProgress />
      <Header />
      <main className="relative px-4 pb-section-padding pt-24 md:px-8">
        <div className="hero-orb right-0 top-20 h-72 w-72 bg-secondary/10" />
        <div className="mx-auto max-w-container-max">

          {/* Header */}
          <SpotlightSurface as="header" className="surface-panel relative mb-10 overflow-hidden rounded-[2rem] p-8 md:p-10">
            <div className="absolute right-0 top-0 h-full w-2/5 bg-gradient-to-l from-primary/8 to-transparent" />
            <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <span className="section-kicker mb-3 block">{t.kicker}</span>
                <h1 className="mb-2 font-display-lg text-display-lg-mobile text-on-surface md:text-display-lg">{t.heading}</h1>
                <p className="max-w-lg text-[16px] leading-relaxed text-on-surface-variant">
                  {t.desc}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className="text-[40px] font-bold leading-none text-primary">{mdPosts.length}</span>
                <p className="text-[12px] text-outline">{t.posts}</p>
              </div>
            </div>
          </SpotlightSurface>

          {/* Filter bar */}
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {mdCategories.map((cat) => (
                <button key={cat} type="button" onClick={() => setActiveCategory(cat)}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all ${
                    activeCategory === cat
                      ? 'bg-primary text-white shadow-sm'
                      : 'border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-primary/30 hover:text-on-surface'
                  }`}>
                  {cat}
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${activeCategory === cat ? 'bg-white/20 text-white' : 'bg-surface-container text-outline'}`}>
                    {catCounts[cat] ?? 0}
                  </span>
                </button>
              ))}
            </div>
            <div className="surface-panel relative w-full rounded-xl sm:w-64">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-outline" />
              <input
                type="text"
                placeholder={t.searchPlaceholder}
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="w-full rounded-xl border-none bg-transparent py-2.5 pl-9 pr-4 text-[14px] text-on-surface placeholder-outline focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {filtered.length === 0 && (
            <div className="py-24 text-center text-on-surface-variant">
              <Icon name="search_off" className="mb-3 text-[40px] text-outline" />
              <p>{t.noResults}</p>
            </div>
          )}

          {/* Featured / Latest hero — only on page 1 */}
          {page === 1 && featuredPost && (
            <div className="mb-6">
              <BlogCard post={featuredPost} featured />
            </div>
          )}

          {/* Grid */}
          {gridSlice.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {gridSlice.map((post) => (
                <BlogCard key={post.slug} post={post} />
              ))}
            </div>
          )}

          {/* Bottom spacer so floating pill doesn't cover last card */}
          {totalPages > 1 && <div className="h-16" />}

        </div>
      </main>
      <Footer />

      {/* Floating pagination pill */}
      <FloatingPagination
        page={page}
        totalPages={totalPages}
        onPrev={() => { setPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        onNext={() => { setPage(p => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        onGoTo={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        t={t}
      />
    </>
  );
}

function ReadingProgress() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const total = el.scrollHeight - el.clientHeight;
      setPct(total > 0 ? (el.scrollTop / total) * 100 : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className="fixed left-0 top-0 z-[9999] h-[3px] w-full bg-primary/20">
      <div className="h-full bg-primary transition-all duration-75" style={{ width: `${pct}%` }} />
    </div>
  );
}

function PostPage() {
  const { lang } = useLang();
  const t = T[lang].post;
  const { slug } = useParams();
  const post = getPostBySlug(slug);
  const [activeId, setActiveId] = useState('');
  const [copied, setCopied] = useState(false);
  const contentRef = useRef(null);

  useEffect(() => {
    if (!post || !contentRef.current) return;
    const els = Array.from(contentRef.current.querySelectorAll('h2,h3'));
    if (!els.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find(e => e.isIntersecting);
        if (hit) setActiveId(hit.target.id);
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: 0 }
    );
    els.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [post]);

  const copyLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!post) {
    return (
      <>
        <Header />
        <main className="mx-auto max-w-container-max px-8 pb-20 pt-32 text-center">
          <Icon name="article" className="mb-4 text-[56px] text-outline" />
          <h1 className="mb-3 text-[28px] font-bold text-on-surface">{t.postNotFound}</h1>
          <NavLink to="/blogs" className="text-primary hover:underline">{t.backToBlog}</NavLink>
        </main>
        <Footer />
      </>
    );
  }

  const tocHeadings = post.headings.filter(h => h.depth >= 2 && h.depth <= 3);

  const related = mdPosts
    .filter(p => p.slug !== post.slug)
    .filter(p => p.category === post.category || post.tags.some(t => p.tags.includes(t)))
    .slice(0, 3);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = encodeURIComponent(post.title);

  return (
    <>
      <ReadingProgress />
      <Header />
      <main className="relative px-4 pb-20 pt-28 md:px-6">
        <div className="mx-auto flex max-w-[1220px] gap-12">

          {/* ── Article ── */}
          <article className="min-w-0 flex-1">
            <NavLink to="/blogs" className="mb-8 inline-flex items-center gap-1.5 text-[13px] font-semibold text-on-surface-variant transition-colors hover:text-primary">
              <Icon name="arrow_back" className="text-[16px]" /> {t.allPosts}
            </NavLink>

            {post.coverImage && (
              <div className="mb-8 overflow-hidden rounded-[1.75rem]">
                <img src={post.coverImage} alt={post.title} className="h-64 w-full object-cover md:h-80" />
              </div>
            )}

            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className={`rounded-lg px-2.5 py-0.5 text-[11px] font-bold
                ${post.category === 'Research' ? 'bg-primary/10 text-primary' :
                  post.category === 'Engineering' ? 'bg-emerald-100 text-emerald-700' :
                  'bg-secondary/10 text-secondary'}`}>
                {post.category}
              </span>
              <span className="text-[12px] text-outline">{post.date}</span>
              <span className="text-outline">·</span>
              <span className="text-[12px] text-outline">{post.readTime}</span>
            </div>

            <h1 className="mb-4 text-[24px] font-bold leading-tight text-on-surface sm:text-[30px] md:text-[36px]">{post.title}</h1>

            <div className="mb-8 flex flex-wrap gap-1.5">
              {post.tags.map(t => (
                <span key={t} className="rounded-md bg-surface-container px-2.5 py-1 text-[12px] text-on-surface-variant">{t}</span>
              ))}
            </div>

            <hr className="mb-8 border-outline-variant/40" />

            {/* ── Markdown body ── */}
            <div
              ref={contentRef}
              className="post-content"
              dangerouslySetInnerHTML={{ __html: post.html }}
            />

            {/* ── Mobile share strip ── */}
            <div className="mt-12 flex flex-wrap items-center gap-2 xl:hidden">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-widest text-outline">{t.share}</span>
              {[
                { label: copied ? t.copied : t.copyLink, icon: copied ? 'check_circle' : 'link', action: copyLink, href: null },
                { label: 'X', icon: null, action: null, href: `https://x.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(shareUrl)}` },
                { label: 'LinkedIn', icon: null, action: null, href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}` },
                { label: 'Facebook', icon: null, action: null, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}` },
              ].map(btn => btn.href ? (
                <a key={btn.label} href={btn.href} target="_blank" rel="noopener noreferrer"
                  className="rounded-lg border border-outline-variant px-3 py-1.5 text-[12px] font-semibold text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary">
                  {btn.label}
                </a>
              ) : (
                <button key={btn.label} type="button" onClick={btn.action}
                  className="flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1.5 text-[12px] font-semibold text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary">
                  {btn.icon && <Icon name={btn.icon} className="text-[14px]" />}
                  {btn.label}
                </button>
              ))}
            </div>

            {/* ── Related posts ── */}
            {related.length > 0 && (
              <div className="mt-14">
                <div className="mb-6 flex items-center gap-4">
                  <h2 className="text-[18px] font-bold text-on-surface">{t.relatedPosts}</h2>
                  <div className="h-px flex-1 bg-outline-variant/30" />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {related.map(p => (
                    <NavLink key={p.slug} to={`/blogs/${p.slug}`}
                      className="group flex flex-col gap-3 rounded-[1.25rem] border border-outline-variant/50 bg-surface-container-lowest p-5 transition-[transform,border-color,box-shadow] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
                      <span className="text-[11px] font-bold text-primary/70">{p.category}</span>
                      <h3 className="text-[14px] font-semibold leading-snug text-on-surface line-clamp-2 group-hover:text-primary">{p.title}</h3>
                      <p className="text-[12px] text-outline">{p.date} · {p.readTime}</p>
                    </NavLink>
                  ))}
                </div>
              </div>
            )}

            {/* ── Back nav ── */}
            <div className="mt-12 border-t border-outline-variant/30 pt-8">
              <NavLink to="/blogs" className="inline-flex items-center gap-2 rounded-xl border border-outline-variant px-5 py-2.5 text-[14px] font-semibold text-on-surface transition-colors hover:border-primary/40 hover:text-primary">
                <Icon name="arrow_back" className="text-[18px]" /> {t.backToBlogBtn}
              </NavLink>
            </div>

            {/* ── Giscus comments ── */}
            {import.meta.env.VITE_GISCUS_REPO_ID && import.meta.env.VITE_GISCUS_REPO_ID !== 'REPLACE_WITH_REPO_ID' ? (
              <div className="mt-14">
                <div className="mb-6 flex items-center gap-4">
                  <h2 className="text-[18px] font-bold text-on-surface">{t.commentsHeading}</h2>
                  <div className="h-px flex-1 bg-outline-variant/30" />
                </div>
                <div className="rounded-[1.5rem] border border-outline-variant/40 bg-surface-container-lowest p-6">
                  <Giscus
                    repo={import.meta.env.VITE_GISCUS_REPO}
                    repoId={import.meta.env.VITE_GISCUS_REPO_ID}
                    category="Blog Comments"
                    categoryId={import.meta.env.VITE_GISCUS_CATEGORY_ID}
                    mapping="pathname"
                    strict="0"
                    reactionsEnabled="1"
                    emitMetadata="0"
                    inputPosition="top"
                    theme="light"
                    lang="en"
                    loading="lazy"
                  />
                </div>
              </div>
            ) : null}
          </article>

          {/* ── TOC sidebar ── */}
          {tocHeadings.length > 1 && (
            <aside className="hidden w-72 shrink-0 xl:block">
              <div className="sticky top-36 space-y-6">

                {/* TOC */}
                <div className="rounded-[1.25rem] border border-outline-variant/40 bg-surface-container-lowest p-5">
                  <p className="mb-4 text-[11px] font-bold uppercase tracking-widest text-outline">{t.onThisPage}</p>
                  <nav className="space-y-0.5">
                    {tocHeadings.map(h => (
                      <a key={h.id} href={`#${h.id}`}
                        className={`flex items-start gap-2 rounded-lg py-1.5 text-[13px] leading-snug transition-colors
                          ${h.depth === 3 ? 'pl-6 pr-3' : 'px-3'}
                          ${activeId === h.id
                            ? 'bg-primary/8 font-semibold text-primary'
                            : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                          }`}
                      >
                        {h.depth === 3 && <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-current opacity-40" />}
                        <span>{h.text}</span>
                      </a>
                    ))}
                  </nav>
                </div>

                {/* Share */}
                <div className="rounded-[1.25rem] border border-outline-variant/40 bg-surface-container-lowest p-5">
                  <p className="mb-4 text-[11px] font-bold uppercase tracking-widest text-outline">{t.shareThisPost}</p>
                  <div className="space-y-1">
                    <button type="button" onClick={copyLink}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface">
                      <Icon name={copied ? 'check_circle' : 'link'} className={`text-[18px] ${copied ? 'text-emerald-500' : 'text-outline'}`} />
                      <span>{copied ? t.linkCopied : t.copyLink}</span>
                    </button>
                    {[
                      {
                        label: t.shareOnX,
                        icon: <span className="flex h-[18px] w-[18px] items-center justify-center text-[13px] font-black text-outline">𝕏</span>,
                        href: `https://x.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(shareUrl)}`,
                      },
                      {
                        label: t.shareOnLinkedIn,
                        icon: <svg className="h-[18px] w-[18px] text-outline" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>,
                        href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
                      },
                      {
                        label: t.shareOnFacebook,
                        icon: <svg className="h-[18px] w-[18px] text-outline" fill="currentColor" viewBox="0 0 24 24"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"/></svg>,
                        href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
                      },
                    ].map(item => (
                      <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer"
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface">
                        {item.icon}
                        <span>{item.label}</span>
                      </a>
                    ))}
                  </div>
                </div>

              </div>
            </aside>
          )}

        </div>
      </main>
      <Footer />
    </>
  );
}

function AppRoutes() {
  return (
    <>
      <BackgroundOrbs />
      <RippleClickOverlay />
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/publications" element={<PublicationsPage />} />
        <Route path="/blogs" element={<BlogsPage />} />
        <Route path="/blogs/:slug" element={<PostPage />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
    return 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => setTheme(t => t === 'dark' ? 'light' : 'dark'), []);
  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('lang') || 'en');
  const setLang = useCallback((l) => { setLangState(l); localStorage.setItem('lang', l); }, []);
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export default function AppClean() {
  return (
    <ThemeProvider>
      <LangProvider>
        <AppRoutes />
      </LangProvider>
    </ThemeProvider>
  );
}
