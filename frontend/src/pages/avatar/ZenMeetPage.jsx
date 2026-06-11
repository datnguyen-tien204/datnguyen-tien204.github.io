import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Mic, MicOff, Video, VideoOff, Phone, Users, ChevronLeft, ChevronRight } from 'lucide-react';
import { getSession, getToken, withWsToken } from '../../services/api';

// ── WebSocket hook (inline for simplicity) ─────────────────────────
function useMeetWS(sessionId) {
  const wsRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef({});

  const connect = useCallback(() => {
    if (!sessionId) return;
    if (wsRef.current && wsRef.current.readyState <= 1) return;
    // Use VITE_WS_URL env var or construct from current origin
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
    ws.onerror = (e) => console.error('[zen-meet-ws] error', e);
    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        const fn = listenersRef.current[data.event];
        if (fn) fn(data.payload, data);
      } catch (e) { console.error('[zen-meet-ws] parse', e); }
    };
  }, [sessionId]);

  const disconnect = useCallback(() => wsRef.current?.close(), []);

  const on = useCallback((eventType, fn) => {
    listenersRef.current[eventType] = fn;
    return () => { delete listenersRef.current[eventType]; };
  }, []);

  const send = useCallback((type, extra = {}) => {
    if (wsRef.current?.readyState === WebSocket.OPEN)
      wsRef.current.send(JSON.stringify({ type, ...extra }));
  }, []);

  // keepalive
  useEffect(() => {
    if (!connected) return;
    const t = setInterval(() => send('ping'), 20000);
    return () => clearInterval(t);
  }, [connected, send]);

  useEffect(() => () => wsRef.current?.close(), []);

  return useMemo(
    () => ({ connect, disconnect, connected, on, send }),
    [connect, disconnect, connected, on, send],
  );
}

// ── Agent definitions ─────────────────────────────────────────────
const FEMALE_AGENT_POOL = [
  { name: 'Linh San', voiceType: 'LinhSan', color: '#1a4a6e' },
  { name: 'Ban Mai', voiceType: 'BanMai', color: '#0ea5e9' },
  { name: 'Thu Minh', voiceType: 'ThuMinh', color: '#2d8a9e' },
];

const MALE_AGENT_POOL = [
  { name: 'Minh Quang', voiceType: 'MinhQuang', color: '#f59e0b' },
  { name: 'Lê Minh', voiceType: 'LeMinh', color: '#ec4899' },
];

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function createMeetAgents() {
  const female = pickRandom(FEMALE_AGENT_POOL);
  const [techMale, mgrMale] = shuffle(MALE_AGENT_POOL);
  return [
    { id: 'hr', ...female, role: 'HR & Recruitment', avatarIndex: 0 },
    { id: 'tech', ...techMale, role: 'Technical Lead', avatarIndex: 1 },
    { id: 'mgr', ...mgrMale, role: 'Hiring Manager', avatarIndex: 2 },
  ];
}

function withHonorific(agent) {
  if (!agent) return '';
  return agent.id === 'hr' ? agent.name : `anh ${agent.name}`;
}

function rewriteMeetNames(text, agents) {
  if (!text) return text;
  const hr = agents.find(a => a.id === 'hr');
  const tech = agents.find(a => a.id === 'tech');
  const mgr = agents.find(a => a.id === 'mgr');
  return String(text)
    .replace(/\bChị Linh\b/g, hr?.name || 'Chị Linh')
    .replace(/\bchị Linh\b/g, hr?.name || 'chị Linh')
    .replace(/\bLinh\b/g, hr?.name || 'Linh')
    .replace(/\bAnh Minh\b/g, withHonorific(tech) || 'Anh Minh')
    .replace(/\banh Minh\b/g, withHonorific(tech) || 'anh Minh')
    .replace(/\bAnh Tuấn\b/g, withHonorific(mgr) || 'Anh Tuấn')
    .replace(/\banh Tuấn\b/g, withHonorific(mgr) || 'anh Tuấn');
}

function normalizeMeetPayload(payload, agents) {
  if (!payload) return payload;
  const next = { ...payload };
  let changed = false;
  for (const key of ['text', 'message', 'greeting']) {
    if (!next[key]) continue;
    const rewritten = rewriteMeetNames(next[key], agents);
    if (rewritten !== next[key]) {
      next[key] = rewritten;
      changed = true;
    }
  }
  if (changed) {
    next.audio = '';
  }
  return next;
}

// ── Audio playback helper ─────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';
const STT_API_URL = import.meta.env.VITE_STT_API_URL || '/api/v1/stt';
let meetAudioCtx = null;
const meetAudioSources = new Set();
const STT_TARGET_SAMPLE_RATE = 16000;
const STT_HIGH_PASS_HZ = 120;
const STT_LOW_PASS_HZ = 7600;
const STT_NOISE_GATE_DB = -46;

function getMeetAudioCtx() {
  if (!meetAudioCtx) {
    meetAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return meetAudioCtx;
}

function stopMeetAudio() {
  for (const source of Array.from(meetAudioSources)) {
    try {
      source.stop(0);
    } catch {
      // Source may already be stopped.
    }
  }
  meetAudioSources.clear();
  if (meetAudioCtx?.state === 'running') {
    meetAudioCtx.suspend().catch(() => {});
  }
}

function decodeBase64ToBytes(base64Audio) {
  const binary = atob(base64Audio || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function encodeMonoWav(samples, sampleRate) {
  const numSamples = samples.length;
  const bytesPerSample = 2;
  const blockAlign = bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset, value) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

async function preprocessAudioForMeetSTT(base64Audio) {
  const bytes = decodeBase64ToBytes(base64Audio);
  const inputBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const audioCtx = getMeetAudioCtx();
  const decoded = await audioCtx.decodeAudioData(inputBuffer);
  const frameCount = Math.ceil(decoded.duration * STT_TARGET_SAMPLE_RATE);

  const offline = new OfflineAudioContext(1, Math.max(frameCount, 1024), STT_TARGET_SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;

  const highPass = offline.createBiquadFilter();
  highPass.type = 'highpass';
  highPass.frequency.value = STT_HIGH_PASS_HZ;
  highPass.Q.value = 0.707;

  const lowPass = offline.createBiquadFilter();
  lowPass.type = 'lowpass';
  lowPass.frequency.value = STT_LOW_PASS_HZ;
  lowPass.Q.value = 0.707;

  const compressor = offline.createDynamicsCompressor();
  compressor.threshold.value = -26;
  compressor.knee.value = 20;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.002;
  compressor.release.value = 0.18;

  source.connect(highPass);
  highPass.connect(lowPass);
  lowPass.connect(compressor);
  compressor.connect(offline.destination);
  source.start(0);

  const rendered = await offline.startRendering();
  const samples = rendered.getChannelData(0);
  const gateAmp = Math.pow(10, STT_NOISE_GATE_DB / 20);

  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.abs(samples[i]);
    if (v < gateAmp) {
      samples[i] = 0;
      continue;
    }
    if (v > peak) peak = v;
  }

  if (peak > 0) {
    const gain = Math.min(1.8, 0.92 / peak);
    for (let i = 0; i < samples.length; i++) samples[i] *= gain;
  }

  return encodeMonoWav(samples, rendered.sampleRate);
}

async function playBase64Audio(base64Audio) {
  if (!base64Audio) return 0;
  try {
    const wavBytes = Uint8Array.from(atob(base64Audio), (c) => c.charCodeAt(0));
    const audioCtx = getMeetAudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
    const arrayBuffer = wavBytes.buffer.slice(wavBytes.byteOffset, wavBytes.byteOffset + wavBytes.byteLength);
    const buffer = await audioCtx.decodeAudioData(arrayBuffer);
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);
    const duration = buffer.duration || 0;
    meetAudioSources.add(source);
    await new Promise((resolve) => {
      source.onended = () => {
        meetAudioSources.delete(source);
        resolve();
      };
      source.start(0);
    });
    return duration;
  } catch (e) {
    console.warn('[zen-meet] audio play error', e);
    return 0;
  }
}

async function synthesizeSpeechBase64(text, signal, voiceType = '') {
  if (!text || !text.trim()) return '';
  const startedAt = performance.now();
  try {
    const endpoint = voiceType ? `${API_BASE}/tts/voice-type` : `${API_BASE}/tts/speak`;
    const body = voiceType
      ? { text, voice_type: voiceType }
      : { text };
    const token = getToken();
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal,
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      console.warn('[zen-meet] tts synth HTTP error', res.status);
      return '';
    }
    const data = await res.json();
    console.log('[zen-meet] tts synth done', Math.round(performance.now() - startedAt), 'ms');
    return data?.audio_base64 || '';
  } catch (e) {
    if (e?.name === 'AbortError') {
      console.log('[zen-meet] tts synth aborted');
      return '';
    }
    console.warn('[zen-meet] tts synth error', e);
    return '';
  }
}

function splitTtsText(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?。！？]+[.!?。！？]?/g) || [clean];
  const chunks = [];
  let current = [];

  for (const sentence of sentences.map(item => item.trim()).filter(Boolean)) {
    current.push(sentence);
    if (current.length >= 2) {
      chunks.push(current.join(' '));
      current = [];
    }
  }
  if (current.length) chunks.push(current.join(' '));
  return chunks.length ? chunks : [clean];
}

