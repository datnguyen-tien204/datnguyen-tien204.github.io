import { useEffect, useMemo, useRef } from 'react';
import landingHtml from '../landing-templates/vela-v4.html?raw';

const STYLE_ID = 'vela-landing-v4-style';
const LINK_ATTR = 'data-vela-landing-link';
const FONT_LINK_ATTR = 'data-vela-font-link';
const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,300;14..32,400;14..32,500;14..32,600;14..32,700;14..32,800&display=swap';
const STYLE_OVERRIDES = `
/* Typography override to match the provided reference */
:root {
  --fh: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  --fd: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  --grad: linear-gradient(135deg, #0d9488 0%, #2563eb 100%);
  --grad-text: linear-gradient(135deg, #0f766e 0%, #2563eb 100%);
}
body { font-family: var(--fh); }

/* Dock tuning: less rounded, more rectangular, avoid over-collapsing on scroll */
.dock {
  border-radius: 16px;
  padding: 8px 10px 8px 18px;
  min-width: clamp(220px, 34vw, 360px);
  max-width: calc(100vw - 24px);
  transform: translateX(-50%) scale(1);
  transform-origin: 50% 50%;
  will-change: padding, border-radius, box-shadow;
  transition:
    transform .48s cubic-bezier(.4,0,.2,1),
    padding .48s cubic-bezier(.4,0,.2,1),
    box-shadow .3s ease,
    background .3s ease,
    border-radius .42s cubic-bezier(.4,0,.2,1);
}
.dock.collapsed {
  transform: translateX(-50%) scale(.94);
  border-radius: 14px;
  padding: 8px 10px 8px 16px;
  justify-content: space-between;
}
.dock-logo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 17px;
  margin-right: 8px;
}
.dock-logo img {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  object-fit: contain;
}
.dock.collapsed .dock-logo {
  font-size: 16px;
}
.dock-links a {
  border-radius: 10px;
}
.dock-links-wrap {
  transform-origin: 50% 50%;
  transition: max-width .52s cubic-bezier(.4,0,.2,1), opacity .42s cubic-bezier(.4,0,.2,1), transform .52s cubic-bezier(.4,0,.2,1);
}
.dock-sep {
  transition: opacity .32s cubic-bezier(.4,0,.2,1), max-width .46s cubic-bezier(.4,0,.2,1), margin .46s cubic-bezier(.4,0,.2,1);
}
.dock.collapsed .dock-links-wrap {
  transform: scaleX(.8);
}
.dock-cta {
  border-radius: 12px;
  margin-left: 10px;
  will-change: padding, min-width;
}
.dock.collapsed .dock-cta {
  border-radius: 11px;
  margin-left: auto;
  padding: 10px 18px;
  min-width: 128px;
  text-align: center;
  transition:
    opacity .15s,
    transform .15s,
    padding .4s cubic-bezier(.4,0,.2,1),
    background .3s,
    min-width .4s cubic-bezier(.4,0,.2,1);
}

/* Demo card: tilt -> flatten while scrolling */
#expand-demo {
  perspective: 1400px;
  max-width: 1160px;
  margin-left: auto;
  margin-right: auto;
}
#expand-demo .expand-inner {
  transform-origin: 50% 0%;
  will-change: transform, border-radius, box-shadow;
  backface-visibility: hidden;
  transform-style: preserve-3d;
}
#expand-demo .pui-practice-stage,
#expand-demo .pui-panel,
#expand-demo .pui-bar {
  will-change: transform, opacity, filter;
}

/* Human-centered feature cards */
#feat-grid .fg-card {
  border-top: 1px solid rgba(0, 0, 0, 0.02);
}
#feat-grid .fg-human {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}
#feat-grid .fg-human-av {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.08);
}
#feat-grid .fg-human-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}
#feat-grid .fg-human-name {
  font-size: 12px;
  font-weight: 700;
  color: rgba(10, 10, 10, 0.88);
}
#feat-grid .fg-human-note {
  font-size: 11px;
  font-weight: 500;
  color: rgba(10, 10, 10, 0.52);
  margin-top: 2px;
}
#feat-grid .fg-t {
  letter-spacing: -0.02em;
  margin-bottom: 10px;
}
#feat-grid .fg-d {
  margin-bottom: 14px;
}
#feat-grid .fg-role {
  font-size: 12px;
  font-weight: 600;
  color: rgba(10, 10, 10, 0.62);
  margin-bottom: 10px;
}
#feat-grid .fg-kpi {
  display: inline-flex;
  align-items: center;
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.01em;
  background: rgba(13, 148, 136, 0.1);
  border: 1px solid rgba(13, 148, 136, 0.24);
  color: #0f766e;
}

#test-track {
  scroll-behavior: smooth;
}
`;

