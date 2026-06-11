// Shows live CV analysis scores overlaid on webcam feed

function ScorePill({ label, score, max = 10 }) {
  const pct   = Math.min((score / max) * 100, 100);
  const color = pct > 70 ? 'var(--green)' : pct > 40 ? 'var(--amber)' : 'var(--red)';
  return (
    <div style={s.pill}>
      <span style={s.pillLabel}>{label}</span>
      <div style={s.pillBar}>
        <div style={{ ...s.pillFill, width: `${pct}%`, background: color }} />
      </div>
      <span style={{ ...s.pillVal, color }}>{score.toFixed(1)}</span>
    </div>
  );
}

export default function CVOverlay({ videoRef, canvasRef, cvResult, active }) {
  const emotion = cvResult?.dominant_emotion || '—';
  const gaze    = cvResult?.gaze_score    ?? 0;
  const posture = cvResult?.posture_score ?? 0;
  const eyeCtct = cvResult?.eye_contact   ? 'Yes' : 'No';

  return (
    <div style={s.wrap}>
      {/* Video */}
      <div style={s.videoWrap}>
        <video
          ref={videoRef}
          style={{ ...s.video, opacity: active ? 1 : 0.3 }}
          muted
          playsInline
        />
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {!active && (
          <div style={s.camOff}>
            <span style={{ fontSize: 28 }}>📷</span>
            <span style={s.camOffText}>Camera chưa bật</span>
          </div>
        )}

        {/* Live badge */}
        {active && (
          <div style={s.liveBadge}>
            <span style={s.liveDot} />
            LIVE
          </div>
        )}

        {/* Emotion chip */}
        {active && cvResult && (
          <div style={s.emotionChip}>
            {emotion}
          </div>
        )}
      </div>

      {/* Scores */}
      {active && cvResult && (
        <div style={s.scores}>
          <ScorePill label="Gaze"    score={gaze} />
          <ScorePill label="Posture" score={posture} />
          <div style={s.pill}>
            <span style={s.pillLabel}>Eye contact</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: eyeCtct === 'Yes' ? 'var(--green)' : 'var(--amber)' }}>
              {eyeCtct}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  wrap: { display: 'flex', flexDirection: 'column', gap: 10 },
  videoWrap: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
    background: 'var(--bg-3)',
    aspectRatio: '4/3',
  },
  video: {
    width: '100%', height: '100%',
    objectFit: 'cover',
    transform: 'scaleX(-1)', // mirror
    display: 'block',
  },
  camOff: {
    position: 'absolute', inset: 0,
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  camOffText: { color: 'var(--text-3)', fontSize: 12 },
  liveBadge: {
    position: 'absolute', top: 8, left: 8,
    display: 'flex', alignItems: 'center', gap: 5,
    background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)',
    padding: '3px 8px', borderRadius: 6,
    fontSize: 10, fontWeight: 700,
    color: 'var(--red)', fontFamily: 'var(--font-mono)',
    border: '1px solid rgba(239,68,68,0.3)',
    letterSpacing: '0.08em',
  },
  liveDot: {
    width: 6, height: 6, borderRadius: '50%',
    background: 'var(--red)',
    animation: 'pulse-ring 1.5s infinite',
    display: 'inline-block',
  },
  emotionChip: {
    position: 'absolute', bottom: 8, right: 8,
    background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)',
    border: '1px solid var(--border)',
    padding: '3px 10px', borderRadius: 6,
    fontSize: 11, fontFamily: 'var(--font-mono)',
    color: 'var(--cyan)', textTransform: 'capitalize',
  },
  scores: { display: 'flex', flexDirection: 'column', gap: 6 },
  pill: { display: 'flex', alignItems: 'center', gap: 8 },
  pillLabel: { fontSize: 11, color: 'var(--text-3)', width: 68, fontFamily: 'var(--font-mono)', flexShrink: 0 },
  pillBar: { flex: 1, height: 4, background: 'var(--bg-3)', borderRadius: 99, overflow: 'hidden' },
  pillFill: { height: '100%', borderRadius: 99, transition: 'width 0.5s ease' },
  pillVal: { fontSize: 11, fontWeight: 700, width: 26, textAlign: 'right', fontFamily: 'var(--font-mono)' },
};
