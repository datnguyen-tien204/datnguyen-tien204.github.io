// Displays NLP analysis result for the last answer

function StarBar({ has, label }) {
  return (
    <div style={s.starRow}>
      <span style={{ ...s.starDot, background: has ? 'var(--green)' : 'var(--bg-3)', border: has ? 'none' : '1px solid var(--border)' }} />
      <span style={{ ...s.starLabel, color: has ? 'var(--text-1)' : 'var(--text-3)' }}>{label}</span>
    </div>
  );
}

function ScoreCircle({ score, label }) {
  const pct   = Math.min((score / 10) * 100, 100);
  const color = pct > 70 ? 'var(--green)' : pct > 40 ? 'var(--amber)' : 'var(--red)';
  const r = 24, circ = 2 * Math.PI * r;
  const dash = circ - (pct / 100) * circ;

  return (
    <div style={s.circle}>
      <svg width={60} height={60} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={30} cy={30} r={r} fill="none" stroke="var(--bg-3)" strokeWidth={4} />
        <circle
          cx={30} cy={30} r={r} fill="none"
          stroke={color} strokeWidth={4}
          strokeDasharray={circ}
          strokeDashoffset={dash}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <div style={s.circleInner}>
        <span style={{ ...s.circleNum, color }}>{score.toFixed(1)}</span>
      </div>
      <span style={s.circleLabel}>{label}</span>
    </div>
  );
}

export default function NLPFeedback({ result }) {
  if (!result) return (
    <div style={s.empty}>
      <span style={{ fontSize: 24 }}>💬</span>
      <p style={s.emptyText}>Câu trả lời của bạn sẽ được phân tích tại đây</p>
    </div>
  );

  const { star, filler, speed, overall_nlp_score } = result;

  return (
    <div style={s.wrap}>
      {/* Scores row */}
      <div style={s.circleRow}>
        <ScoreCircle score={overall_nlp_score ?? 0}    label="Tổng" />
        <ScoreCircle score={star?.star_score   ?? 0}   label="STAR" />
        <ScoreCircle score={10 - Math.min(filler?.per_minute ?? 0, 10)} label="Fluency" />
      </div>

      {/* STAR breakdown */}
      {star && (
        <div style={s.section}>
          <div style={s.sectionTitle}>STAR Framework</div>
          <div style={s.starGrid}>
            <StarBar has={star.has_situation} label="Situation" />
            <StarBar has={star.has_task}      label="Task" />
            <StarBar has={star.has_action}    label="Action" />
            <StarBar has={star.has_result}    label="Result" />
          </div>
          {star.feedback && (
            <div style={s.feedback}>{star.feedback}</div>
          )}
        </div>
      )}

      {/* Speed & Filler */}
      <div style={s.metaRow}>
        {speed && (
          <div style={s.metaCard}>
            <div style={s.metaVal}>{speed.words_per_minute}</div>
            <div style={s.metaLabel}>wpm</div>
            <div className={`badge badge-${speed.rating === 'normal' ? 'green' : 'amber'}`} style={{ marginTop: 4 }}>
              {speed.rating}
            </div>
          </div>
        )}
        {filler && (
          <div style={s.metaCard}>
            <div style={s.metaVal}>{filler.total_count}</div>
            <div style={s.metaLabel}>từ đệm</div>
            <div style={s.fillerList}>
              {(filler.detected_words || []).slice(0, 4).map((w, i) => (
                <span key={i} style={s.fillerWord}>{w}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '30px 0', color: 'var(--text-3)' },
  emptyText: { fontSize: 13, textAlign: 'center', maxWidth: 200, lineHeight: 1.5 },
  wrap: { display: 'flex', flexDirection: 'column', gap: 16 },
  circleRow: { display: 'flex', justifyContent: 'space-around' },
  circle: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, position: 'relative' },
  circleInner: { position: 'absolute', top: 0, left: 0, width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  circleNum: { fontSize: 15, fontWeight: 700, fontFamily: 'var(--font-mono)' },
  circleLabel: { fontSize: 10, color: 'var(--text-3)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.06em' },
  section: { background: 'var(--bg-2)', borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 },
  sectionTitle: { fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'var(--font-mono)' },
  starGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 16px' },
  starRow: { display: 'flex', alignItems: 'center', gap: 8 },
  starDot: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
  starLabel: { fontSize: 12, fontFamily: 'var(--font-mono)' },
  feedback: { fontSize: 12, color: 'var(--text-2)', lineHeight: 1.5, borderTop: '1px solid var(--border)', paddingTop: 8 },
  metaRow: { display: 'flex', gap: 10 },
  metaCard: { flex: 1, background: 'var(--bg-2)', borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 },
  metaVal: { fontSize: 22, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-1)' },
  metaLabel: { fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' },
  fillerList: { display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4, justifyContent: 'center' },
  fillerWord: { background: 'rgba(239,68,68,0.1)', color: 'var(--red)', fontSize: 10, padding: '1px 6px', borderRadius: 4, fontFamily: 'var(--font-mono)' },
};