function parseLandingHtml(htmlText) {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(htmlText, 'text/html');

  const serializeAttrs = (el) => {
    const attrs = {};
    Array.from(el.attributes).forEach((attr) => {
      attrs[attr.name] = attr.value;
    });
    return attrs;
  };

  const links = Array.from(parsed.head.querySelectorAll('link')).map(serializeAttrs);

  const styles = Array.from(parsed.head.querySelectorAll('style'))
    .map((style) => style.textContent ?? '')
    .join('\n');

  parsed.body.querySelectorAll('script').forEach((script) => script.remove());

  return {
    bodyMarkup: parsed.body.innerHTML,
    links,
    styles,
  };
}

export default function HomePageEditorial() {
  const containerRef = useRef(null);
  const parsedLanding = useMemo(() => parseLandingHtml(landingHtml), []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    container.innerHTML = parsedLanding.bodyMarkup;

    const dockLogo = container.querySelector('.dock-logo');
    if (dockLogo) {
      dockLogo.innerHTML = '<img src="/InterviewAI_Logo.png" alt="" /><span>InterviewAI</span>';
    }

    const mountedLinks = parsedLanding.links.map((attrs) => {
      const link = document.createElement('link');
      Object.entries(attrs).forEach(([name, value]) => {
        link.setAttribute(name, value);
      });
      link.setAttribute(LINK_ATTR, 'true');
      document.head.appendChild(link);
      return link;
    });

    const styleTag = document.createElement('style');
    styleTag.id = STYLE_ID;
    styleTag.textContent = `${parsedLanding.styles}\n${STYLE_OVERRIDES}`;
    document.head.appendChild(styleTag);

    const fontLink = document.createElement('link');
    fontLink.rel = 'stylesheet';
    fontLink.href = FONT_HREF;
    fontLink.setAttribute(FONT_LINK_ATTR, 'true');
    document.head.appendChild(fontLink);

    const dock = container.querySelector('#dock');
    let dockLastY = window.scrollY;
    let dockCollapsed = false;
    let dockTicking = false;
    const COLLAPSE_Y = 92;
    const EXPAND_Y = 68;
    const DELTA_EPSILON = 1.2;
    const TRAVEL_TRIGGER = 16;
    let downTravel = 0;
    let upTravel = 0;

    const updateDock = (y) => {
      if (!dock) return;
      const delta = y - dockLastY;
      if (Math.abs(delta) < DELTA_EPSILON) return;

      const goingDown = delta > 0;
      if (goingDown) {
        downTravel += delta;
        upTravel = 0;
      } else {
        upTravel += Math.abs(delta);
        downTravel = 0;
      }

      const shouldCollapse = !dockCollapsed && y > COLLAPSE_Y && downTravel > TRAVEL_TRIGGER;
      const shouldExpand = dockCollapsed && (y <= EXPAND_Y || upTravel > TRAVEL_TRIGGER);

      if (shouldCollapse) {
        dock.classList.add('collapsed');
        dockCollapsed = true;
        downTravel = 0;
        upTravel = 0;
      } else if (shouldExpand) {
        dock.classList.remove('collapsed');
        dockCollapsed = false;
        downTravel = 0;
        upTravel = 0;
      }
      dockLastY = y;
    };

    const onDockScroll = () => {
      if (dockTicking) return;
      requestAnimationFrame(() => {
        updateDock(window.scrollY);
        dockTicking = false;
      });
      dockTicking = true;
    };
    window.addEventListener('scroll', onDockScroll, { passive: true });
    updateDock(window.scrollY);

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('visible');
        });
      },
      { threshold: 0.07, rootMargin: '0px 0px -40px 0px' }
    );
    const revealElements = Array.from(container.querySelectorAll('.reveal'));
    revealElements.forEach((el) => revealObserver.observe(el));

    const expandShell = container.querySelector('#expand-demo');
    const expandInner = expandShell?.querySelector('.expand-inner');
    const expandPracticeStage = expandShell?.querySelector('.pui-practice-stage');
    const expandPanel = expandShell?.querySelector('.pui-panel');
    const expandBar = expandShell?.querySelector('.pui-bar');
    const updateExpandDemo = () => {
      if (!expandShell || !expandInner) return;
      const rect = expandShell.getBoundingClientRect();
      const rawProgress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / (window.innerHeight * 0.65)));
      const progress = 1 - Math.pow(1 - rawProgress, 3);
      const minPad = window.innerWidth < 900 ? 10 : Math.min(24, window.innerWidth * 0.018);
      const maxPad = window.innerWidth < 900 ? 44 : Math.min(150, window.innerWidth * 0.11);
      const pad = minPad + (maxPad - minPad) * (1 - progress);
      const maxTilt = window.innerWidth < 900 ? 11 : 16;
      const tiltDeg = (1 - progress) * maxTilt;
      const translateY = (1 - progress) * 58;
      const scale = 0.74 + progress * 0.26;
      const shadowY = 54 - progress * 28;
      const shadowBlur = 92 - progress * 36;
      const minRadius = 10;
      const maxRadius = 30;
      const panelX = (1 - progress) * 24;
      const panelOpacity = 0.84 + progress * 0.16;
      const barY = (1 - progress) * -10;
      const imageScale = 1.08 - progress * 0.08;
      const imageY = (1 - progress) * 14;
      const imageSaturation = 0.88 + progress * 0.18;
      expandShell.style.paddingLeft = `${pad}px`;
      expandShell.style.paddingRight = `${pad}px`;
      expandInner.style.borderRadius = `${minRadius + (maxRadius - minRadius) * (1 - progress)}px`;
      expandInner.style.transform = `perspective(1400px) rotateX(${tiltDeg}deg) translateY(${translateY}px) scale(${scale})`;
      expandInner.style.boxShadow = `0 ${shadowY}px ${shadowBlur}px rgba(0,0,0,0.30)`;
      if (expandPracticeStage) {
        expandPracticeStage.style.transform = `translateY(${imageY}px) scale(${imageScale})`;
        expandPracticeStage.style.filter = `saturate(${imageSaturation})`;
      }
      if (expandPanel) {
        expandPanel.style.transform = `translateX(${panelX}px)`;
        expandPanel.style.opacity = `${panelOpacity}`;
      }
      if (expandBar) {
        expandBar.style.transform = `translateY(${barY}px)`;
      }
    };
    window.addEventListener('scroll', updateExpandDemo, { passive: true });
    window.addEventListener('resize', updateExpandDemo, { passive: true });
    updateExpandDemo();

    const testTrack = container.querySelector('#test-track');
    let dragging = false;
    let startX = 0;
    let startLeft = 0;
    let autoRotateTimer = null;
    let autoResumeTimer = null;
    let autoDirection = 1;
    let activeCardIndex = 0;
    let cardStops = [];

    const onMouseDown = (event) => {
      if (!testTrack) return;
      dragging = true;
      testTrack.style.cursor = 'grabbing';
      startX = event.pageX - testTrack.offsetLeft;
      startLeft = testTrack.scrollLeft;
      stopAutoRotate();
    };
    const stopDragging = () => {
      if (!testTrack) return;
      dragging = false;
      testTrack.style.cursor = 'grab';
      scheduleAutoResume();
    };
    const onMouseMove = (event) => {
      if (!testTrack || !dragging) return;
      event.preventDefault();
      testTrack.scrollLeft = startLeft - (event.pageX - testTrack.offsetLeft - startX) * 1.5;
    };

    const recalcCardStops = () => {
      if (!testTrack) return;
      const cards = Array.from(testTrack.children);
      cardStops = cards.map((card) => card.offsetLeft);
      if (!cardStops.length) return;

      const current = testTrack.scrollLeft;
      let nearest = 0;
      let nearestDelta = Infinity;
      cardStops.forEach((stop, index) => {
        const delta = Math.abs(stop - current);
        if (delta < nearestDelta) {
          nearest = index;
          nearestDelta = delta;
        }
      });
      activeCardIndex = nearest;
    };

    const stepAutoRotate = () => {
      if (!testTrack || !cardStops.length || dragging) return;
      if (cardStops.length < 2) return;

      let nextIndex = activeCardIndex + autoDirection;
      if (nextIndex >= cardStops.length) {
        autoDirection = -1;
        nextIndex = activeCardIndex - 1;
      } else if (nextIndex < 0) {
        autoDirection = 1;
        nextIndex = activeCardIndex + 1;
      }
      nextIndex = Math.max(0, Math.min(cardStops.length - 1, nextIndex));
      activeCardIndex = nextIndex;
      testTrack.scrollTo({ left: cardStops[nextIndex], behavior: 'smooth' });
    };

    const stopAutoRotate = () => {
      if (autoRotateTimer) {
        window.clearInterval(autoRotateTimer);
        autoRotateTimer = null;
      }
      if (autoResumeTimer) {
        window.clearTimeout(autoResumeTimer);
        autoResumeTimer = null;
      }
    };

    const startAutoRotate = () => {
      if (!testTrack || cardStops.length < 2) return;
      stopAutoRotate();
      autoRotateTimer = window.setInterval(stepAutoRotate, 3200);
    };

    const scheduleAutoResume = () => {
      if (!testTrack || cardStops.length < 2) return;
      if (autoResumeTimer) window.clearTimeout(autoResumeTimer);
      autoResumeTimer = window.setTimeout(() => {
        startAutoRotate();
      }, 1200);
    };

    const onTrackEnter = () => stopAutoRotate();
    const onTrackLeave = () => scheduleAutoResume();
    const onTrackScroll = () => recalcCardStops();

    recalcCardStops();
    startAutoRotate();

    testTrack?.addEventListener('mousedown', onMouseDown);
    testTrack?.addEventListener('mouseleave', stopDragging);
    testTrack?.addEventListener('mouseup', stopDragging);
    testTrack?.addEventListener('mousemove', onMouseMove);
    testTrack?.addEventListener('mouseenter', onTrackEnter);
    testTrack?.addEventListener('mouseleave', onTrackLeave);
    testTrack?.addEventListener('scroll', onTrackScroll, { passive: true });
    window.addEventListener('resize', recalcCardStops, { passive: true });

    return () => {
      window.removeEventListener('scroll', onDockScroll);
      revealObserver.disconnect();
      window.removeEventListener('scroll', updateExpandDemo);
      window.removeEventListener('resize', updateExpandDemo);
      window.removeEventListener('resize', recalcCardStops);
      stopAutoRotate();
      testTrack?.removeEventListener('mousedown', onMouseDown);
      testTrack?.removeEventListener('mouseleave', stopDragging);
      testTrack?.removeEventListener('mouseup', stopDragging);
      testTrack?.removeEventListener('mousemove', onMouseMove);
      testTrack?.removeEventListener('mouseenter', onTrackEnter);
      testTrack?.removeEventListener('mouseleave', onTrackLeave);
      testTrack?.removeEventListener('scroll', onTrackScroll);
      mountedLinks.forEach((link) => link.remove());
      fontLink.remove();
      styleTag.remove();
      container.innerHTML = '';
    };
  }, [parsedLanding]);

  return <div ref={containerRef} />;
}
