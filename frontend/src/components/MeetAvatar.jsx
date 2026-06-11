import { useEffect, useRef, useState } from 'react';

/**
 * MeetAvatar — SVG avatar with mic/speaking indicator (Google Meet style).
 * Props:
 *   agent     : { id, name, role, color, avatarIndex }
 *   state     : 'idle' | 'speaking' | 'listening' | 'thinking'
 *   speaking  : boolean (true = mic ON, avatar actively talking)
 *   size      : number (default 160)
 */
const AVATAR_CONFIGS = [
  {
    bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    skin: '#f5d5b0',
    hair: '#2c1810',
    shirt: '#1e3a5f',
    tie: '#c0392b',
    eyeColor: '#2980b9',
  },
  {
    bg: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    skin: '#e8c4a0',
    hair: '#1a1a2e',
    shirt: '#2d4a3e',
    tie: '#f39c12',
    eyeColor: '#27ae60',
  },
  {
    bg: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    skin: '#d4a574',
    hair: '#0a0a0a',
    shirt: '#4a1a2e',
    tie: '#8e44ad',
    eyeColor: '#8e44ad',
  },
];

function buildSVG(c, size, state, speaking, blinking) {
  const { bg, skin, hair, shirt, tie, eyeColor } = c;
  const s = size;
  const isBlinking = blinking && state !== 'speaking';

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
      <defs>
        <radialGradient id="skinGrad${bg}" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stop-color="${skin}"/>
          <stop offset="100%" stop-color="${skin}"/>
        </radialGradient>
      </defs>
      <!-- Background -->
      <circle cx="${s/2}" cy="${s/2}" r="${s/2}" fill="${bg}"/>
      <!-- Shirt -->
      <ellipse cx="${s/2}" cy="${s*1.02}" rx="${s*0.42}" ry="${s*0.22}" fill="${shirt}"/>
      <!-- Tie -->
      <polygon points="${s*0.47},${s*0.84} ${s*0.53},${s*0.84} ${s*0.51},${s*0.98} ${s*0.50},${s*0.99} ${s*0.49},${s*0.98}" fill="${tie}"/>
      <!-- Neck -->
      <rect x="${s*0.44}" y="${s*0.76}" width="${s*0.12}" height="${s*0.1}" rx="4" fill="${skin}"/>
      <!-- Head -->
      <ellipse cx="${s/2}" cy="${s*0.44}" rx="${s*0.3}" ry="${s*0.35}" fill="${skin}"/>
      <!-- Hair -->
      <ellipse cx="${s/2}" cy="${s*0.16}" rx="${s*0.3}" ry="${s*0.13}" fill="${hair}"/>
      <ellipse cx="${s*0.22}" cy="${s*0.3}" rx="${s*0.07}" ry="${s*0.14}" fill="${hair}"/>
      <ellipse cx="${s*0.78}" cy="${s*0.3}" rx="${s*0.07}" ry="${s*0.14}" fill="${hair}"/>
      <!-- Eyebrows -->
      <path d="M ${s*0.32} ${s*0.37} Q ${s*0.39} ${s*0.34} ${s*0.44} ${s*0.37}" stroke="#3d2b1f" stroke-width="${s*0.018}" fill="none" stroke-linecap="round"/>
      <path d="M ${s*0.56} ${s*0.37} Q ${s*0.61} ${s*0.34} ${s*0.68} ${s*0.37}" stroke="#3d2b1f" stroke-width="${s*0.018}" fill="none" stroke-linecap="round"/>
      <!-- Eyes (blink when isBlinking) -->
      ${isBlinking
        ? `<path d="M ${s*0.28} ${s*0.45} Q ${s*0.38} ${s*0.42} ${s*0.48} ${s*0.45}" stroke="#3d2b1f" stroke-width="${s*0.02}" fill="none" stroke-linecap="round"/>
           <path d="M ${s*0.52} ${s*0.45} Q ${s*0.62} ${s*0.42} ${s*0.72} ${s*0.45}" stroke="#3d2b1f" stroke-width="${s*0.02}" fill="none" stroke-linecap="round"/>`
        : `<ellipse cx="${s*0.38}" cy="${s*0.45}" rx="${s*0.07}" ry="${s*0.055}" fill="#fff"/>
           <ellipse cx="${s*0.385}" cy="${s*0.452}" rx="${s*0.042}" ry="0.038" fill="${eyeColor}"/>
           <ellipse cx="${s*0.387}" cy="${s*0.452}" rx="${s*0.025}" ry="0.025" fill="#0a0a0a"/>
           <ellipse cx="${s*0.375}" cy="${s*0.44}" rx="${s*0.01}" ry="0.008" fill="rgba(255,255,255,0.7)"/>
           <ellipse cx="${s*0.62}" cy="${s*0.45}" rx="${s*0.07}" ry="${s*0.055}" fill="#fff"/>
           <ellipse cx="${s*0.615}" cy="${s*0.452}" rx="${s*0.042}" ry="0.038" fill="${eyeColor}"/>
           <ellipse cx="${s*0.613}" cy="${s*0.452}" rx="${s*0.025}" ry="0.025" fill="#0a0a0a"/>
           <ellipse cx="${s*0.602}" cy="${s*0.44}" rx="${s*0.01}" ry="0.008" fill="rgba(255,255,255,0.7)"/>`
      }
      <!-- Nose -->
      <path d="M ${s*0.5} ${s*0.49} L ${s*0.47} ${s*0.57} Q ${s*0.5} ${s*0.585} ${s*0.53} ${s*0.57}" stroke="#c0825a" stroke-width="${s*0.012}" fill="none" stroke-linecap="round"/>
      <!-- Mouth (animate when speaking) -->
      ${speaking
        ? `<path d="M ${s*0.35} ${s*0.63} Q ${s*0.5} ${s*0.72} ${s*0.65} ${s*0.63}" stroke="#8b4513" stroke-width="${s*0.022}" fill="rgba(80,20,0,0.6)" stroke-linecap="round"/>`
        : `<path d="M ${s*0.35} ${s*0.63} Q ${s*0.5} ${s*0.67} ${s*0.65} ${s*0.63}" stroke="#8b4513" stroke-width="${s*0.02}" fill="none" stroke-linecap="round"/>`
      }
      <!-- Ring glow -->
      <circle cx="${s/2}" cy="${s/2}" r="${s/2 - 1}" fill="none" stroke="${speaking ? '#ffffff' : '#ffffff44'}" stroke-width="${speaking ? 3 : 2}" opacity="${speaking ? 0.8 : 0.3}"/>
    </svg>
  `;
}

export default function MeetAvatar({ agent, state = 'idle', speaking = false, size = 160 }) {
  const svgRef = useRef(null);
  const [blink, setBlink] = useState(false);
  const blinkTimer = useRef(null);

  const config = AVATAR_CONFIGS[(agent?.avatarIndex ?? 0) % AVATAR_CONFIGS.length];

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

  const stateColor = {
    idle: '#ffffff44',
    speaking: '#00e676',
    listening: '#ffca28',
    thinking: '#29b6f6',
  }[state] ?? '#ffffff44';

  const stateLabel = {
    idle: 'Sẵn sàng',
    speaking: 'Đang hỏi...',
    listening: 'Đang lắng nghe...',
    thinking: 'Đang phân tích...',
  }[state] ?? state;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, flex: 1 }}>
      {/* Avatar container */}
      <div style={{
        position: 'relative',
        borderRadius: '50%',
        animation: speaking ? 'glow-pulse 1s ease-in-out infinite' : 'none',
      }}>
        {/* SVG Avatar */}
        <div
          ref={svgRef}
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            border: speaking ? `3px solid ${stateColor}` : '2px solid rgba(255,255,255,0.2)',
            boxShadow: speaking ? `0 0 30px ${stateColor}80, 0 0 60px ${stateColor}40` : 'none',
            transition: 'all 0.3s ease',
            overflow: 'hidden',
            background: config.bg,
          }}
          dangerouslySetInnerHTML={{
            __html: buildSVG(config, size, state, speaking, blink),
          }}
        />

        {/* Mic indicator pill */}
        <div style={{
          position: 'absolute',
          bottom: 6,
          right: 6,
          width: speaking ? 28 : 22,
          height: speaking ? 28 : 22,
          borderRadius: '50%',
          background: speaking ? '#00e676' : 'rgba(255,255,255,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: speaking ? '0 0 12px #00e676' : '0 2px 6px rgba(0,0,0,0.3)',
          transition: 'all 0.3s ease',
          border: '2px solid white',
        }}>
          {speaking ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
              <path d="M12 15c1.66 0 3-1.34 3-3V6c0-1.66-1.34-3-3-3S9 4.34 9 6v6c0 1.66 1.34 3 3 3z"/>
              <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="#555">
              <path d="M3 10h2v7H3zm15 0h2v7h-2zM12 3c-1.66 0-3 1.34-3 3v7h6V6c0-1.66-1.34-3-3-3zm-6.17 14H3.17A9.034 9.034 0 0012 21a9.034 9.034 0 008.83-4H17.17A11.008 11.008 0 0112 23a11.008 11.008 0 01-6.17-2z"/>
            </svg>
          )}
        </div>

        {/* Speaking pulse ring */}
        {speaking && (
          <div style={{
            position: 'absolute',
            inset: -8,
            borderRadius: '50%',
            border: '2px solid #00e676',
            animation: 'meet-pulse 1.5s ease-out infinite',
            pointerEvents: 'none',
          }} />
        )}
      </div>

      {/* Agent info */}
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontSize: 13,
          fontWeight: 700,
          color: speaking ? '#ffffff' : 'rgba(255,255,255,0.7)',
          textShadow: speaking ? '0 0 10px rgba(0,230,118,0.5)' : 'none',
          transition: 'all 0.3s',
          lineHeight: 1.2,
        }}>
          {agent?.name ?? 'Agent'}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 2 }}>
          {agent?.role ?? ''}
        </div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          marginTop: 4,
        }}>
          <div style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: stateColor,
            animation: speaking || state !== 'idle' ? 'pulse 1.5s ease-in-out infinite' : 'none',
          }} />
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace' }}>
            {stateLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