const STT_HALLUCINATION_PATTERNS = [
  /h[ẹe]n\s+g[ặa]p\s+l[ạa]i/i,
  /video\s+ti[eế]p\s+theo/i,
  /c[aá]c\s+b[ạa]n\s+trong\s+nh[ữu]ng\s+video/i,
  /đ[ăa]ng\s+k[yý]\s+k[êe]nh/i,
  /like\s+v[aà]\s+subscribe/i,
];

function isSttHallucination(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return false;
  return STT_HALLUCINATION_PATTERNS.some((pattern) => pattern.test(clean));
}

async function transcribeMeetAudio(base64Audio, language = 'vi') {
  if (!base64Audio) return '';
  try {
    let fileBlob;
    let filename = 'audio.wav';
    try {
      const filtered = await preprocessAudioForMeetSTT(base64Audio);
      fileBlob = new Blob([filtered], { type: 'audio/wav' });
    } catch (preErr) {
      console.warn('[zen-meet] stt preprocess fallback raw webm', preErr);
      const bytes = decodeBase64ToBytes(base64Audio);
      fileBlob = new Blob([bytes], { type: 'audio/webm' });
      filename = 'audio.webm';
    }

    const formData = new FormData();
    formData.append('file', fileBlob, filename);
    formData.append('language', ['vi', 'en', 'zh'].includes(language) ? language : 'vi');

    const res = await fetch(`${STT_API_URL}/transcribe`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      console.warn('[zen-meet] stt error', res.status);
      return '';
    }
    const data = await res.json();
    const text = (data?.text || '').trim();
    return isSttHallucination(text) ? '' : text;
  } catch (e) {
    console.warn('[zen-meet] stt error', e);
    return '';
  }
}

const PHASES_META = [
  { id: 'warmup',     label: 'Khởi động', color: '#1a4a6e', duration: '3 phút' },
  { id: 'behavioral',  label: 'Đánh giá hành vi', color: '#2d8a9e', duration: '15 phút' },
  { id: 'technical',   label: 'Chuyên môn', color: '#ec4899', duration: '20 phút' },
  { id: 'closing',     label: 'Hỏi ngược', color: '#10b981', duration: '7 phút' },
];

// ── Format time ────────────────────────────────────────────────────

function fmt(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}

function tsNow() {
  return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function normalizeQuestionText(text = '') {
  return String(text).trim().toLowerCase().replace(/\s+/g, ' ');
}

// ── Build speech bubble ────────────────────────────────────────────
function Bubble({ agent, text, isUser, timestamp }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: isUser ? 'row-reverse' : 'row',
      alignItems: 'flex-end',
      gap: 8,
      marginBottom: 12,
    }}>
      {!isUser && (
        <div style={{
          width: 28, height: 28, borderRadius: '50%',
          background: agent.color,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontWeight: 700, color: 'white', flexShrink: 0,
        }}>
          {agent.name.charAt(0)}
        </div>
      )}
      <div style={{ maxWidth: '75%' }}>
        <div style={{
          fontSize: 10,
          color: isUser ? '#64748b' : agent.color,
          marginBottom: 2,
          textAlign: isUser ? 'right' : 'left',
          fontFamily: 'monospace',
        }}>
          {isUser ? 'Ứng viên' : agent.name} · {timestamp}
        </div>
        <div style={{
          padding: '10px 14px',
          borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
          background: isUser
            ? 'linear-gradient(135deg, #2563eb, #4f46e5)'
            : '#f8fafc',
          color: isUser ? '#ffffff' : '#0f172a',
          fontSize: 13,
          lineHeight: 1.5,
          border: isUser ? 'none' : '1px solid #e2e8f0',
        }}>
          {text}
        </div>
      </div>
    </div>
  );
}

