import { useEffect, useRef, useState } from 'react';

/**
 * InterviewerAvatar — Animated SVG face
 * states: 'idle' | 'speaking' | 'listening' | 'thinking'
 */
export default function InterviewerAvatar({ state = 'idle', name = 'AI Interviewer', size = 200 }) {
  const [mouthOpen, setMouthOpen] = useState(false);
  const [blink, setBlink] = useState(false);
  const mouthRef  = useRef(null);
  const blinkTimer = useRef(null);
  const talkTimer  = useRef(null);

  // Mouth animation when speaking
  useEffect(() => {
    if (state === 'speaking') {
      talkTimer.current = setInterval(() => {
        setMouthOpen(prev => !prev);
      }, 180);
    }
    return () => clearInterval(talkTimer.current);
  }, [state]);

  // Random blink
  useEffect(() => {
    const doBlink = () => {
      setBlink(true);
      setTimeout(() => setBlink(false), 120);
      blinkTimer.current = setTimeout(doBlink, 2500 + Math.random() * 3000);
    };
    blinkTimer.current = setTimeout(doBlink, 1500);
    return () => clearTimeout(blinkTimer.current);
  }, []);

  const eyeH = blink ? 1 : 8;
  const speakingMouthOpen = state === 'speaking' && mouthOpen;
  const mouthPath = speakingMouthOpen
    ? `M ${size*0.33} ${size*0.62} Q ${size*0.5} ${size*0.72} ${size*0.67} ${size*0.62}`
    : `M ${size*0.35} ${size*0.63} Q ${size*0.5} ${size*0.67} ${size*0.65} ${size*0.63}`;

  const glowColor = {
    idle:      'rgba(56,139,253,0.3)',
    speaking:  'rgba(57,208,216,0.4)',
    listening: 'rgba(63,185,80,0.3)',
    thinking:  'rgba(188,140,255,0.3)',
  }[state];

  const ringColor = {
    idle:      '#388bfd',
    speaking:  '#39d0d8',
    listening: '#3fb950',
    thinking:  '#bc8cff',
  }[state];

  const stateLabel = {
    idle:      'Sẵn sàng',
    speaking:  'Đang hỏi...',
    listening: 'Đang lắng nghe...',
    thinking:  'Đang phân tích...',
  }[state];

  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:12 }}>
      {/* Outer glow ring */}
      <div style={{
        position:'relative',
        width: size + 20,
        height: size + 20,
        borderRadius: '50%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        animation: state === 'speaking' ? 'glow-pulse 1s ease-in-out infinite' : 'breathe 4s ease-in-out infinite',
        boxShadow: `0 0 40px ${glowColor}`,
        transition: 'box-shadow 0.5s ease',
      }}>
        {/* Rotating ring (speaking only) */}
        {state === 'speaking' && (
          <svg style={{ position:'absolute', inset:0, animation:'spin 3s linear infinite' }}
               width={size+20} height={size+20} viewBox={`0 0 ${size+20} ${size+20}`}>
            <circle cx={(size+20)/2} cy={(size+20)/2} r={(size+20)/2 - 2}
              fill="none" stroke={ringColor} strokeWidth={2}
              strokeDasharray="20 8" strokeLinecap="round" opacity={0.6}
            />
          </svg>
        )}

        {/* Face SVG */}
        <svg
          width={size} height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{ borderRadius:'50%', overflow:'visible' }}
        >
          {/* Background gradient */}
          <defs>
            <radialGradient id="faceGrad" cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#1a2d4a" />
              <stop offset="100%" stopColor="#0a1628" />
            </radialGradient>
            <radialGradient id="skinGrad" cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#f5d5b0" />
              <stop offset="100%" stopColor="#d4956a" />
            </radialGradient>
            <filter id="soft">
              <feGaussianBlur stdDeviation="1" />
            </filter>
          </defs>

          {/* Background circle */}
          <circle cx={size/2} cy={size/2} r={size/2} fill="url(#faceGrad)" />

          {/* Subtle highlight */}
          <ellipse cx={size*0.42} cy={size*0.3} rx={size*0.18} ry={size*0.12}
            fill="rgba(255,255,255,0.04)" />

          {/* Collar / shirt */}
          <ellipse cx={size/2} cy={size*1.02} rx={size*0.42} ry={size*0.22}
            fill="#1e3a5f" />
          {/* Tie */}
          <polygon
            points={`${size*0.47},${size*0.84} ${size*0.53},${size*0.84} ${size*0.51},${size*0.98} ${size*0.50},${size*0.99} ${size*0.49},${size*0.98}`}
            fill="#c0392b" />

          {/* Neck */}
          <rect x={size*0.44} y={size*0.76} width={size*0.12} height={size*0.1}
            fill="#d4956a" rx={4} />

          {/* Head shape */}
          <ellipse cx={size/2} cy={size*0.44} rx={size*0.3} ry={size*0.35}
            fill="url(#skinGrad)" />

          {/* Hair */}
          <ellipse cx={size/2} cy={size*0.16} rx={size*0.3} ry={size*0.13}
            fill="#1a1a2e" />
          <ellipse cx={size*0.22} cy={size*0.3} rx={size*0.07} ry={size*0.14}
            fill="#1a1a2e" />
          <ellipse cx={size*0.78} cy={size*0.3} rx={size*0.07} ry={size*0.14}
            fill="#1a1a2e" />

          {/* Eyebrows */}
          <path d={`M ${size*0.32} ${size*0.37} Q ${size*0.39} ${size*0.34} ${size*0.44} ${size*0.37}`}
            stroke="#3d2b1f" strokeWidth={size*0.018} fill="none" strokeLinecap="round" />
          <path d={`M ${size*0.56} ${size*0.37} Q ${size*0.61} ${size*0.34} ${size*0.68} ${size*0.37}`}
            stroke="#3d2b1f" strokeWidth={size*0.018} fill="none" strokeLinecap="round"
            style={{ transform: state === 'thinking' ? 'translateY(-2px)' : 'none', transition:'transform 0.3s' }}
          />

          {/* Eyes */}
          {/* Left eye white */}
          <ellipse cx={size*0.38} cy={size*0.45} rx={size*0.07} ry={size*0.055} fill="#fff" />
          {/* Left iris */}
          <ellipse cx={size*0.385} cy={size*0.452} rx={size*0.042} ry={eyeH/size*size*0.04 + 0.02}
            fill="#2980b9" style={{ transition: 'ry 0.1s' }} />
          <ellipse cx={size*0.387} cy={size*0.452} rx={size*0.025} ry={eyeH/size*size*0.025 + 0.01}
            fill="#0a0a0a" />
          <ellipse cx={size*0.375} cy={size*0.44} rx={size*0.01} ry={size*0.008} fill="rgba(255,255,255,0.7)" />

          {/* Right eye white */}
          <ellipse cx={size*0.62} cy={size*0.45} rx={size*0.07} ry={size*0.055} fill="#fff" />
          {/* Right iris */}
          <ellipse cx={size*0.615} cy={size*0.452} rx={size*0.042} ry={eyeH/size*size*0.04 + 0.02}
            fill="#2980b9" style={{ transition: 'ry 0.1s' }} />
          <ellipse cx={size*0.613} cy={size*0.452} rx={size*0.025} ry={eyeH/size*size*0.025 + 0.01}
            fill="#0a0a0a" />
          <ellipse cx={size*0.602} cy={size*0.44} rx={size*0.01} ry={size*0.008} fill="rgba(255,255,255,0.7)" />

          {/* Nose */}
          <path d={`M ${size*0.5} ${size*0.49} L ${size*0.47} ${size*0.57} Q ${size*0.5} ${size*0.585} ${size*0.53} ${size*0.57}`}
            stroke="#c0825a" strokeWidth={size*0.012} fill="none" strokeLinecap="round" />

          {/* Mouth */}
          <path ref={mouthRef} d={mouthPath}
            stroke="#8b4513" strokeWidth={size*0.022} fill={speakingMouthOpen ? 'rgba(80,20,0,0.8)' : 'none'}
            strokeLinecap="round"
            style={{ transition: 'all 0.15s ease' }}
          />

          {/* Thinking dots */}
          {state === 'thinking' && [0,1,2].map(i => (
            <circle key={i}
              cx={size*0.38 + i * size*0.12} cy={size*0.8}
              r={size*0.025}
              fill={ringColor}
              style={{ animation: `pulse 1.2s ease-in-out ${i*0.2}s infinite` }}
            />
          ))}

          {/* Ring glow */}
          <circle cx={size/2} cy={size/2} r={size/2 - 1}
            fill="none" stroke={ringColor} strokeWidth={2} opacity={0.35}
          />
        </svg>
      </div>

      {/* Name + state */}
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:14, fontWeight:700, color:'var(--t1)', marginBottom:3 }}>{name}</div>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
          <span style={{
            width:6, height:6, borderRadius:'50%', background: ringColor,
            display:'inline-block',
            animation: state !== 'idle' ? 'pulse 1.5s ease-in-out infinite' : 'none',
          }} />
          <span style={{ fontSize:11, color:'var(--t3)', fontFamily:'var(--font-mono)' }}>{stateLabel}</span>
        </div>
      </div>
    </div>
  );
}
