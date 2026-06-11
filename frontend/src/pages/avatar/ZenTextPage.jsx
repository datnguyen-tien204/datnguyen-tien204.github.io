/**
 * ZenTextPage — Text-mode Zen Interview.
 * UI: single AI interviewer card + question, controls on the right.
 * Recording: manual click-to-start / click-to-stop (no VAD).
 * STT: Blaze real-time → blazeFinalTextRef → auto-push to chat; Groq fallback.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Mic, MicOff, Square, SkipForward, Lightbulb } from 'lucide-react';
import { getSession, withWsToken, getToken } from '../../services/api';

// ── WebSocket hook ────────────────────────────────────────────────
function useMeetWS(sessionId) {
  const wsRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef({});

  const connect = useCallback(() => {
    if (!sessionId) return;
    if (wsRef.current && wsRef.current.readyState <= 1) return;
    const wsBase = (() => {
      const envUrl = import.meta.env.VITE_WS_URL;
      if (envUrl) return envUrl;
      const loc = window.location;
      return `${loc.protocol === 'https:' ? 'wss:' : 'ws:'}//${loc.host}`;
    })();
    const ws = new WebSocket(withWsToken(`${wsBase}/ws/meet/${sessionId}`));
    wsRef.current = ws;
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onerror = (e) => console.error('[zen-text-ws] error', e);
    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        const fn = listenersRef.current[data.event];
        if (fn) fn(data.payload, data);
      } catch (e) { console.error('[zen-text-ws] parse', e); }
    };
  }, [sessionId]);

  const on = useCallback((eventType, fn) => {
    listenersRef.current[eventType] = fn;
    return () => { delete listenersRef.current[eventType]; };
  }, []);

  const send = useCallback((type, extra = {}) => {
    if (wsRef.current?.readyState === WebSocket.OPEN)
      wsRef.current.send(JSON.stringify({ type, ...extra }));
  }, []);

  useEffect(() => {
    if (!connected) return;
    const t = setInterval(() => send('ping'), 20000);
    return () => clearInterval(t);
  }, [connected, send]);

  useEffect(() => () => wsRef.current?.close(), []);

  return { connect, connected, on, send };
}

// ── Audio / STT helpers ──────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';
const STT_API_URL = import.meta.env.VITE_STT_API_URL || '/api/v1/stt';
const STT_TARGET_SAMPLE_RATE = 16000;
const STT_NOISE_GATE_DB = -46;

let _audioCtx = null;
function getAudioCtx() {
  if (!_audioCtx) _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return _audioCtx;
}

function decodeBase64ToBytes(b64) {
  const bin = atob(b64 || '');
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function encodeMonoWav(samples, sampleRate) {
  const n = samples.length, bps = 2, buf = new ArrayBuffer(44 + n * bps);
  const v = new DataView(buf);
  const wr = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  wr(0, 'RIFF'); v.setUint32(4, 36 + n * bps, true); wr(8, 'WAVE'); wr(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * bps, true);
  v.setUint16(32, bps, true); v.setUint16(34, 16, true); wr(36, 'data');
  v.setUint32(40, n * bps, true);
  let off = 44;
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true); off += 2;
  }
  return new Uint8Array(buf);
}

async function preprocessAudio(base64) {
  const bytes = decodeBase64ToBytes(base64);
  const ctx = getAudioCtx();
  const decoded = await ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const frameCount = Math.ceil(decoded.duration * STT_TARGET_SAMPLE_RATE);
  const offline = new OfflineAudioContext(1, Math.max(frameCount, 1024), STT_TARGET_SAMPLE_RATE);
  const src = offline.createBufferSource(); src.buffer = decoded;
  const hp = offline.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120; hp.Q.value = 0.707;
  const lp = offline.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7600; lp.Q.value = 0.707;
  const comp = offline.createDynamicsCompressor();
  comp.threshold.value = -26; comp.knee.value = 20; comp.ratio.value = 3;
  comp.attack.value = 0.002; comp.release.value = 0.18;
  src.connect(hp); hp.connect(lp); lp.connect(comp); comp.connect(offline.destination); src.start(0);
  const rendered = await offline.startRendering();
  const samps = rendered.getChannelData(0);
  const gate = Math.pow(10, STT_NOISE_GATE_DB / 20);
  let peak = 0;
  for (let i = 0; i < samps.length; i++) {
    const v = Math.abs(samps[i]);
    if (v < gate) { samps[i] = 0; continue; }
    if (v > peak) peak = v;
  }
  if (peak > 0) { const g = Math.min(1.8, 0.92 / peak); for (let i = 0; i < samps.length; i++) samps[i] *= g; }
  return encodeMonoWav(samps, rendered.sampleRate);
}

const HALLUCINATION_RE = [
  /h[ẹe]n\s+g[ặa]p\s+l[ạa]i/i,
  /video\s+ti[eế]p\s+theo/i,
  /đ[ăa]ng\s+k[yý]\s+k[êe]nh/i,
  /like\s+v[aà]\s+subscribe/i,
];
function isHallucination(t) {
  const c = String(t || '').trim();
  return !c ? false : HALLUCINATION_RE.some(r => r.test(c));
}

async function transcribeGroq(base64, language = 'vi') {
  if (!base64) return '';
  try {
    let blob;
    try {
      const wav = await preprocessAudio(base64);
      blob = new Blob([wav], { type: 'audio/wav' });
    } catch {
      blob = new Blob([decodeBase64ToBytes(base64)], { type: 'audio/webm' });
    }
    const fd = new FormData();
    fd.append('file', blob, blob.type === 'audio/wav' ? 'audio.wav' : 'audio.webm');
    fd.append('language', ['vi', 'en', 'zh'].includes(language) ? language : 'vi');
    const token = getToken();
    const res = await fetch(`${STT_API_URL}/transcribe`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    if (!res.ok) return '';
    const d = await res.json();
    const text = (d?.text || '').trim();
    return isHallucination(text) ? '' : text;
  } catch { return ''; }
}

// ── Utilities ────────────────────────────────────────────────────
function fmt(s) {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}
function tsNow() {
  return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

// ── Waveform animation ───────────────────────────────────────────
function Waveform({ active }) {
  const heights = [28, 42, 56, 70, 56, 42, 56, 42, 28, 42, 28];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: 70 }}>
      {heights.map((h, i) => (
        <div key={i} style={{
          width: 5,
          borderRadius: 3,
          background: active ? '#1a4a6e' : '#cbd5e1',
          height: active ? undefined : 8,
          minHeight: active ? h * 0.3 : 8,
          maxHeight: active ? h : 8,
          animation: active ? `zt-wave 0.9s ease-in-out ${i * 0.08}s infinite alternate` : 'none',
          transition: 'height 0.3s, background 0.3s',
        }} />
      ))}
    </div>
  );
}

// ── Phase label ──────────────────────────────────────────────────
const PHASE_LABELS = {
  warmup: 'KHỞI ĐỘNG',
  behavioral: 'BEHAVIORAL',
  technical: 'CHUYÊN MÔN',
  closing: 'HỎI NGƯỢC',
};

// ── STAR hint cards ──────────────────────────────────────────────
const STAR_ITEMS = [
  { key: 'S', label: 'Situation', desc: 'Briefly set the scene. What was the project? What were the initial constraints or tight deadlines?' },
  { key: 'T', label: 'Task', desc: 'What was your specific role and responsibility in overcoming this challenge?' },
  { key: 'A', label: 'Action', desc: 'What concrete steps did you take? Walk through your decision-making process.' },
  { key: 'R', label: 'Result', desc: 'What was the measurable outcome? What did you learn from this experience?' },
];

// ── Main Page ─────────────────────────────────────────────────────
export default function ZenTextPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [phase, setPhase] = useState('warmup');
  const [transcript, setTranscript] = useState([]);
  const [liveCaption, setLiveCaption] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionLanguage, setSessionLanguage] = useState(() => {
    const v = localStorage.getItem('app_language') || 'vi';
    return ['vi', 'en', 'zh'].includes(v) ? v : 'vi';
  });
  const [ended, setEnded] = useState(false);
  const [error, setError] = useState('');
  const [hasMic, setHasMic] = useState(true);
  const [questionProgress, setQuestionProgress] = useState({ current: 0, total: 0 });

  // Refs
  const transcriptRef = useRef(null);
  const sessionEndingRef = useRef(false);
  const currentQuestionIdRef = useRef('');
  const answerStartRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const blazeSttWsRef = useRef(null);
  const blazeSttCtxRef = useRef(null);
  const blazeSttNodeRef = useRef(null);
  const blazeSttSrcRef = useRef(null);
  const blazePcmReadyRef = useRef(false);
  const blazeFinalTextRef = useRef('');
  const sessionEndingForRecRef = useRef(false);

  const { connect: wsConnect, connected: wsConnected, on: wsOn, send: wsSend } = useMeetWS(sessionId);

  // Auto-scroll transcript
  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript, liveCaption]);

  // Timer
  useEffect(() => {
    if (ended) return;
    const t = setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [ended]);

  // ── Blaze STT WS ────────────────────────────────────────────────
  const openBlazeWs = useCallback(() => {
    const ex = blazeSttWsRef.current;
    if (ex && ex.readyState <= WebSocket.OPEN) {
      blazePcmReadyRef.current = ex.readyState === WebSocket.OPEN;
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/stt`);
    ws.binaryType = 'arraybuffer';
    blazeSttWsRef.current = ws;

    ws.onopen = () => console.log('[zen-text] blaze-stt OPEN');
    ws.onmessage = (e) => {
      try {
        const d = JSON.parse(e.data);
        if (d.type === 'ready') {
          blazePcmReadyRef.current = true;
        } else if (d.type === 'partial') {
          setLiveCaption(d.text || '');
        } else if (d.type === 'final') {
          setLiveCaption(d.text || '');
          if (d.text) blazeFinalTextRef.current = (blazeFinalTextRef.current + ' ' + d.text).trim();
        }
      } catch { /* ignore */ }
    };
    ws.onerror = (e) => console.warn('[zen-text] blaze-stt error', e);
    ws.onclose = () => {
      blazePcmReadyRef.current = false;
      // Reconnect only if we're still actively recording
      if (mediaRecorderRef.current?.state === 'recording' && !sessionEndingForRecRef.current) {
        setTimeout(openBlazeWs, 300);
      }
    };
  }, []);

  // ── Stop recording (called by user or on unmount) ────────────────
  const stopRecording = useCallback(async (reason = 'manual') => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') return;
    sessionEndingForRecRef.current = true;

    // Stop PCM streaming
    blazePcmReadyRef.current = false;
    if (blazeSttNodeRef.current) {
      try { blazeSttNodeRef.current.disconnect(); } catch { /* ok */ }
      blazeSttNodeRef.current = null;
    }
    if (blazeSttSrcRef.current) {
      try { blazeSttSrcRef.current.disconnect(); } catch { /* ok */ }
      blazeSttSrcRef.current = null;
    }

    const duration = answerStartRef.current ? (Date.now() - answerStartRef.current) / 1000 : 0;
    const mr = mediaRecorderRef.current;

    await new Promise((resolve) => {
      mr.onstop = resolve;
      try { mr.stop(); } catch { resolve(); }
    });

    const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
    chunksRef.current = [];
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setLiveCaption('');

    if (sessionEndingRef.current || reason === 'skip') {
      blazeFinalTextRef.current = '';
      return;
    }

    // Read base64
    const rawBase64 = await new Promise((res) => {
      const reader = new FileReader();
      reader.onloadend = () => res((reader.result || '').split(',')[1] || '');
      reader.readAsDataURL(blob);
    });

    if (!rawBase64 || duration < 0.5) {
      blazeFinalTextRef.current = '';
      wsSend('silence', {});
      return;
    }

    // Wait for Blaze to flush its final
    await new Promise(r => setTimeout(r, 900));

    let spokenText = blazeFinalTextRef.current.trim();
    blazeFinalTextRef.current = '';

    if (!spokenText) {
      spokenText = await transcribeGroq(rawBase64, sessionLanguage);
    }

    if (!spokenText || isHallucination(spokenText)) {
      wsSend('silence', {});
      return;
    }

    setTranscript(prev => [...prev, { role: 'user', text: spokenText, ts: tsNow() }]);
    wsSend('answer', {
      question_id: currentQuestionIdRef.current || '',
      text: spokenText,
      audio: rawBase64,
      duration,
    });
  }, [wsSend, sessionLanguage]);

  // ── Start recording (manual) ──────────────────────────────────────
  const startRecording = useCallback(async () => {
    if (sessionEndingRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, sampleRate: 48000 },
        video: false,
      });
      streamRef.current = stream;
      chunksRef.current = [];
      blazeFinalTextRef.current = '';
      answerStartRef.current = Date.now();
      sessionEndingForRecRef.current = false;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
      const mr = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mr;
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.start(250);
      setIsRecording(true);
      setLiveCaption('');

      // Setup Blaze PCM streaming
      try {
        let pcmCtx = blazeSttCtxRef.current;
        if (!pcmCtx || pcmCtx.state === 'closed') {
          pcmCtx = new (window.AudioContext || window.webkitAudioContext)();
          blazeSttCtxRef.current = pcmCtx;
        }
        pcmCtx.resume().catch(() => {});

        const pcmSrc = pcmCtx.createMediaStreamSource(stream);
        blazeSttSrcRef.current = pcmSrc;
        const pcmNode = pcmCtx.createScriptProcessor(4096, 1, 1);
        blazeSttNodeRef.current = pcmNode;
        const sampleRatio = pcmCtx.sampleRate / 16000;

        pcmNode.onaudioprocess = (ev) => {
          if (!blazePcmReadyRef.current || blazeSttWsRef.current?.readyState !== WebSocket.OPEN) return;
          const f32 = ev.inputBuffer.getChannelData(0);
          const len = Math.floor(f32.length / sampleRatio);
          const down = new Float32Array(len);
          for (let i = 0; i < len; i++) {
            const s = i * sampleRatio, lo = Math.floor(s);
            down[i] = f32[lo] * (1 - (s - lo)) + f32[Math.min(lo + 1, f32.length - 1)] * (s - lo);
          }
          const int16 = new Int16Array(len);
          for (let i = 0; i < len; i++) int16[i] = Math.max(-32768, Math.min(32767, Math.round(down[i] * 32767)));
          blazeSttWsRef.current.send(int16.buffer);
        };

        pcmSrc.connect(pcmNode);
        pcmNode.connect(pcmCtx.destination);
        openBlazeWs();
      } catch (e) {
        console.warn('[zen-text] blaze setup error', e);
      }
    } catch (e) {
      console.error('[zen-text] mic error', e);
      setError('Không thể truy cập microphone. Kiểm tra quyền mic trong trình duyệt.');
    }
  }, [openBlazeWs]);

  const handleSkip = useCallback(() => {
    if (isRecording) stopRecording('skip');
    wsSend('silence', {});
  }, [isRecording, stopRecording, wsSend]);

  // ── WS event setup ───────────────────────────────────────────────
  useEffect(() => {
    if (!sessionId) return;
    sessionEndingRef.current = false;

    getSession(sessionId)
      .then(s => { if (['vi', 'en', 'zh'].includes(s?.language)) setSessionLanguage(s.language); })
      .catch(e => setError(e.message))
      .finally(() => setSessionReady(true));

    const cleanups = [];

    cleanups.push(wsOn('ready', (payload) => {
      const greeting = payload?.greeting || '';
      const question = payload?.question?.text || '';
      const qId = payload?.question?.question_id || '';
      currentQuestionIdRef.current = qId;
      const msgs = [];
      if (greeting) msgs.push({ role: 'ai', text: greeting, ts: tsNow() });
      if (question) msgs.push({ role: 'ai', text: question, ts: tsNow() });
      if (msgs.length) setTranscript(prev => [...prev, ...msgs]);
      setQuestionProgress(p => ({ ...p, current: p.current + (question ? 1 : 0) }));
    }));

    cleanups.push(wsOn('question', (payload) => {
      const text = payload?.text || '';
      const qId = payload?.question_id || '';
      currentQuestionIdRef.current = qId;
      if (text) setTranscript(prev => [...prev, { role: 'ai', text, ts: tsNow() }]);
      setQuestionProgress(p => ({ ...p, current: p.current + 1 }));
    }));

    cleanups.push(wsOn('backchannel', (payload) => {
      const text = payload?.message || '';
      if (text) setTranscript(prev => [...prev, { role: 'ai', text, ts: tsNow() }]);
    }));

    cleanups.push(wsOn('answer_scored', () => {}));

    cleanups.push(wsOn('phase_advance', (payload) => {
      setPhase(payload?.to_phase || payload?.from_phase || 'behavioral');
    }));

    cleanups.push(wsOn('session_info', (payload) => {
      if (payload?.max_questions) setQuestionProgress(p => ({ ...p, total: payload.max_questions }));
    }));

    cleanups.push(wsOn('wrapup', (payload) => {
      const text = payload?.message || '';
      if (text) setTranscript(prev => [...prev, { role: 'ai', text, ts: tsNow() }]);
    }));

    cleanups.push(wsOn('end', () => {
      sessionEndingRef.current = true;
      setEnded(true);
      setTimeout(() => navigate(`/zen-interview/report?sessionId=${sessionId}`), 3000);
    }));

    cleanups.push(wsOn('error', (payload) => {
      setError(payload?.message || 'Lỗi kết nối');
    }));

    const timer = setTimeout(() => wsConnect(), 50);
    return () => {
      sessionEndingRef.current = true;
      clearTimeout(timer);
      cleanups.forEach(fn => fn());
      mediaRecorderRef.current?.state === 'recording' && mediaRecorderRef.current.stop();
      streamRef.current?.getTracks().forEach(t => t.stop());
      blazePcmReadyRef.current = false;
      try { blazeSttSrcRef.current?.disconnect(); } catch { /* ok */ }
      try { blazeSttNodeRef.current?.disconnect(); } catch { /* ok */ }
      try { blazeSttCtxRef.current?.close(); } catch { /* ok */ }
      try { blazeSttWsRef.current?.close(); } catch { /* ok */ }
    };
  }, [sessionId, wsOn, wsConnect, navigate]);

  // Reconnect WS
  useEffect(() => {
    if (!sessionReady || ended || wsConnected) return;
    const t = setTimeout(() => wsConnect(), 1500);
    return () => clearTimeout(t);
  }, [sessionReady, ended, wsConnected, wsConnect]);

  // ── Handle end ────────────────────────────────────────────────────
  const handleEnd = useCallback(() => {
    if (ended) return;
    sessionEndingRef.current = true;
    if (isRecording) {
      blazePcmReadyRef.current = false;
      mediaRecorderRef.current?.state === 'recording' && mediaRecorderRef.current.stop();
      streamRef.current?.getTracks().forEach(t => t.stop());
    }
    wsSend('end_session', {});
    setEnded(true);
    setTimeout(() => navigate(`/zen-interview/report?sessionId=${sessionId}`), 2000);
  }, [ended, isRecording, wsSend, sessionId, navigate]);

  // ── Current question (last AI message) ───────────────────────────
  const currentQuestion = [...transcript].reverse().find(m => m.role === 'ai')?.text || '';

  if (!sessionReady) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center', color: '#64748b' }}>
          <div style={{ width: 36, height: 36, border: '3px solid #1a4a6e', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
          Đang khởi tạo phiên phỏng vấn...
        </div>
      </div>
    );
  }

  const phaseLabel = PHASE_LABELS[phase] || phase.toUpperCase();
  const qLabel = questionProgress.current > 0
    ? `${phaseLabel} · ${questionProgress.current}${questionProgress.total ? `/${questionProgress.total}` : ''}`
    : phaseLabel;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#f1f5f9', fontFamily: 'system-ui, sans-serif' }}>

      {/* ── Header ─────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 24px',
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: isRecording ? '#ef4444' : '#10b981',
            animation: isRecording ? 'pulse 1s infinite' : 'none',
          }} />
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', color: '#475569', fontFamily: 'monospace' }}>
            {qLabel}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 12, fontFamily: 'monospace', color: '#64748b' }}>
            {fmt(elapsedSec)} Elapsed
          </span>
          <button
            onClick={handleEnd}
            style={{
              padding: '4px 12px', borderRadius: 6, background: 'transparent',
              border: '1px solid #e2e8f0', color: '#64748b', fontSize: 12, cursor: 'pointer',
            }}
          >
            Kết thúc
          </button>
        </div>
      </div>

      {/* ── Main ───────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', padding: '20px 24px', gap: 20 }}>

        {/* ── LEFT: Interviewer + conversation ─────────────────── */}
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          background: '#ffffff',
          borderRadius: 16,
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 24px rgba(15,23,42,0.06)',
          overflow: 'hidden',
          minWidth: 0,
        }}>
          {/* AI avatar header */}
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            paddingTop: 28, paddingBottom: 20,
            borderBottom: transcript.length > 0 ? '1px solid #f1f5f9' : 'none',
            flexShrink: 0,
          }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'linear-gradient(135deg, #1a4a6e, #2563eb)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: 10,
              boxShadow: '0 4px 16px rgba(26,74,110,0.25)',
            }}>
              <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#fff', fontVariationSettings: "'FILL' 1" }}>
                record_voice_over
              </span>
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#1e293b' }}>Alex (AI Interviewer)</div>
          </div>

          {/* Conversation transcript */}
          {transcript.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: 13 }}>
              Đang kết nối phiên phỏng vấn...
            </div>
          ) : (
            <div
              ref={transcriptRef}
              style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              {transcript.map((msg, i) => (
                <div key={i} style={{
                  display: 'flex',
                  flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                  gap: 10,
                  alignItems: 'flex-end',
                }}>
                  {msg.role === 'ai' && (
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                      background: 'linear-gradient(135deg, #1a4a6e, #2563eb)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <span style={{ fontSize: 12, color: '#fff', fontWeight: 700 }}>AI</span>
                    </div>
                  )}
                  <div style={{ maxWidth: '72%' }}>
                    <div style={{
                      padding: '12px 16px',
                      borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                      background: msg.role === 'user'
                        ? 'linear-gradient(135deg, #2563eb, #4f46e5)'
                        : '#f8fafc',
                      color: msg.role === 'user' ? '#fff' : '#1e293b',
                      fontSize: 15.5,
                      lineHeight: 1.6,
                      border: msg.role === 'user' ? 'none' : '1px solid #e2e8f0',
                      fontWeight: i === transcript.length - 1 && msg.role === 'ai' ? 600 : 400,
                    }}>
                      {msg.text}
                    </div>
                    <div style={{
                      fontSize: 12, color: '#94a3b8', marginTop: 3,
                      textAlign: msg.role === 'user' ? 'right' : 'left',
                      fontFamily: 'monospace',
                    }}>
                      {msg.role === 'user' ? 'Bạn' : 'AI Interviewer'} · {msg.ts}
                    </div>
                  </div>
                </div>
              ))}

              {/* Live caption */}
              {isRecording && (
                <div style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 4,
                  padding: '10px 14px',
                  background: 'rgba(239,68,68,0.04)',
                  border: '1px dashed #fecaca',
                  borderRadius: 12,
                }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', flexShrink: 0, marginTop: 4, animation: 'pulse 1s infinite' }} />
                  <span style={{ fontSize: 15, color: liveCaption ? '#1e293b' : '#94a3b8', fontStyle: liveCaption ? 'normal' : 'italic', lineHeight: 1.5 }}>
                    {liveCaption || 'Đang nghe...'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Waveform bar */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '12px 20px 20px',
            flexShrink: 0,
          }}>
            <Waveform active={isRecording} />
          </div>
        </div>

        {/* ── RIGHT: Controls ───────────────────────────────────── */}
        <div style={{ width: 300, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Response card */}
          <div style={{
            background: '#ffffff',
            borderRadius: 16,
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 24px rgba(15,23,42,0.06)',
            padding: '20px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: '#1e293b' }}>Your Response</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, color: '#64748b' }}>Show Hint</span>
                <button
                  onClick={() => setShowHint(v => !v)}
                  style={{
                    width: 40, height: 22, borderRadius: 11, border: 'none', cursor: 'pointer',
                    background: showHint ? '#1a4a6e' : '#cbd5e1',
                    position: 'relative', transition: 'background 0.2s',
                  }}
                >
                  <div style={{
                    position: 'absolute', top: 3, left: showHint ? 20 : 3,
                    width: 16, height: 16, borderRadius: '50%', background: '#fff',
                    transition: 'left 0.2s',
                  }} />
                </button>
              </div>
            </div>

            {/* Record button */}
            <button
              onClick={() => isRecording ? stopRecording('manual') : startRecording()}
              disabled={!hasMic || ended}
              style={{
                width: '100%', padding: '14px', borderRadius: 12, border: 'none',
                background: isRecording ? '#ef4444' : '#1a4a6e',
                color: '#fff', fontSize: 16, fontWeight: 700, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                transition: 'all 0.2s',
                boxShadow: isRecording
                  ? '0 4px 14px rgba(239,68,68,0.35)'
                  : '0 4px 14px rgba(26,74,110,0.25)',
                opacity: ended ? 0.5 : 1,
              }}
            >
              {isRecording
                ? <><Square size={18} fill="#fff" /> Stop Recording</>
                : <><Mic size={18} /> Record Answer</>}
            </button>

            {/* Recording indicator */}
            {isRecording && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, justifyContent: 'center' }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444', animation: 'pulse 1s infinite' }} />
                <span style={{ fontSize: 13, color: '#ef4444', fontFamily: 'monospace', fontWeight: 600 }}>RECORDING</span>
              </div>
            )}

            {/* Skip */}
            <button
              onClick={handleSkip}
              disabled={ended}
              style={{
                width: '100%', marginTop: 10, padding: '12px', borderRadius: 12,
                border: '1px solid #e2e8f0', background: '#ffffff',
                color: '#475569', fontSize: 15, fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all 0.2s',
              }}
            >
              <SkipForward size={16} />
              Skip Question
            </button>

            {/* Mic toggle */}
            <button
              onClick={() => {
                if (isRecording) stopRecording('mic_off');
                setHasMic(v => !v);
              }}
              style={{
                width: '100%', marginTop: 8, padding: '8px', borderRadius: 10,
                border: '1px solid #f1f5f9', background: 'transparent',
                color: '#94a3b8', fontSize: 13, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              {hasMic ? <Mic size={13} /> : <MicOff size={13} />}
              {hasMic ? 'Mic bật' : 'Mic tắt'}
            </button>
          </div>

          {/* Hints card */}
          {showHint && (
            <div style={{
              background: '#ffffff',
              borderRadius: 16,
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 24px rgba(15,23,42,0.06)',
              padding: '20px',
              flex: 1,
              overflowY: 'auto',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <Lightbulb size={16} color="#f59e0b" />
                <span style={{ fontSize: 16, fontWeight: 700, color: '#1e293b' }}>Sample Hints</span>
              </div>
              <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5, marginBottom: 14 }}>
                For behavioral questions, structure your answer using the <strong style={{ color: '#1e293b' }}>STAR</strong> method:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {STAR_ITEMS.map(({ key, label, desc }) => (
                  <div key={key} style={{
                    padding: '12px 14px', borderRadius: 10,
                    background: '#f8fafc', border: '1px solid #e2e8f0',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <div style={{
                        width: 22, height: 22, borderRadius: 6, background: '#1a4a6e',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 11, fontWeight: 800, color: '#fff', flexShrink: 0,
                      }}>{key}</div>
                      <span style={{ fontSize: 14, fontWeight: 700, color: '#1e293b' }}>{label}</span>
                    </div>
                    <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5, margin: 0, paddingLeft: 30 }}>
                      {desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Error overlay ─────────────────────────────────────── */}
      {error && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 28, maxWidth: 380, textAlign: 'center' }}>
            <div style={{ color: '#ef4444', fontWeight: 700, marginBottom: 10 }}>Lỗi</div>
            <div style={{ color: '#475569', fontSize: 14, marginBottom: 18 }}>{error}</div>
            <button onClick={() => { setError(''); wsConnect(); }}
              style={{ padding: '8px 20px', borderRadius: 8, background: '#1a4a6e', color: '#fff', border: 'none', cursor: 'pointer' }}>
              Thử lại
            </button>
          </div>
        </div>
      )}

      {/* ── Ended overlay ─────────────────────────────────────── */}
      {ended && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
          backdropFilter: 'blur(6px)',
        }}>
          <div style={{ textAlign: 'center', color: '#fff' }}>
            <div style={{
              width: 72, height: 72, borderRadius: '50%', background: 'linear-gradient(135deg,#10b981,#059669)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px',
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Kết thúc!</div>
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)' }}>Đang chuyển đến trang báo cáo...</div>
          </div>
        </div>
      )}

      {/* ── Global styles ─────────────────────────────────────── */}
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes zt-wave {
          0% { height: 8px; }
          100% { height: var(--h, 40px); }
        }
      `}</style>
    </div>
  );
}
