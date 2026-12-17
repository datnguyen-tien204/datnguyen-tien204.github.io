import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import Giscus from '@giscus/react';
import 'katex/dist/katex.min.css';
import { FaEnvelope, FaFilePdf, FaGithub, FaLinkedin } from 'react-icons/fa6';
import { SiGooglescholar } from 'react-icons/si';
import { posts, getPostBySlug } from './lib/posts';
import {
  ME, profile, bio, interests, news, ongoing, publications, manuscripts,
  projects, experience, education, awards,
} from './data/profile';

const LAST_UPDATED = 'December 2026';

const TOPIC_CLASS = {
  'Detection': 'c-blue',
  'Generative': 'c-violet',
  'Autonomous driving': 'c-teal',
  'Earth observation': 'c-green',
  'Segmentation': 'c-amber',
  'Recognition': 'c-slate',
  'Survey': 'c-slate',
};

const LINK_ICONS = {
  Email: FaEnvelope,
  CV: FaFilePdf,
  'Google Scholar': SiGooglescholar,
  GitHub: FaGithub,
  LinkedIn: FaLinkedin,
};

const STATUS_CLASS = {
  'Accepted': 'b-green',
  'Published': 'b-blue',
  'In preparation': 'b-amber',
};

const SECTIONS = [
  ['about', 'About'],
  ['news', 'News'],
  ['publications', 'Publications'],
  ['ongoing', 'Ongoing Research'],
  ['experience', 'Experience'],
  ['education', 'Education'],
  ['awards', 'Awards'],
];

const visitLogEndpoint = import.meta.env.PROD && import.meta.env.VITE_VISIT_LOG_URL;
const exclusionKey = 'portfolio-exclude-homepage-visits';
const updateInterval = 15_000;

function isExcluded() {
  const setting = new URLSearchParams(window.location.search).get('skip_visit_log');
  try {
    if (setting === '1') window.localStorage.setItem(exclusionKey, '1');
    if (setting === '0') window.localStorage.removeItem(exclusionKey);
    return window.localStorage.getItem(exclusionKey) === '1';
  } catch {
    return setting === '1';
  }
}

function VisitorAnalytics() {
  const { pathname } = useLocation();
  const onHomepage = Boolean(visitLogEndpoint) && pathname === '/';

  useEffect(() => {
    if (!onHomepage || isExcluded()) return;

    let visitId;
    let campaign = '';
    let cvClicked = false;
    let visibleSince = null;
    let visibleMs = 0;
    let timer;

    function report() {
      const activeMs = visibleSince === null ? 0 : performance.now() - visibleSince;
      void fetch(visitLogEndpoint, {
        method: 'POST',
        body: JSON.stringify({ visitId, visibleMs: Math.round(visibleMs + activeMs), campaign, cvClicked }),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        keepalive: true,
      }).catch(() => {});
    }

    function resume() {
      if (document.visibilityState !== 'visible' || visibleSince !== null) return;

      visibleSince = performance.now();
      if (!visitId) {
        visitId = window.crypto.randomUUID();
        const campaignParam = new URLSearchParams(window.location.search).get('utm_campaign') || '';
        campaign = /^[a-z0-9_-]{1,80}$/i.test(campaignParam) ? campaignParam : '';
        cvClicked = false;
        visibleMs = 0;
        report();
      }
      timer = window.setInterval(report, updateInterval);
    }

    function pause() {
      if (visibleSince === null) return;

      visibleMs += performance.now() - visibleSince;
      visibleSince = null;
      window.clearInterval(timer);
      report();
    }

    function visibilityChanged() {
      if (document.visibilityState === 'visible') resume();
      else pause();
    }

    function pageHidden() {
      pause();
      visitId = undefined;
    }

    function trackCvClick(event) {
      if (!visitId || cvClicked || event.button > 1) return;
      if (!(event.target instanceof Element) || !event.target.closest('a[href="/cv.pdf"]')) return;

      cvClicked = true;
      report();
    }

    document.addEventListener('click', trackCvClick, true);
    document.addEventListener('auxclick', trackCvClick, true);
    document.addEventListener('visibilitychange', visibilityChanged);
    window.addEventListener('pagehide', pageHidden);
    window.addEventListener('pageshow', resume);
    resume();

    return () => {
      pause();
      document.removeEventListener('click', trackCvClick, true);
      document.removeEventListener('auxclick', trackCvClick, true);
      document.removeEventListener('visibilitychange', visibilityChanged);
      window.removeEventListener('pagehide', pageHidden);
      window.removeEventListener('pageshow', resume);
    };
  }, [onHomepage]);

  return onHomepage ? (
    <p className="container visit-notice">Homepage analytics record time viewed, approximate IP location, link campaigns, and CV clicks.</p>
  ) : null;
}

