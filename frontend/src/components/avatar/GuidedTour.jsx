import { useEffect, useLayoutEffect, useState } from 'react';

const TOOLTIP_W = 300;
const TOOLTIP_H_EST = 150;
const GAP = 14;
const PAD = 8;

function getRect(el) {
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

function calcTooltipPos(rect, placement) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let top, left;

  if (placement === 'right') {
    left = rect.left + rect.width + GAP;
    top = rect.top + rect.height / 2 - TOOLTIP_H_EST / 2;
    if (left + TOOLTIP_W > vw - 16) left = rect.left - TOOLTIP_W - GAP;
  } else if (placement === 'left') {
    left = rect.left - TOOLTIP_W - GAP;
    top = rect.top + rect.height / 2 - TOOLTIP_H_EST / 2;
    if (left < 16) left = rect.left + rect.width + GAP;
  } else if (placement === 'top') {
    left = rect.left + rect.width / 2 - TOOLTIP_W / 2;
    top = rect.top - TOOLTIP_H_EST - GAP;
    if (top < 16) top = rect.top + rect.height + GAP;
  } else {
    // bottom (default)
    left = rect.left + rect.width / 2 - TOOLTIP_W / 2;
    top = rect.top + rect.height + GAP;
    if (top + TOOLTIP_H_EST > vh - 16) top = rect.top - TOOLTIP_H_EST - GAP;
  }

  left = Math.max(12, Math.min(left, vw - TOOLTIP_W - 12));
  top = Math.max(12, Math.min(top, vh - TOOLTIP_H_EST - 12));
  return { top, left };
}

/**
 * Pure tour component. Accepts steps from TourContext (via TourProvider).
 * Each step: { selector, title, description, placement }
 */
export default function GuidedTour({ steps, onClose }) {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });

  const current = steps[step];
  const isLast = step === steps.length - 1;

  const measure = () => {
    if (!current?.selector) { setRect(null); return; }
    const el = document.querySelector(current.selector);
    if (!el) { setRect(null); return; }
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const r = getRect(el);
    setRect(r);
    setTooltipPos(calcTooltipPos(r, current.placement ?? 'bottom'));
  };

  useLayoutEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [step]);

  // Re-measure after scroll settles
  useEffect(() => {
    const t = setTimeout(measure, 350);
    return () => clearTimeout(t);
  }, [step]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && !isLast) setStep((s) => s + 1);
      if (e.key === 'ArrowLeft' && step > 0) setStep((s) => s - 1);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [step, isLast, onClose]);

  const goNext = () => { if (isLast) { onClose(); return; } setStep((s) => s + 1); };
  const goPrev = () => setStep((s) => Math.max(0, s - 1));

  const sr = rect
    ? { top: rect.top - PAD, left: rect.left - PAD, w: rect.width + PAD * 2, h: rect.height + PAD * 2 }
    : null;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9900, fontFamily: "'Be Vietnam Pro', sans-serif" }}>
      {/* Dark overlay with transparent hole */}
      <svg
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
        preserveAspectRatio="none"
      >
        <defs>
          <mask id="tour-mask">
            <rect width="100%" height="100%" fill="white" />
            {sr && <rect x={sr.left} y={sr.top} width={sr.w} height={sr.h} rx={10} fill="black" />}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(10,20,40,0.62)" mask="url(#tour-mask)" />
      </svg>

      {/* Background click to close */}
      <div style={{ position: 'absolute', inset: 0 }} onClick={onClose} />

      {/* Spotlight glow ring */}
      {sr && (
        <div style={{
          position: 'absolute',
          top: sr.top, left: sr.left, width: sr.w, height: sr.h,
          borderRadius: 10,
          boxShadow: '0 0 0 3px rgba(45,138,158,0.85), 0 0 28px rgba(45,138,158,0.35)',
          pointerEvents: 'none',
          animation: 'tour-pulse 2s ease-in-out infinite',
        }} />
      )}

      {/* Tooltip card */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'absolute',
          top: tooltipPos.top, left: tooltipPos.left,
          width: TOOLTIP_W,
          background: 'white', borderRadius: 16,
          boxShadow: '0 20px 60px rgba(10,20,40,0.22)',
          padding: '20px 20px 16px',
          zIndex: 9901,
        }}
      >
        {/* Progress dots */}
        <div style={{ display: 'flex', gap: 5, marginBottom: 14, justifyContent: 'center' }}>
          {steps.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              style={{
                width: i === step ? 20 : 6, height: 6,
                borderRadius: 3, border: 'none', padding: 0,
                background: i === step ? '#1a4a6e' : '#e2e8f0',
                transition: 'all 0.25s', cursor: 'pointer',
              }}
            />
          ))}
        </div>

        {/* Step counter */}
        <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600, marginBottom: 6, letterSpacing: '0.4px', textTransform: 'uppercase' }}>
          Bước {step + 1} / {steps.length}
        </div>

        <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
          {current?.title}
        </div>
        <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.6, marginBottom: 18 }}>
          {current?.description}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            onClick={onClose}
            style={{
              fontSize: 12, color: '#94a3b8', background: 'none', border: 'none',
              cursor: 'pointer', fontFamily: "'Be Vietnam Pro', sans-serif",
            }}
          >
            Bỏ qua
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            {step > 0 && (
              <button
                onClick={goPrev}
                style={{
                  padding: '8px 14px', borderRadius: 10,
                  border: '1.5px solid #e2e8f0', background: 'white',
                  color: '#475569', fontSize: 13, fontWeight: 600,
                  cursor: 'pointer', fontFamily: "'Be Vietnam Pro', sans-serif",
                }}
              >
                ←
              </button>
            )}
            <button
              onClick={goNext}
              style={{
                padding: '8px 18px', borderRadius: 10, border: 'none',
                background: 'linear-gradient(135deg,#1a4a6e,#2d8a9e)',
                color: 'white', fontSize: 13, fontWeight: 700,
                cursor: 'pointer', fontFamily: "'Be Vietnam Pro', sans-serif",
              }}
            >
              {isLast ? 'Hoàn thành ✓' : 'Tiếp theo →'}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes tour-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.55; }
        }
      `}</style>
    </div>
  );
}
