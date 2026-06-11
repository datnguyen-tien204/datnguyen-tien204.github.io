import { PHASES } from './phaseData';

export default function PhaseIndicator({ current = 'warmup', questionsAsked = 0, maxQuestions = 8 }) {
  const phaseList = ['warmup', 'behavioral', 'deep'];
  const currentOrder = PHASES[current]?.order || 1;
  const progress = maxQuestions > 0 ? (questionsAsked / maxQuestions) * 100 : 0;

  return (
    <div style={s.wrap}>
      {/* Phase steps */}
      <div style={s.steps}>
        {phaseList.map((ph, i) => {
          const info  = PHASES[ph];
          const done  = info.order < currentOrder;
          const active = ph === current;
          return (
            <div key={ph} style={s.stepWrap}>
              {i > 0 && <div style={{ ...s.line, background: done ? 'var(--primary)' : 'var(--bg-3)' }} />}
              <div style={{ ...s.dot, background: active ? info.color : done ? 'var(--primary)' : 'var(--bg-3)' }}>
                {done ? '✓' : info.order}
              </div>
              <span style={{ ...s.stepLabel, color: active ? info.color : done ? 'var(--text-2)' : 'var(--text-3)' }}>
                {info.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Progress bar */}
      <div style={s.progressRow}>
        <span style={s.progLabel} className="mono">Câu {questionsAsked}/{maxQuestions}</span>
        <div className="progress-track" style={{ flex: 1 }}>
          <div className="progress-fill" style={{ width: `${Math.min(progress, 100)}%` }} />
        </div>
        <span style={s.progLabel} className="mono">{Math.round(progress)}%</span>
      </div>

      {/* Current phase label */}
      {PHASES[current] && (
        <div style={{ ...s.badge, background: PHASES[current].bg, color: PHASES[current].color }}>
          {PHASES[current].desc}
        </div>
      )}
    </div>
  );
}

const s = {
  wrap: { display: 'flex', flexDirection: 'column', gap: 12 },
  steps: { display: 'flex', alignItems: 'center', gap: 0 },
  stepWrap: { display: 'flex', alignItems: 'center', gap: 6, flex: 1 },
  line: { flex: 1, height: 1, minWidth: 20 },
  dot: {
    width: 22, height: 22, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0,
    fontFamily: 'var(--font-mono)',
  },
  stepLabel: { fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)' },
  progressRow: { display: 'flex', alignItems: 'center', gap: 10 },
  progLabel: { fontSize: 11, color: 'var(--text-3)', minWidth: 60 },
  badge: {
    display: 'inline-block', padding: '3px 10px',
    borderRadius: 6, fontSize: 11, fontWeight: 500,
    fontFamily: 'var(--font-mono)',
  },
};