/* ── Shared pieces ──────────────────────────────────────── */

function Header({ activeSection }) {
  const publicationsActive = activeSection === 'publications';
  const homeActive = activeSection && !publicationsActive;

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand">{profile.name}</Link>
        <nav className="site-nav">
          <Link to="/" className={homeActive ? 'active' : undefined} aria-current={homeActive ? 'page' : undefined}>Home</Link>
          <Link to="/#publications" className={publicationsActive ? 'active' : undefined} aria-current={publicationsActive ? 'location' : undefined}>Publications</Link>
          <NavLink to="/blog">Blog</NavLink>
          <a href="/cv.pdf" target="_blank" rel="noopener noreferrer">CV</a>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span>Last updated {LAST_UPDATED}</span>
      </div>
      <VisitorAnalytics />
    </footer>
  );
}

function ExtLink({ href, className, children }) {
  const external = /^https?:/.test(href) || href.endsWith('.pdf');
  return (
    <a href={href} className={className} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>
  );
}

function Topic({ name }) {
  if (!name) return null;
  return <span className={`topic ${TOPIC_CLASS[name] || 'c-slate'}`}>{name}</span>;
}

function Badge({ status }) {
  return <span className={`badge ${STATUS_CLASS[status] || 'b-blue'}`}>{status}</span>;
}

function Authors({ list }) {
  return (
    <div className="authors">
      {list.map((a, i) => (
        <span key={a + i}>
          {a === ME ? <b className="me">{a}</b> : a}
          {i < list.length - 1 ? ', ' : ''}
        </span>
      ))}
    </div>
  );
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="section">
      <h2 className="section-title">{title}</h2>
      {children}
    </section>
  );
}

/* ── Home ───────────────────────────────────────────────── */

function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const onScroll = () => {
      // The active section is the last one whose top has passed below the sticky header.
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) current = id;
      }
      // At the very bottom of the page, highlight the last section.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = ids[ids.length - 1];
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);
  return active;
}

const SECTION_IDS = SECTIONS.map(([id]) => id);