// ── Candidate self-view (camera) ───────────────────────────────────
function SelfView({ hasVideo, active = true }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    if (!hasVideo || !active) {
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      return;
    }
    let mounted = true;
    navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      .then(s => {
        if (mounted && videoRef.current) {
          streamRef.current = s;
          videoRef.current.srcObject = s;
        } else {
          s.getTracks().forEach(t => t.stop());
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [hasVideo, active]);

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height: '100%',
      background: 'rgba(0,0,0,0.3)',
      borderRadius: 12,
      overflow: 'hidden',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      {hasVideo ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 12 }}
        />
      ) : (
        <div style={{ textAlign: 'center', color: '#94a3b8' }}>
          <VideoOff size={40} style={{ marginBottom: 8 }} />
          <div style={{ fontSize: 12 }}>Camera off</div>
        </div>
      )}
      {/* Corner label */}
      <div style={{
        position: 'absolute', bottom: 10, left: 10,
        background: 'rgba(0,0,0,0.5)',
        color: 'white',
        fontSize: 10,
        padding: '3px 8px',
        borderRadius: 20,
        fontFamily: 'monospace',
      }}>
        Bạn · Ứng viên
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────
export default function ZenMeetPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get config from navigation state
  const config = location.state || {};
  const agents = useMemo(() => createMeetAgents(), [sessionId]);

  const [phase, setPhase] = useState('warmup');

  // Agent states
  const [agentStates, setAgentStates] = useState(
    Object.fromEntries(agents.map(a => [a.id, { state: 'idle', speaking: false }]))
  );
  const [activeAgentId, setActiveAgentId] = useState(null);

  // Timer
  const [elapsedSec, setElapsedSec] = useState(0);

  // Transcript / chat
  const transcriptRef = useRef(null);
  const [transcript, setTranscript] = useState([]);
  const [transcriptKey, setTranscriptKey] = useState(0);

  // Candidate answer
  const [currentQuestionId, setCurrentQuestionId] = useState('');
  const [currentQuestionAgent, setCurrentQuestionAgent] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [liveCaption, setLiveCaption] = useState('');
  const [showPeoplePanel, setShowPeoplePanel] = useState(false);

  // Controls
  const [hasMic, setHasMic] = useState(true);
  const [hasVideo, setHasVideo] = useState(true);
  const [micPermission, setMicPermission] = useState('unknown');
  const [ended, setEnded] = useState(false);

  // Loading
  const [sessionReady, setSessionReady] = useState(false);
  const [error, setError] = useState('');
  const [sessionLanguage, setSessionLanguage] = useState(() => {
    const value = localStorage.getItem('app_language') || 'vi';
    return ['vi', 'en', 'zh'].includes(value) ? value : 'vi';
  });

  // Refs for audio
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const hasMicRef = useRef(true);
  const currentQuestionIdRef = useRef('');
  const lastVoiceRef = useRef(null);
  const hasVoiceRef = useRef(false);
  const recordingTimeoutRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const rafRef = useRef(null);
  const answerStartRef = useRef(null);
  const stopRecordingRef = useRef(null);
  const lastSilenceSentAtRef = useRef(0);
  const listeningTimerRef = useRef(null);
  const ttsQueueRef = useRef(Promise.resolve());
  const ttsAbortControllersRef = useRef(new Set());
  // Blaze live STT capture refs
  const blazeSttWsRef = useRef(null);
  const blazeSttCtxRef = useRef(null);
  const blazeSttNodeRef = useRef(null);
  const blazeSttSrcRef = useRef(null);
  const blazePcmReadyRef = useRef(false);    // true only after backend sent "ready" AND current session active
  const blazeBackendReadyRef = useRef(false); // true once backend completed Blaze auth for this WS
  const sessionEndingRef = useRef(false);
  const blazeFinalTextRef = useRef('');
  const blazeStopPendingRef = useRef(false); // true while _stopRecording is in 900ms wait
  const lastQuestionMetaRef = useRef({ key: '', questionId: '' });
  const ws = useMeetWS(sessionId);
  const {
    connect: wsConnect,
    connected: wsConnected,
    on: wsOn,
    send: wsSend,
  } = ws;

  const pushDebug = useCallback(() => {}, []);

  const getMicErrorMessage = useCallback((err) => {
    const name = err?.name || '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return 'Microphone permission bị từ chối. Hãy bật quyền mic cho trang localhost:3000 rồi tải lại.';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return 'Không tìm thấy thiết bị microphone trên máy.';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return 'Microphone đang được ứng dụng khác sử dụng.';
    }
    return 'Không thể truy cập microphone. Hãy kiểm tra quyền mic trong trình duyệt và hệ điều hành.';
  }, []);

  useEffect(() => {
    hasMicRef.current = hasMic;
  }, [hasMic]);

  useEffect(() => {
    currentQuestionIdRef.current = currentQuestionId;
  }, [currentQuestionId]);

  const unlockAudioContext = useCallback(() => {
    const audioCtx = getMeetAudioCtx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }, []);

  const abortPendingTts = useCallback(() => {
    for (const controller of Array.from(ttsAbortControllersRef.current)) {
      controller.abort();
    }
    ttsAbortControllersRef.current.clear();
  }, []);

  const speakFromPayload = useCallback(async (payload, agent = null) => {
    if (sessionEndingRef.current) return 0;
    const speechText = payload?.text || payload?.message || payload?.greeting || '';
    const voiceType = payload?.voice_type || agent?.voiceType || '';
    if (payload?.skipTts) {
      pushDebug(`tts skipped (${speechText.length} chars)`);
      return 0;
    }
    pushDebug(`tts start (${speechText.length} chars)`);
    let audioB64 = payload?.audio || '';
    if (!audioB64) {
      const synthChunk = async (chunk) => {
        const controller = new AbortController();
        ttsAbortControllersRef.current.add(controller);
        try {
          return await synthesizeSpeechBase64(chunk, controller.signal, voiceType);
        } finally {
          ttsAbortControllersRef.current.delete(controller);
        }
      };

      const chunks = splitTtsText(speechText);
      if (chunks.length > 1) {
        let totalDuration = 0;
        pushDebug(`tts split (${chunks.length} chunks)`);
        let currentAudioPromise = synthChunk(chunks[0]);
        for (let index = 0; index < chunks.length; index += 1) {
          if (sessionEndingRef.current) return totalDuration;
          const chunkAudio = await currentAudioPromise;
          const nextAudioPromise = index + 1 < chunks.length ? synthChunk(chunks[index + 1]) : null;
          if (sessionEndingRef.current) return totalDuration;
          if (chunkAudio) {
            totalDuration += await playBase64Audio(chunkAudio);
          }
          currentAudioPromise = nextAudioPromise;
        }
        pushDebug(`tts played (${totalDuration.toFixed(1)}s)`);
        return totalDuration;
      }
      audioB64 = await synthChunk(speechText);
    }
    if (sessionEndingRef.current) return 0;
    if (!audioB64) {
      pushDebug('tts skipped');
      return 0;
    }
    const duration = await playBase64Audio(audioB64);
    pushDebug(`tts played (${duration.toFixed(1)}s)`);
    return duration;
  }, [pushDebug]);

  const enqueueSpeech = useCallback((payload, agent = null) => {
    const run = async () => {
      if (sessionEndingRef.current) return 0;
      if (agent) {
        setActiveAgentId(agent.id);
        setAgentStates(prev => ({
          ...prev,
          [agent.id]: { state: 'speaking', speaking: true },
        }));
      }
      const duration = await speakFromPayload(payload, agent);
      if (agent) {
        setAgentStates(prev => ({
          ...prev,
          [agent.id]: { state: 'idle', speaking: false },
        }));
      }
      return duration;
    };
    const queued = ttsQueueRef.current.catch(() => 0).then(run);
    ttsQueueRef.current = queued.catch(() => 0);
    return queued;
  }, [speakFromPayload]);

  const sendSilenceSafe = useCallback(() => {
    if (sessionEndingRef.current) {
      pushDebug('skip silence (session ending)');
      return;
    }
    const now = Date.now();
    if (now - lastSilenceSentAtRef.current < 1500) {
      pushDebug('skip silence (debounced)');
      return;
    }
    lastSilenceSentAtRef.current = now;
    pushDebug('send -> silence');
    wsSend('silence', {});
  }, [wsSend, pushDebug]);


  // ── Stop recording ─────────────────────────────────────────
  const _stopRecording = useCallback((reason = 'manual') => {
    console.log(`[zen-meet] _stopRecording reason=${reason} blazeWsState=${blazeSttWsRef.current?.readyState} pcmReady=${blazePcmReadyRef.current}`);
    pushDebug(`stopRecording reason=${reason}`);
    // Stop Blaze PCM sending — nodes stay connected so onaudioprocess continues for VAD on next utterance
    blazePcmReadyRef.current = false;
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    if (silenceTimerRef.current) { clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
    if (recordingTimeoutRef.current) { clearTimeout(recordingTimeoutRef.current); recordingTimeoutRef.current = null; }

    const mr = mediaRecorderRef.current;
    if (!mr || mr.state !== 'recording') {
      setIsListening(false);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
      return;
    }

    const duration = answerStartRef.current ? (Date.now() - answerStartRef.current) / 1000 : 0;
    mr.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.onloadend = async () => {
        if (sessionEndingRef.current) {
          streamRef.current?.getTracks().forEach(t => t.stop());
          streamRef.current = null;
          mediaRecorderRef.current = null;
          chunksRef.current = [];
          setIsListening(false);
          return;
        }
        const rawBase64 = reader.result.split(',')[1];
        streamRef.current?.getTracks().forEach(t => t.stop());
        streamRef.current = null;
        mediaRecorderRef.current = null;
        chunksRef.current = [];
        setIsListening(false);
        const forceSilence = reason === 'mic_toggled_off' || reason === 'no_speech_timeout';
        if (!forceSilence && rawBase64 && duration > 1 && hasVoiceRef.current) {
          // Wait for Blaze to flush its buffer and send the final segment's transcript.
          // blazeStopPendingRef prevents startRecording from clearing blazeFinalTextRef
          // during this wait (race: TTS finishes → new VAD fires before 900ms elapses).
          blazeStopPendingRef.current = true;
          await new Promise(r => setTimeout(r, 600));
          let spokenText = blazeFinalTextRef.current.trim();
          blazeFinalTextRef.current = '';
          blazeStopPendingRef.current = false;
          if (!spokenText) spokenText = await transcribeMeetAudio(rawBase64, sessionLanguage);
          if (isSttHallucination(spokenText)) {
            pushDebug('stt hallucination filtered');
            sendSilenceSafe();
            return;
          }
          if (!spokenText) {
            pushDebug('stt empty -> silence');
            sendSilenceSafe();
            return;
          }
          pushDebug(`send -> answer (dur=${duration.toFixed(2)}s)`);
          setLiveCaption('');
          setTranscript(t => [...t, {
            agent: { id: 'user', name: 'Bạn', role: 'Ứng viên', color: '#1a4a6e', avatarIndex: -1 },
            text: spokenText,
            isUser: true,
            ts: tsNow(),
          }]);
          setTranscriptKey(k => k + 1);
          wsSend('answer', {
            question_id: currentQuestionIdRef.current || '',
            text: spokenText,
            audio: rawBase64,
            duration,
          });
        } else {
          setLiveCaption('');
          pushDebug(`recording treated as silence (dur=${duration.toFixed(2)}s voice=${hasVoiceRef.current} reason=${reason})`);
          sendSilenceSafe();
        }
      };
      reader.readAsDataURL(blob);
    };
    try { mr.stop(); } catch { /* already stopped */ }
  }, [wsSend, sendSilenceSafe, pushDebug, sessionLanguage]);

  // ── Voice Activity Detection ─────────────────────────────────
  const _startVAD = useCallback((stream) => {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContextCtor();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.75;
    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const MIN_SPEECH_RMS = 0.03;
    const MIN_VOICE_FRAMES = 3;
    const NOISE_FLOOR_ALPHA = 0.94;
    const NOISE_FLOOR_MARGIN = 2.1;
    const TEMP_PAUSE_MS = 1200;
    const HARD_STOP_SILENCE_MS = 1800;
    const NO_SPEECH_TIMEOUT_MS = 12000;
    let noiseFloor = 0.012;
    let voiceFrames = 0;

    let stopRequested = false;

    // Override stopRecording to also signal VAD to stop
    const stopThisRecording = (reason = 'manual') => {
      stopRequested = true;
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
      _stopRecording(reason);
    };
    stopRecordingRef.current = stopThisRecording;

    const check = () => {
      if (stopRequested) return;
      if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') return;

      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (let i = 0; i < samples.length; i++) {
        const n = (samples[i] - 128) / 128;
        sum += n * n;
      }
      const rms = Math.sqrt(sum / samples.length);
      const elapsedMs = answerStartRef.current ? (Date.now() - answerStartRef.current) : 0;
      const adaptiveThreshold = Math.max(MIN_SPEECH_RMS, noiseFloor * NOISE_FLOOR_MARGIN);

      if (rms >= adaptiveThreshold) {
        lastVoiceRef.current = Date.now();
        voiceFrames += 1;
        if (voiceFrames >= MIN_VOICE_FRAMES) {
          hasVoiceRef.current = true;
        }
      } else {
        voiceFrames = 0;
        noiseFloor = noiseFloor * NOISE_FLOOR_ALPHA + rms * (1 - NOISE_FLOOR_ALPHA);
      }

      if (!hasVoiceRef.current && elapsedMs >= NO_SPEECH_TIMEOUT_MS) {
        stopThisRecording('no_speech_timeout');
        return;
      }

      // Stop if silence gap exceeded
      const silenceMs = Date.now() - (lastVoiceRef.current || Date.now());
      if (hasVoiceRef.current && silenceMs >= TEMP_PAUSE_MS) {
        // pause soft - keep recording for natural speaking pauses
      }
      if (hasVoiceRef.current && silenceMs >= HARD_STOP_SILENCE_MS && mediaRecorderRef.current?.state === 'recording') {
        stopThisRecording('silence_gap');
        return;
      }

      rafRef.current = requestAnimationFrame(check);
    };

    rafRef.current = requestAnimationFrame(check);
  }, [_stopRecording]);

  // ── Start recording ───────────────────────────────────────────
  const startRecording = useCallback(async () => {
    try {
      if (sessionEndingRef.current) {
        pushDebug('skip startRecording (session ending)');
        return;
      }
      if (!hasMicRef.current) {
        pushDebug('skip startRecording (mic is off)');
        sendSilenceSafe();
        return;
      }
      pushDebug('startRecording');
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 48000,
          latency: 0,
        },
        video: false,
      });
      if (sessionEndingRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      setMicPermission('granted');
      streamRef.current = stream;

      chunksRef.current = [];
      answerStartRef.current = Date.now();
      hasVoiceRef.current = false;
      if (!blazeStopPendingRef.current) blazeFinalTextRef.current = '';

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus' : 'audio/webm';
      const mr = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.start(250);
      setIsListening(true);
      lastVoiceRef.current = Date.now();
      stopRecordingRef.current = _stopRecording;
      _startVAD(stream);

      // ── Blaze live STT: real-time partial captions ──
      // Strategy: connect audio nodes immediately so onaudioprocess fires, but only open the
      // Blaze WS and send PCM when speech is detected (rms > threshold). This prevents Blaze
      // from receiving silence at the start and closing the connection immediately.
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
        const SPEECH_THRESHOLD = 0.01; // rms below this = silence, don't send to Blaze
        let chunkCount = 0;
        let wsOpening = false;
        const pcmStartTime = Date.now();

        const openBlazeWs = () => {
          const existing = blazeSttWsRef.current;
          if (existing && existing.readyState === WebSocket.OPEN) {
            // Reuse open WS from previous sentence — just re-enable sending
            if (!blazePcmReadyRef.current) {
              blazePcmReadyRef.current = true;
              console.log('[zen-meet] blaze-stt reusing open WS');
            }
            return;
          }
          if (existing && existing.readyState === WebSocket.CONNECTING) return;
          if (wsOpening) return;
          wsOpening = true;

          const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
          const blazeWs = new WebSocket(`${proto}//${window.location.host}/ws/stt`);
          blazeWs.binaryType = 'arraybuffer';
          blazeSttWsRef.current = blazeWs;
          console.log('[zen-meet] blaze-stt ws creating (speech detected)');

          blazeWs.onopen = () => console.log('[zen-meet] blaze-stt ws OPEN');
          blazeWs.onmessage = (e) => {
            try {
              const d = JSON.parse(e.data);
              console.log('[zen-meet] blaze-stt msg:', d.type, d.text?.slice(0, 60));
              if (d.type === 'ready') {
                blazePcmReadyRef.current = true;
                console.log('[zen-meet] blaze-stt ready, streaming PCM');
              } else if (d.type === 'partial') {
                setLiveCaption(d.text || '');
              } else if (d.type === 'final') {
                setLiveCaption(d.text || '');
                if (d.text) blazeFinalTextRef.current = (blazeFinalTextRef.current + ' ' + d.text).trim();
              }
            } catch (parseErr) { console.warn('[zen-meet] blaze-stt parse error:', parseErr); }
          };
          blazeWs.onerror = (err) => console.warn('[zen-meet] blaze-stt ws error', err);
          blazeWs.onclose = (ev) => {
            const duration = Date.now() - pcmStartTime;
            console.log(`[zen-meet] blaze-stt CLOSED code:${ev.code} chunks:${chunkCount} duration:${duration}ms`);
            blazePcmReadyRef.current = false;
            wsOpening = false;
            // Auto-reconnect unless session is ending.
            if (!sessionEndingRef.current) {
              setTimeout(openBlazeWs, 300);
            }
          };
        };

        pcmNode.onaudioprocess = (ev) => {
          const f32 = ev.inputBuffer.getChannelData(0);
          let rmsSum = 0; for (let i = 0; i < f32.length; i++) rmsSum += f32[i] * f32[i];
          const rms = Math.sqrt(rmsSum / f32.length);

          // Send ALL audio to Blaze (including silence) — Blaze has its own VAD.
          // This prevents Blaze from closing the connection due to audio gaps.
          if (blazePcmReadyRef.current && blazeSttWsRef.current?.readyState === WebSocket.OPEN) {
            chunkCount++;
            if (chunkCount <= 3 || chunkCount % 50 === 0) {
              console.log(`[zen-meet] blaze-stt chunk #${chunkCount} rms=${rms.toFixed(4)} elapsed=${Date.now()-pcmStartTime}ms`);
            }
            const len = Math.floor(f32.length / sampleRatio);
            const down = new Float32Array(len);
            for (let i = 0; i < len; i++) {
              const s = i * sampleRatio;
              const lo = Math.floor(s);
              down[i] = f32[lo] * (1 - (s - lo)) + f32[Math.min(lo + 1, f32.length - 1)] * (s - lo);
            }
            const int16 = new Int16Array(len);
            for (let i = 0; i < len; i++) {
              int16[i] = Math.max(-32768, Math.min(32767, Math.round(down[i] * 32767)));
            }
            blazeSttWsRef.current.send(int16.buffer);
          }

          if (rms < SPEECH_THRESHOLD) return; // below threshold — skip VAD tracking
          // Speech detected — ensure WS is open (in case it hasn't been opened yet)
          if (!blazeSttWsRef.current || blazeSttWsRef.current.readyState > WebSocket.OPEN) {
            openBlazeWs();
          }
        };

        // Connect graph immediately so onaudioprocess fires
        pcmSrc.connect(pcmNode);
        pcmNode.connect(pcmCtx.destination);
        // Pre-connect Blaze WS now (don't wait for first speech detection).
        openBlazeWs();
        console.log('[zen-meet] blaze-stt streaming active, sampleRate:', pcmCtx.sampleRate);
      } catch (blazeErr) {
        console.warn('[zen-meet] blaze live stt setup error', blazeErr);
      }
    } catch (e) {
      console.error('[zen-meet] mic error', e);
      setMicPermission('denied');
      setError(getMicErrorMessage(e));
      setIsListening(false);
      pushDebug(`mic error: ${e?.name || 'unknown'}`);
    }
  }, [_startVAD, getMicErrorMessage, _stopRecording, sendSilenceSafe, pushDebug]);

  const scheduleListening = useCallback((agent, waitMs = 3500) => {
    if (sessionEndingRef.current) return;
    if (listeningTimerRef.current) {
      clearTimeout(listeningTimerRef.current);
      listeningTimerRef.current = null;
    }
    listeningTimerRef.current = setTimeout(() => {
      if (sessionEndingRef.current) {
        listeningTimerRef.current = null;
        return;
      }
      pushDebug(`agent done speaking -> listening (wait=${waitMs}ms)`);
      setAgentStates(prev => ({
        ...prev,
        [agent.id]: { state: 'listening', speaking: false },
      }));
      setActiveAgentId(null);
      if (hasMicRef.current) {
        startRecording();
      } else {
        // Mic is disabled by user: do not hang in listening state.
        setIsListening(false);
        sendSilenceSafe();
      }
      listeningTimerRef.current = null;
    }, Math.max(300, waitMs));
  }, [startRecording, sendSilenceSafe, pushDebug]);

  // ── Toggle mic/video ─────────────────────────────────────────
  const toggleMic = useCallback(() => {
    pushDebug(`toggleMic -> ${hasMic ? 'off' : 'on'}`);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => {
        if (t.kind === 'audio') t.enabled = !t.enabled;
      });
    }
    if (hasMic) {
      if (stopRecordingRef.current) {
        stopRecordingRef.current('mic_toggled_off');
      } else {
        // User explicitly turned mic off during a question: treat as silence turn.
        setIsListening(false);
        sendSilenceSafe();
      }
    }
    setHasMic(m => !m);
  }, [hasMic, sendSilenceSafe, pushDebug]);

  useEffect(() => {
    if (!navigator?.permissions?.query) return;
    let permissionStatus = null;
    navigator.permissions.query({ name: 'microphone' }).then((status) => {
      permissionStatus = status;
      setMicPermission(status.state || 'unknown');
      status.onchange = () => setMicPermission(status.state || 'unknown');
    }).catch(() => {});
    return () => {
      if (permissionStatus) permissionStatus.onchange = null;
    };
  }, []);

  const toggleVideo = useCallback(() => {
    setHasVideo(v => !v);
  }, []);

  // ── End interview ─────────────────────────────────────────────
  const handleEnd = useCallback(async () => {
    if (ended) return;
    sessionEndingRef.current = true;
    if (listeningTimerRef.current) {
      clearTimeout(listeningTimerRef.current);
      listeningTimerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recordingTimeoutRef.current) {
      clearTimeout(recordingTimeoutRef.current);
      recordingTimeoutRef.current = null;
    }
    stopMeetAudio();
    abortPendingTts();
    ttsQueueRef.current = Promise.resolve();
    setHasMic(false);
    hasMicRef.current = false;
    setHasVideo(false);
    setIsListening(false);
    setActiveAgentId(null);
    setAgentStates(Object.fromEntries(agents.map(a => [a.id, { state: 'idle', speaking: false }])));
    if (mediaRecorderRef.current) {
      try {
        mediaRecorderRef.current.onstop = null;
        if (mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore recorder shutdown errors
      }
      mediaRecorderRef.current = null;
    }
    chunksRef.current = [];
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    wsSend('end_session', {});
    setEnded(true);
    // Navigate to Zen report page
    setTimeout(() => navigate(`/zen-interview/report?sessionId=${sessionId}`), 2000);
  }, [ended, wsSend, sessionId, navigate, abortPendingTts, agents]);

  // ── Transcript auto-scroll ───────────────────────────────────
  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript, transcriptKey]);

  // ── Timer ────────────────────────────────────────────────────
  useEffect(() => {
    if (ended) return;
    const t = setInterval(() => {
      setElapsedSec(s => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [ended]);

  useEffect(() => {
    window.addEventListener('pointerdown', unlockAudioContext, { passive: true });
    window.addEventListener('keydown', unlockAudioContext);
    return () => {
      window.removeEventListener('pointerdown', unlockAudioContext);
      window.removeEventListener('keydown', unlockAudioContext);
    };
  }, [unlockAudioContext]);

  // ── Connect WS & set up listeners ─────────────────────────
  useEffect(() => {
    if (!sessionId) return;

    sessionEndingRef.current = false;
    stopMeetAudio();
    console.log('[zen-meet] session init', sessionId);
    getSession(sessionId)
      .then((session) => {
        const nextLanguage = session?.language;
        if (['vi', 'en', 'zh'].includes(nextLanguage)) setSessionLanguage(nextLanguage);
      })
      .catch(e => setError(e.message))
      .finally(() => setSessionReady(true));

    const cleanup = [];

    // ready: initial greeting + first question
    cleanup.push(wsOn('ready', async (rawPayload) => {
      const payload = normalizeMeetPayload(rawPayload, agents);
      pushDebug('recv <- ready');
      const agent = agents.find(a => a.id === payload.agent_id) || agents[0];
      if (payload.question?.text) {
        lastQuestionMetaRef.current = {
          key: normalizeQuestionText(payload.question.text),
          questionId: payload.question.question_id || '',
        };
        setCurrentQuestionId(payload.question.question_id || '');
        setCurrentQuestionAgent(agent);
        setTranscript(t => [...t, { agent, text: payload.question.text, isUser: false, ts: tsNow() }]);
        setTranscriptKey(k => k + 1);
      }
      if (payload.greeting) {
        setTranscript(t => [...t, { agent, text: payload.greeting, isUser: false, ts: tsNow() }]);
        setTranscriptKey(k => k + 1);
      }
      await enqueueSpeech(payload, agent);
      if (!payload.question?.text) {
        return;
      }
      scheduleListening(agent, 1200);
    }));

    // question: agent asks next question
    cleanup.push(wsOn('question', async (rawPayload) => {
      const payload = normalizeMeetPayload(rawPayload, agents);
      pushDebug('recv <- question');
      const agent = agents.find(a => a.id === payload.agent_id) || agents[0];
      const nextQuestionId = payload.question_id || '';
      const nextText = payload.text || '';
      const nextKey = normalizeQuestionText(nextText);
      const prev = lastQuestionMetaRef.current;
      if (
        nextKey
        && prev.key
        && nextKey === prev.key
        && prev.questionId
        && nextQuestionId
        && prev.questionId !== nextQuestionId
      ) {
        pushDebug('skip duplicate question text (new question_id)');
        return;
      }
      lastQuestionMetaRef.current = { key: nextKey, questionId: nextQuestionId };
      setCurrentQuestionId(payload.question_id || '');
      setCurrentQuestionAgent(agent);
      setTranscript(t => [...t, { agent, text: nextText, isUser: false, ts: tsNow() }]);
      setTranscriptKey(k => k + 1);

      await enqueueSpeech(payload, agent);
      scheduleListening(agent, 1200);
    }));

    // agent_speaking: agent is TTS-speaking
    cleanup.push(wsOn('agent_speaking', (payload) => {
      pushDebug(`recv <- agent_speaking(${payload.speaking ? 'on' : 'off'})`);
      const agent = agents.find(a => a.id === payload.agent_id) || agents[0];
      setActiveAgentId(payload.speaking ? agent.id : null);
      setAgentStates(prev => ({
        ...prev,
        [agent.id]: { state: payload.speaking ? 'speaking' : 'idle', speaking: payload.speaking },
      }));
    }));

    // backchannel: agent reacts
    cleanup.push(wsOn('backchannel', async (rawPayload) => {
      const payload = normalizeMeetPayload(rawPayload, agents);
      pushDebug('recv <- backchannel');
      const agent = agents.find(a => a.id === payload.agent_id) || agents[0];
      if (payload.message) {
        setTranscript(t => [...t, { agent, text: payload.message, isUser: false, ts: tsNow() }]);
        setTranscriptKey(k => k + 1);
        await enqueueSpeech(payload, agent);
      }
    }));

    // answer_scored: score received
    cleanup.push(wsOn('answer_scored', () => {
      // Meet mode should not show per-turn scoring in UI.
      pushDebug('recv <- answer_scored (ignored)');
    }));

    // phase_advance: new phase
    cleanup.push(wsOn('phase_advance', (payload) => {
      pushDebug(`recv <- phase_advance(${payload.to_phase || payload.from_phase || 'unknown'})`);
      setPhase(payload.to_phase || payload.from_phase);
    }));

    // wrapup: final message
    cleanup.push(wsOn('wrapup', async (rawPayload) => {
      const payload = normalizeMeetPayload(rawPayload, agents);
      pushDebug('recv <- wrapup');
      const agent = agents.find(a => a.id === payload.agent_id) || agents[0];
      setTranscript(t => [...t, { agent, text: payload.message || '', isUser: false, ts: tsNow() }]);
      setTranscriptKey(k => k + 1);
      await enqueueSpeech(payload, agent);
    }));

    // end: interview done
    cleanup.push(wsOn('end', () => {
      pushDebug('recv <- end');
      sessionEndingRef.current = true;
      abortPendingTts();
      stopMeetAudio();
      if (listeningTimerRef.current) {
        clearTimeout(listeningTimerRef.current);
        listeningTimerRef.current = null;
      }
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      if (recordingTimeoutRef.current) {
        clearTimeout(recordingTimeoutRef.current);
        recordingTimeoutRef.current = null;
      }
      if (mediaRecorderRef.current) {
        try {
          mediaRecorderRef.current.onstop = null;
          if (mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        } catch {
          // ignore recorder shutdown errors
        }
        mediaRecorderRef.current = null;
      }
      chunksRef.current = [];
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      setEnded(true);
      setHasMic(false);
      hasMicRef.current = false;
      setHasVideo(false);
      setIsListening(false);
      setActiveAgentId(null);
      setAgentStates(Object.fromEntries(agents.map(a => [a.id, { state: 'idle', speaking: false }])));
      // Navigate to Zen report page
      setTimeout(() => navigate(`/zen-interview/report?sessionId=${sessionId}`), 3000);
    }));

    // error
    cleanup.push(wsOn('error', (payload) => {
      pushDebug(`recv <- error(${payload.message || 'unknown'})`);
      setError(payload.message || 'Lỗi kết nối');
    }));

    // Attach listeners first so initial server events are not dropped.
    console.log('[zen-meet] ws connect');
    const connectTimer = setTimeout(() => {
      wsConnect();
    }, 50);

    return () => {
      sessionEndingRef.current = true;
      clearTimeout(connectTimer);
      cleanup.forEach(fn => fn());
      if (listeningTimerRef.current) {
        clearTimeout(listeningTimerRef.current);
        listeningTimerRef.current = null;
      }
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      if (recordingTimeoutRef.current) {
        clearTimeout(recordingTimeoutRef.current);
        recordingTimeoutRef.current = null;
      }
      if (mediaRecorderRef.current) {
        try {
          mediaRecorderRef.current.onstop = null;
          if (mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        } catch {
          // ignore recorder shutdown errors
        }
        mediaRecorderRef.current = null;
      }
      chunksRef.current = [];
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      stopMeetAudio();
      abortPendingTts();
      ttsQueueRef.current = Promise.resolve();
      // Full Blaze STT teardown on session end
      blazePcmReadyRef.current = false;
      if (blazeSttSrcRef.current) { try { blazeSttSrcRef.current.disconnect(); } catch {} blazeSttSrcRef.current = null; }
      if (blazeSttNodeRef.current) { try { blazeSttNodeRef.current.disconnect(); } catch {} blazeSttNodeRef.current = null; }
      if (blazeSttCtxRef.current) { try { blazeSttCtxRef.current.close(); } catch {} blazeSttCtxRef.current = null; }
      if (blazeSttWsRef.current) { try { blazeSttWsRef.current.close(); } catch {} blazeSttWsRef.current = null; }
    };
  }, [sessionId, enqueueSpeech, scheduleListening, pushDebug, navigate, wsOn, wsConnect, abortPendingTts, agents]);

  useEffect(() => {
    if (!sessionReady || ended || wsConnected) return undefined;
    const reconnectTimer = setTimeout(() => {
      console.log('[zen-meet] ws reconnect attempt');
      wsConnect();
    }, 1500);
    return () => clearTimeout(reconnectTimer);
  }, [sessionReady, ended, wsConnected, wsConnect]);

  const activeSpeaker = useMemo(() => {
    const explicit = agents.find((a) => a.id === activeAgentId);
    if (explicit) return explicit;
    const speaking = agents.find((a) => (agentStates[a.id] || {}).speaking);
    if (speaking) return speaking;
    if (currentQuestionAgent?.id) {
      const byCurrent = agents.find((a) => a.id === currentQuestionAgent.id);
      if (byCurrent) return byCurrent;
    }
    return agents[0];
  }, [activeAgentId, agentStates, currentQuestionAgent, agents]);

  if (!sessionReady) {
    return (
      <div style={{
        height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#f8fafc', color: '#0f172a',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div className="loading-spinner" style={{ margin: '0 auto 16px' }} />
          <div>Đang khởi tạo cuộc họp...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      height: '100%',
      background: 'linear-gradient(180deg, #f8fafc 0%, #eef4ff 100%)',
      color: '#0f172a',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      {/* ── MAIN CONTENT ─────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', padding: '12px 16px', gap: 12, minHeight: 0 }}>

        {/* ── LEFT: Meet Stage + Filmstrip ────────────────────── */}
        <div style={{ flex: 1, display: 'flex', minWidth: 0 }}>
          <div style={{
            flex: 1,
            background: '#ffffff',
            borderRadius: 16,
            border: '1px solid #dbe3ef',
            boxShadow: '0 18px 44px rgba(15,23,42,0.08)',
            overflow: 'hidden',
            minHeight: 180,
            position: 'relative',
          }}>
            <SelfView hasVideo={hasVideo} active={!ended} />

            {/* Listening indicator + live caption */}
            {isListening && (
              <div style={{
                position: 'absolute',
                bottom: 12,
                left: 12,
                right: 220,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                background: 'rgba(255,255,255,0.92)',
                borderRadius: 10,
                border: '1px solid #fecaca',
                backdropFilter: 'blur(8px)',
                minHeight: 36,
              }}>
                <div style={{
                  flexShrink: 0,
                  width: 8, height: 8, borderRadius: '50%', background: '#ef4444',
                  animation: 'pulse 1s infinite',
                }} />
                <span style={{
                  fontSize: 13,
                  color: liveCaption ? '#0f172a' : '#64748b',
                  fontStyle: liveCaption ? 'normal' : 'italic',
                  lineHeight: 1.4,
                  wordBreak: 'break-word',
                }}>
                  {liveCaption || 'Đang nghe câu trả lời của bạn...'}
                </span>
              </div>
            )}

            {/* Active speaker tile */}
            <div style={{
              position: 'absolute',
              right: 12,
              bottom: 12,
              width: 196,
              display: 'flex',
              zIndex: 6,
            }}>
              {(() => {
                const agent = activeSpeaker;
                const agentState = agentStates[agent.id] || { state: 'idle', speaking: false };
                const isSpeaking = activeAgentId === agent.id || agentState.speaking;
                return (
                  <div key={agent.id} style={{
                    height: 102,
                    width: '100%',
                    borderRadius: 12,
                    background: isSpeaking
                      ? `linear-gradient(145deg, ${agent.color}24, #ffffff)`
                      : 'linear-gradient(145deg, #ffffff, #f8fafc)',
                    border: isSpeaking
                      ? `2px solid ${agent.color}`
                      : '1px solid #dbe3ef',
                    boxShadow: isSpeaking
                      ? `0 14px 32px ${agent.color}32`
                      : '0 8px 22px rgba(15,23,42,0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    position: 'relative',
                    overflow: 'hidden',
                    transform: isSpeaking ? 'translateY(-2px) scale(1.01)' : 'translateY(0) scale(1)',
                    transition: 'all 0.2s ease',
                  }}>
                    {isSpeaking && (
                      <>
                        <div style={{
                          position: 'absolute',
                          width: 52,
                          height: 52,
                          left: 12,
                          top: 24,
                          borderRadius: '50%',
                          border: `2px solid ${agent.color}`,
                          animation: 'meet-ripple 1.8s linear infinite',
                        }} />
                        <div style={{
                          position: 'absolute',
                          width: 52,
                          height: 52,
                          left: 12,
                          top: 24,
                          borderRadius: '50%',
                          border: `2px solid ${agent.color}cc`,
                          animation: 'meet-ripple 1.8s linear 0.6s infinite',
                        }} />
                      </>
                    )}
                    <div style={{
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      background: `linear-gradient(135deg, ${agent.color}, #a5b4fc)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                      fontWeight: 700,
                      color: 'white',
                      position: 'relative',
                      zIndex: 2,
                    }}>
                      {agent.name.charAt(0)}
                    </div>
                    <div style={{ minWidth: 0, position: 'relative', zIndex: 2 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
                        {agent.name}
                      </div>
                      <div style={{ fontSize: 10, color: '#64748b', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {agent.role}
                      </div>
                      <div style={{
                        marginTop: 4,
                        fontSize: 10,
                        color: isSpeaking ? '#047857' : '#64748b',
                        fontFamily: 'monospace',
                      }}>
                        {isSpeaking ? 'ĐANG NÓI' : agentState.state === 'listening' ? 'ĐANG NGHE' : 'SẴN SÀNG'}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        {/* ── RIGHT: Transcript panel ─────────────────────────── */}
        <div style={{
          width: 340,
          flexShrink: 0,
          background: '#ffffff',
          borderRadius: 16,
          border: '1px solid #dbe3ef',
          boxShadow: '0 18px 44px rgba(15,23,42,0.08)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}>
          {/* Header */}
          <div style={{
            padding: '14px 16px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>Diễn biến</span>
            <div style={{
              fontSize: 10, padding: '2px 8px', borderRadius: 20,
              background: ended ? '#10b98120' : '#1a4a6e20',
              color: ended ? '#047857' : '#4f46e5',
              fontFamily: 'monospace',
            }}>
              {ended ? 'KẾT THÚC' : 'ĐANG DIỄN RA'}
            </div>
          </div>

          {/* Transcript bubbles */}
          <div
            ref={transcriptRef}
            style={{
              flex: 1, overflowY: 'auto',
              padding: '12px 16px',
              scrollBehavior: 'smooth',
            }}
          >
            {transcript.length === 0 && (
              <div style={{
                textAlign: 'center', color: '#94a3b8',
                fontSize: 12, marginTop: 40,
              }}>
                Cuộc phỏng vấn sắp bắt đầu...
              </div>
            )}
            {transcript.map((item, i) => (
              <Bubble
                key={`${i}-${transcriptKey}`}
                agent={item.agent}
                text={item.text}
                isUser={item.isUser}
                timestamp={item.ts}
              />
            ))}
          </div>

          {/* Score summary */}
          <div style={{
            padding: '12px 16px',
            borderTop: '1px solid #e2e8f0',
            background: '#f8fafc',
          }}>
            <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8, fontFamily: 'monospace' }}>
              PHỎNG VẤN · {PHASES_META.find(p => p.id === phase)?.label || phase}
            </div>
            <div style={{ fontSize: 12, color: '#475569' }}>
              Thời gian: <strong style={{ color: '#0f172a' }}>{fmt(elapsedSec)}</strong>
            </div>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
              Câu hỏi: <strong style={{ color: '#0f172a' }}>{transcript.filter(t => !t.isUser && t.agent?.id !== 'system').length}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ── People Panel (toggle like Google Meet) ───────────────── */}
      {showPeoplePanel && (
        <div style={{
          position: 'fixed',
          right: 24,
          bottom: 96,
          width: 300,
          maxHeight: 420,
          background: 'rgba(255,255,255,0.96)',
          border: '1px solid #dbe3ef',
          borderRadius: 14,
          boxShadow: '0 18px 45px rgba(15,23,42,0.18)',
          backdropFilter: 'blur(10px)',
          overflow: 'hidden',
          zIndex: 50,
        }}>
          <div style={{
            padding: '12px 14px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={15} color="#4f46e5" />
              <span style={{ fontSize: 13, fontWeight: 700 }}>Người trong phòng</span>
            </div>
            <span style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
              {agents.length + 1} người
            </span>
          </div>
          <div style={{ maxHeight: 360, overflowY: 'auto', padding: 10 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 10px',
              borderRadius: 10,
              background: '#f8fafc',
              marginBottom: 8,
            }}>
              <div style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #60a5fa, #4f46e5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
              }}>
                B
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600 }}>Bạn (Ứng viên)</div>
                <div style={{ fontSize: 10, color: '#64748b' }}>{hasMic ? 'Mic bật' : 'Mic tắt'}</div>
              </div>
            </div>
            {agents.map((agent) => {
              const state = agentStates[agent.id] || { state: 'idle', speaking: false };
              const isSpeaking = activeAgentId === agent.id || state.speaking;
              return (
                <div key={agent.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: isSpeaking ? `${agent.color}14` : '#f8fafc',
                  border: isSpeaking ? `1px solid ${agent.color}88` : '1px solid transparent',
                  marginBottom: 8,
                }}>
                  <div style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: `linear-gradient(135deg, ${agent.color}, #a5b4fc)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                  }}>
                    {agent.name.charAt(0)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {agent.name}
                    </div>
                    <div style={{ fontSize: 10, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {isSpeaking ? 'Đang nói' : state.state === 'listening' ? 'Đang nghe' : 'Sẵn sàng'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── BOTTOM CONTROLS (Google Meet style) ─────────────── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        padding: '12px 20px 20px',
        flexShrink: 0,
      }}>
        {/* Mic */}
        <button
          onClick={toggleMic}
          style={{
            width: 48, height: 48, borderRadius: '50%',
            background: hasMic ? '#ffffff' : '#ef4444',
            border: hasMic ? '1px solid #dbe3ef' : 'none', cursor: 'pointer',
            boxShadow: '0 8px 18px rgba(15,23,42,0.10)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.2s',
          }}
          title={hasMic ? 'Tắt mic' : 'Bật mic'}
        >
          {hasMic ? <Mic size={20} color="#0f172a" /> : <MicOff size={20} color="white" />}
        </button>

        {/* Video */}
        <button
          onClick={toggleVideo}
          style={{
            width: 48, height: 48, borderRadius: '50%',
            background: hasVideo ? '#ffffff' : '#ef4444',
            border: hasVideo ? '1px solid #dbe3ef' : 'none', cursor: 'pointer',
            boxShadow: '0 8px 18px rgba(15,23,42,0.10)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.2s',
          }}
          title={hasVideo ? 'Tắt camera' : 'Bật camera'}
        >
          {hasVideo ? <Video size={20} color="#0f172a" /> : <VideoOff size={20} color="white" />}
        </button>

        {/* People panel toggle */}
        <button
          onClick={() => setShowPeoplePanel(v => !v)}
          style={{
            height: 48,
            minWidth: 92,
            borderRadius: 24,
            background: showPeoplePanel ? '#eef2ff' : '#ffffff',
            border: showPeoplePanel ? '1px solid #818cf8' : '1px solid #dbe3ef',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            transition: 'all 0.2s',
            padding: '0 14px',
          }}
          title={showPeoplePanel ? 'Ẩn người trong phòng' : 'Xem người trong phòng'}
        >
          <Users size={16} color="#0f172a" />
          <span style={{ color: '#0f172a', fontSize: 12, fontWeight: 600 }}>Mọi người</span>
          {showPeoplePanel ? <ChevronRight size={14} color="#0f172a" /> : <ChevronLeft size={14} color="#0f172a" />}
        </button>

        {/* End */}
        <button
          onClick={handleEnd}
          style={{
            width: 64, height: 48, borderRadius: 24,
            background: '#ef4444',
            border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 6,
            transition: 'all 0.2s',
            padding: '0 20px',
          }}
        >
          <Phone size={18} color="white" style={{ transform: 'rotate(135deg)' }} />
          <span style={{ color: 'white', fontSize: 13, fontWeight: 600 }}>Rời</span>
        </button>

        <div style={{
          marginLeft: 8,
          fontSize: 11,
          fontFamily: 'monospace',
          color: micPermission === 'granted'
            ? '#10b981'
            : micPermission === 'denied'
              ? '#ef4444'
              : '#64748b',
        }}>
          Mic: {micPermission}
        </div>
      </div>

      {/* ── Error overlay ─────────────────────────────────────── */}
      {error && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }}>
          <div style={{
            background: 'rgba(255,255,255,0.05)', borderRadius: 16,
            padding: 32, textAlign: 'center', maxWidth: 400,
            border: '1px solid rgba(255,255,255,0.1)',
          }}>
            <div style={{ color: '#ef4444', fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
              Lỗi kết nối
            </div>
            <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, marginBottom: 20 }}>
              {error}
            </div>
            <button
              onClick={() => { setError(''); wsConnect(); }}
              style={{
                padding: '10px 24px', borderRadius: 8, background: '#1a4a6e',
                color: 'white', border: 'none', cursor: 'pointer', fontSize: 14,
              }}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}

      {/* ── Ended overlay ─────────────────────────────────────── */}
      {ended && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
          backdropFilter: 'blur(8px)',
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: 80, height: 80, borderRadius: '50%', margin: '0 auto 20px',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              animation: 'pulse 2s infinite',
            }}>
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Kết thúc!</div>
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', marginBottom: 20 }}>
              Đang chuyển đến trang báo cáo...
            </div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace' }}>
              {fmt(elapsedSec)} · {transcript.filter(t => !t.isUser && t.agent?.id !== 'system').length} câu hỏi
            </div>
          </div>
        </div>
      )}

      {/* ── Global styles ─────────────────────────────────────── */}
      <style>{`
        @keyframes meet-pulse {
          0% { opacity: 0.8; transform: scale(1); }
          70% { opacity: 0; transform: scale(1.3); }
          100% { opacity: 0; transform: scale(1.3); }
        }
        @keyframes meet-ripple {
          0% { opacity: 0.78; transform: scale(0.96); }
          70% { opacity: 0.12; }
          100% { opacity: 0; transform: scale(2.1); }
        }
        @keyframes glow-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes breathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.01); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