function Sidebar({ activeSection }) {
  return (
    <aside className="sidebar">
      <div className="profile-card">
        <img className="photo" src={profile.photo} alt={profile.name} />
        <h1 className="name">{profile.name}</h1>
        <p className="tagline">{profile.tagline}</p>
        <ul className="affil">
          {profile.affiliation.map((a) => <li key={a}>{a}</li>)}
          <li className="muted">{profile.location}</li>
        </ul>
        <div className="profile-links">
          {profile.links.map((l) => {
            const Icon = LINK_ICONS[l.label];
            return (
              <ExtLink key={l.label} href={l.url} className="plink">
                {Icon && <Icon className="plink-icon" aria-hidden="true" />}
                <span>{l.label}</span>
              </ExtLink>
            );
          })}
        </div>
      </div>
      <nav className="toc">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`} className={activeSection === id ? 'active' : ''} aria-current={activeSection === id ? 'location' : undefined}>{label}</a>
        ))}
      </nav>
    </aside>
  );
}

function Paper({ p }) {
  const status = p.status || 'Published';
  return (
    <div className="paper">
      <div className="paper-head">
        <Topic name={p.topic} />
        <Badge status={status} />
      </div>
      <div className="paper-title">{p.title}</div>
      <Authors list={p.authors} />
      {p.venue && <div className="venue">{p.venue}{p.year ? `, ${p.year}` : ''}</div>}
      {p.note && <div className="venue">{p.note}</div>}
      {p.desc && <p className="desc">{p.desc}</p>}
      {p.links && (
        <div className="paper-links">
          {p.links.map((l) => <ExtLink key={l.url} href={l.url} className="chip-link">{l.label}</ExtLink>)}
        </div>
      )}
    </div>
  );
}

function Timeline({ items }) {
  return (
    <ol className="timeline">
      {items.map((e) => (
        <li key={e.org + e.date}>
          <div className="tl-date">{e.date}</div>
          <div className="tl-body">
            <div className="tl-org">{e.org}</div>
            {e.role && <div className="tl-role">{e.role}</div>}
            {e.text && <p>{e.text}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function HomePage() {
  const { hash, key } = useLocation();
  const activeSection = useActiveSection(SECTION_IDS);

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView();
  }, [hash, key]);

  return (
    <>
      <Header activeSection={activeSection} />
      <main className="container home">
        <Sidebar activeSection={activeSection} />
        <div className="content">
          <Section id="about" title="About">
            {bio.map((b, i) => <p key={i} className="bio" dangerouslySetInnerHTML={{ __html: b }} />)}
            <div className="interests">
              <div className="label">Research interests</div>
              <ul>
                {interests.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          </Section>

          <Section id="news" title="News">
            <ul className="news">
              {news.map((n) => (
                <li key={n.text}>
                  <span className="news-date">{n.date}</span>
                  <span dangerouslySetInnerHTML={{ __html: n.text }} />
                </li>
              ))}
            </ul>
          </Section>

          <Section id="publications" title="Publications">
            <h3 className="sub">Published and accepted</h3>
            {publications.map((p) => <Paper key={p.title} p={p} />)}
            <h3 className="sub">Manuscripts in preparation</h3>
            {manuscripts.map((p) => <Paper key={p.title} p={p} />)}
          </Section>

          <Section id="ongoing" title="Ongoing Research">
            <ul className="ongoing">
              {ongoing.map((o) => (
                <li key={o.title}>
                  <div className="tl-head"><b>{o.title}</b><span className="muted small">{o.meta}</span></div>
                  <p>{o.text}</p>
                </li>
              ))}
            </ul>
            <h3 className="sub">Other projects</h3>
            <ul className="projects">
              {projects.map((p) => (
                <li key={p.title}>
                  <ExtLink href={p.url}>{p.title}</ExtLink> <span className="muted">· {p.year}</span>
                  <p>{p.text}</p>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="experience" title="Experience">
            <Timeline items={experience} />
          </Section>

          <Section id="education" title="Education">
            <Timeline items={education} />
          </Section>

          <Section id="awards" title="Honors and Awards">
            <ul className="news">
              {awards.map((a) => (
                <li key={a.text}>
                  <span className="news-date">{a.date}</span>
                  <span>{a.text}</span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </main>
    </>
  );
}

/* ── Blog ───────────────────────────────────────────────── */

function formatDate(d) {
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function BlogPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const counts = useMemo(() => {
    const c = {};
    posts.forEach((p) => { c[p.category] = (c[p.category] || 0) + 1; });
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, []);

  const byYear = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = posts.filter((p) => (category === 'All' || p.category === category) && (!q
      || p.title.toLowerCase().includes(q)
      || p.excerpt.toLowerCase().includes(q)
      || p.tags.some((t) => t.toLowerCase().includes(q))));
    const groups = {};
    list.forEach((p) => {
      const y = (p.date || '').slice(0, 4) || 'Undated';
      (groups[y] ||= []).push(p);
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [query, category]);

  return (
    <>
      <Header />
      <main className="container home">
        <aside className="sidebar">
          <div className="blog-side">
            <h1 className="name">Blog</h1>
            <input
              className="search"
              type="search"
              placeholder="Search posts"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="cat-list">
              <button type="button" className={category === 'All' ? 'active' : ''} onClick={() => setCategory('All')}>
                <span>All posts</span><span className="count">{posts.length}</span>
              </button>
              {counts.map(([c, n]) => (
                <button key={c} type="button" className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>
                  <span>{c}</span><span className="count">{n}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
        <div className="content">
          {byYear.length === 0 && <p className="muted">No posts match your search.</p>}
          {byYear.map(([year, list]) => (
            <section key={year} className="section">
              <h2 className="section-title">{year}</h2>
              <ul className="post-list">
                {list.map((p) => (
                  <li key={p.slug}>
                    <Link to={`/blog/${p.slug}`} className="post-link">{p.title}</Link>
                    <div className="post-meta">
                      <span>{formatDate(p.date)}</span>
                      <span className="topic c-blue">{p.category}</span>
                      {p.readTime && <span>{p.readTime}</span>}
                    </div>
                    {p.excerpt && <p className="post-excerpt">{p.excerpt}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}

function PostPage() {
  const { slug } = useParams();
  const post = getPostBySlug(slug);
  const [active, setActive] = useState('');
  const contentRef = useRef(null);

  useEffect(() => {
    if (!contentRef.current) return undefined;
    const els = Array.from(contentRef.current.querySelectorAll('h2, h3'));
    const observer = new IntersectionObserver((entries) => {
      const hit = entries.find((e) => e.isIntersecting);
      if (hit) setActive(hit.target.id);
    }, { rootMargin: '0px 0px -70% 0px' });
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [slug]);

  if (!post) {
    return (
      <>
        <Header />
        <main className="container article-wrap">
          <article className="article">
            <h1 className="post-title">Post not found</h1>
            <p><Link to="/blog">← Back to Blog</Link></p>
          </article>
        </main>
      </>
    );
  }

  const idx = posts.findIndex((p) => p.slug === slug);
  const newer = posts[idx - 1];
  const older = posts[idx + 1];
  const toc = post.headings.filter((h) => h.depth >= 2 && h.depth <= 3);
  const giscusOn = import.meta.env.VITE_GISCUS_REPO_ID && import.meta.env.VITE_GISCUS_REPO_ID !== 'REPLACE_WITH_REPO_ID';

  return (
    <>
      <Header />
      <main className="container article-wrap">
        <article className="article">
          <Link to="/blog" className="back">← Blog</Link>
          <h1 className="post-title">{post.title}</h1>
          <div className="post-meta">
            <span>{formatDate(post.date)}</span>
            <span className="topic c-blue">{post.category}</span>
            {post.readTime && <span>{post.readTime}</span>}
          </div>
          <div ref={contentRef} className="post-content" dangerouslySetInnerHTML={{ __html: post.html }} />

          <nav className="post-nav">
            {older ? <Link to={`/blog/${older.slug}`}><small>Older</small>{older.title}</Link> : <span />}
            {newer ? <Link to={`/blog/${newer.slug}`} className="right"><small>Newer</small>{newer.title}</Link> : <span />}
          </nav>

          {giscusOn && (
            <div className="comments">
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
          )}
        </article>

        {toc.length > 1 && (
          <aside className="post-toc">
            <div className="label">On this page</div>
            {toc.map((h) => (
              <a key={h.id} href={`#${h.id}`} className={`${h.depth === 3 ? 'toc-sub' : ''} ${active === h.id ? 'active' : ''}`}>{h.text}</a>
            ))}
          </aside>
        )}
      </main>
    </>
  );
}

/* ── Routing ────────────────────────────────────────────── */

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function LegacyPostRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/blog/${slug}`} replace />;
}

export default function AppClean() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<PostPage />} />
        {/* Old URLs */}
        <Route path="/blogs" element={<Navigate to="/blog" replace />} />
        <Route path="/blogs/:slug" element={<LegacyPostRedirect />} />
        <Route path="/about" element={<Navigate to="/" replace />} />
        <Route path="/publications" element={<Navigate to="/#publications" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </>
  );
}
