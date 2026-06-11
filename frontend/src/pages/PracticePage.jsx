import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Phone,
  Clock,
  Volume2,
  VolumeX,
  SkipForward,
} from 'lucide-react';
import AppShell from '../components/PlainShell';
import { getSession, getToken } from '../services/api';

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';
const WS_BASE = import.meta.env.VITE_WS_URL || `${window.location.origin.replace(/^http/, 'ws')}`;
const ACTIVE_PRACTICE_KEY = 'iai_active_practice_session';

// ── Agent definition for Practice Mode ────────────────────────────────
const PRACTICE_AGENT = {
  id: 'ai_practice',
  name: 'AI Coach',
  role: 'Interview Coach',
  color: '#1a4a6e',
};

// ── Helper function (must be defined before use) ─────────────────────
function formatTimestamp() {
  return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function normalizeQuestionKey(text) {
  return String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

// ── Audio helpers ────────────────────────────────────────────────────
let practiceAudioCtx = null;
const practiceAudioSources = new Set();

function getPracticeAudioCtx() {
  if (!practiceAudioCtx) {
    practiceAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return practiceAudioCtx;
}

function stopPracticeAudio() {
  for (const source of Array.from(practiceAudioSources)) {
    try {
      source.stop(0);
    } catch {
      // Source may already be stopped.
    }
  }
  practiceAudioSources.clear();
  if (practiceAudioCtx?.state === 'running') {
    practiceAudioCtx.suspend().catch(() => {});
  }
}

async function playBase64Audio(base64Audio) {
  if (!base64Audio) return 0;
  try {
    const wavBytes = Uint8Array.from(atob(base64Audio), (c) => c.charCodeAt(0));
    const audioCtx = getPracticeAudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
    const arrayBuffer = wavBytes.buffer.slice(wavBytes.byteOffset, wavBytes.byteOffset + wavBytes.byteLength);
    const buffer = await audioCtx.decodeAudioData(arrayBuffer);
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);
    const duration = buffer.duration || 0;
    practiceAudioSources.add(source);
    await new Promise((resolve) => {
      source.onended = () => {
        practiceAudioSources.delete(source);
        resolve();
      };
      source.start(0);
    });
    return duration;
  } catch (e) {
    console.warn('[practice] audio play error', e);
    return 0;
  }
}

async function synthesizeSpeechBase64(text) {
  if (!text || !text.trim()) return '';
  try {
    const res = await fetch(`${API_BASE}/tts/speak`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return '';
    const data = await res.json();
    return data?.audio_base64 || '';
  } catch (e) {
    console.warn('[practice] tts synth error', e);
    return '';
  }
}

// ── Speech-to-Text helper (using STT Groq Service) ─────────────────────
const STT_API_URL = import.meta.env.VITE_STT_API_URL || '/api/v1/stt';
const STT_TARGET_SAMPLE_RATE = 16000;
const STT_HIGH_PASS_HZ = 120;
const STT_LOW_PASS_HZ = 7600;
const STT_NOISE_GATE_DB = -46;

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

  return new Blob([buffer], { type: 'audio/wav' });
}

async function preprocessAudioForSTT(base64Audio) {
  const bytes = decodeBase64ToBytes(base64Audio);
  const inputBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const audioCtx = getPracticeAudioCtx();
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

async function transcribeAudio(base64Audio) {
  if (!base64Audio) return '';
  try {
    let audioBlob;
    let filename = 'audio.wav';
    try {
      audioBlob = await preprocessAudioForSTT(base64Audio);
    } catch (preErr) {
      console.warn('[practice] stt preprocess fallback raw webm', preErr);
      const bytes = decodeBase64ToBytes(base64Audio);
      audioBlob = new Blob([bytes], { type: 'audio/webm' });
      filename = 'audio.webm';
    }

    const formData = new FormData();
    formData.append('file', audioBlob, filename);
    formData.append('language', 'vi');

    const res = await fetch(`${STT_API_URL}/transcribe`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      console.warn('[practice] stt error:', res.status);
      return '';
    }
    const data = await res.json();
    return data?.text || '';
  } catch (e) {
    console.warn('[practice] stt error', e);
    return '';
  }
}

// ── WebSocket hook ────────────────────────────────────────────────────
function usePracticeWS() {
  const wsRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef({});
  const pendingPayloadsRef = useRef([]);
  const cleanupTokenRef = useRef(0);
  const cleanupTimerRef = useRef(null);

  const flushPending = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    if (!pendingPayloadsRef.current.length) return;
    const queued = [...pendingPayloadsRef.current];
    pendingPayloadsRef.current = [];
    for (const payload of queued) {
      try {
        ws.send(payload);
      } catch (e) {
        console.error('[practice-ws] flush send error', e);
      }
    }
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState <= 1) return;
    console.log('[practice-ws] Connecting to', `${WS_BASE}/ws/practice`);
    const ws = new WebSocket(`${WS_BASE}/ws/practice`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[practice-ws] Connected!');
      setConnected(true);
      flushPending();
    };
    ws.onclose = () => {
      console.log('[practice-ws] Disconnected');
      setConnected(false);
      if (wsRef.current === ws) wsRef.current = null;
    };
    ws.onerror = (e) => console.error('[practice-ws] Error', e);

    ws.onmessage = (msg) => {
      console.log('[practice-ws] Received:', msg.data);
      try {
        const data = JSON.parse(msg.data);
        console.log('[practice-ws] Event:', data.event, 'Listeners:', Object.keys(listenersRef.current));
        const fn = listenersRef.current[data.event];
        if (fn) {
          console.log('[practice-ws] Calling handler for:', data.event);
          fn(data.payload, data);
        } else {
          console.log('[practice-ws] No handler for event:', data.event);
        }
      } catch (e) {
        console.error('[practice-ws] parse', e);
      }
    };
  }, [flushPending]);

  const disconnect = useCallback(() => {
    pendingPayloadsRef.current = [];
    wsRef.current?.close();
  }, []);

  const on = useCallback((eventType, fn) => {
    listenersRef.current[eventType] = fn;
    return () => { delete listenersRef.current[eventType]; };
  }, []);

  const send = useCallback((type, extra = {}) => {
    const payload = JSON.stringify({ type, ...extra });
    console.log('[practice-ws] Sending:', payload);
    const ws = wsRef.current;
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(payload);
      return;
    }
    pendingPayloadsRef.current.push(payload);
    if (!ws || ws.readyState > 1) {
      connect();
    }
  }, [connect]);

  useEffect(() => {
    cleanupTokenRef.current += 1;
    const token = cleanupTokenRef.current;
    if (cleanupTimerRef.current) {
      clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }
    return () => {
      pendingPayloadsRef.current = [];
      listenersRef.current = {};
      cleanupTimerRef.current = setTimeout(() => {
        if (cleanupTokenRef.current !== token) return;
        if (wsRef.current) {
          wsRef.current.close();
          wsRef.current = null;
        }
        cleanupTimerRef.current = null;
      }, 0);
    };
  }, []);

  return { connect, disconnect, connected, on, send };
}

// ── Format time ──────────────────────────────────────────────────────
function fmt(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

// ── Agent Avatar Component ────────────────────────────────────────────
function AgentAvatar({ agent, state, speaking, size = 120 }) {
  const isListening = state === 'listening';

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 8,
    }}>
      <div style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: speaking
          ? `linear-gradient(135deg, ${agent.color}, ${agent.color}88)`
          : agent.color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: speaking
          ? `0 0 30px ${agent.color}66, 0 0 60px ${agent.color}33`
          : 'none',
        transition: 'all 0.3s ease',
        position: 'relative',
      }}>
        {speaking && (
          <div style={{
            position: 'absolute',
            inset: -4,
            borderRadius: '50%',
            border: `3px solid ${agent.color}`,
            animation: 'pulse-ring 1.5s infinite',
          }} />
        )}

        <span style={{
          fontSize: size * 0.35,
          fontWeight: 700,
          color: 'white',
        }}>
          {agent.name.charAt(0)}
        </span>

        {isListening && (
          <div style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: size * 0.25,
            height: size * 0.25,
            borderRadius: '50%',
            background: '#10b981',
            border: '2px solid white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Mic size={size * 0.12} color="white" />
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'white' }}>
          {agent.name}
        </div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace' }}>
          {speaking ? 'ĐANG NÓI' : isListening ? 'ĐANG NGHE' : state.toUpperCase()}
        </div>
      </div>
    </div>
  );
}

// ── Self View Component ───────────────────────────────────────────────
function SelfView({ hasVideo, isListening, active = true }) {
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
        <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>
          <VideoOff size={40} style={{ marginBottom: 8 }} />
          <div style={{ fontSize: 12 }}>Camera off</div>
        </div>
      )}

      {isListening && (
        <div style={{
          position: 'absolute',
          bottom: 48,
          left: 0,
          right: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          padding: '8px 0',
          background: 'rgba(0,0,0,0.6)',
        }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: 6,
                height: 20,
                borderRadius: 3,
                background: '#ef4444',
                animation: `sound-wave 0.8s ease-in-out ${i * 0.15}s infinite`,
              }}
            />
          ))}
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginLeft: 8 }}>
            Đang nghe...
          </span>
        </div>
      )}

      <div style={{
        position: 'absolute',
        bottom: 10,
        left: 10,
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

// ── Chat Bubble Component ──────────────────────────────────────────────
function Bubble({ agent, text, isUser, timestamp, score }) {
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
          width: 28,
          height: 28,
          borderRadius: '50%',
          background: agent.color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 11,
          fontWeight: 700,
          color: 'white',
          flexShrink: 0,
        }}>
          {agent.name.charAt(0)}
        </div>
      )}
      <div style={{ maxWidth: '75%' }}>
        <div style={{
          fontSize: 10,
          color: isUser ? 'rgba(255,255,255,0.5)' : `${agent.color}aa`,
          marginBottom: 2,
          textAlign: isUser ? 'right' : 'left',
          fontFamily: 'monospace',
        }}>
          {isUser ? 'Bạn' : agent.name} · {timestamp}
        </div>
        <div style={{
          padding: '10px 14px',
          borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
          background: isUser
            ? 'linear-gradient(135deg, #1a4a6e, #2d8a9e)'
            : 'rgba(255,255,255,0.08)',
          color: 'rgba(255,255,255,0.95)',
          fontSize: 13,
          lineHeight: 1.5,
          border: isUser ? 'none' : '1px solid rgba(255,255,255,0.1)',
        }}>
          {text}
        </div>
        {score !== undefined && score !== null && (
          <div style={{
            marginTop: 4,
            padding: '4px 8px',
            borderRadius: 8,
            background: score >= 7 ? 'rgba(16, 185, 129, 0.2)' : score >= 5 ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)',
            color: score >= 7 ? '#10b981' : score >= 5 ? '#f59e0b' : '#ef4444',
            fontSize: 11,
            fontWeight: 600,
            textAlign: isUser ? 'right' : 'left',
          }}>
            Điểm: {score.toFixed(1)}/10
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Practice Page ────────────────────────────────────────────────
export default function PracticePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionId: routeSessionId } = useParams();
  const ws = usePracticeWS();
  const preloadedStartConfig = location.state?.startConfig || null;
  const preloadedTakeover = location.state?.takeover || null;

  // Read URL params from iframe (set by PracticeFrame)
  const [searchParams] = useSearchParams();
  const urlTargetRole = searchParams.get('targetRole');
  const urlPathId = searchParams.get('pathId');
  const urlLessonId = searchParams.get('lessonId');
  const urlLang = searchParams.get('lang');
  const urlDiff = searchParams.get('diff');

  // State
  const [phase, setPhase] = useState('setup'); // setup | practicing
  const [config, setConfig] = useState(() => ({
    role: preloadedStartConfig?.role || urlTargetRole || 'Software Engineer',
    industry: preloadedStartConfig?.industry || 'Technology',
    topic: Array.isArray(preloadedStartConfig?.focusTopics)
      ? preloadedStartConfig.focusTopics.join(', ')
      : (urlPathId ? `${urlPathId} / ${urlLessonId || ''}` : ''),
    nQuestions: Number(preloadedStartConfig?.nQuestions) || 5,
    difficulty: preloadedStartConfig?.difficulty || urlDiff || '',
    focusTopics: Array.isArray(preloadedStartConfig?.focusTopics) ? preloadedStartConfig.focusTopics : [],
    focusSkills: Array.isArray(preloadedStartConfig?.focusSkills) ? preloadedStartConfig.focusSkills : [],
  }));

  // Session state
  const sessionIdRef = useRef(null);
  const lastStartPayloadRef = useRef(null);
  // Helper to sync session id from backend
  const _setSessionId = useCallback((id) => {
    sessionIdRef.current = id;
  }, []);
  const [elapsedSec, setElapsedSec] = useState(0);

  const markActivePractice = useCallback((sid) => {
    if (!sid || typeof window === 'undefined') return;
    window.localStorage.setItem(
      ACTIVE_PRACTICE_KEY,
      JSON.stringify({ sessionId: sid, updatedAt: Date.now() }),
    );
  }, []);

  const clearActivePractice = useCallback((sid = null) => {
    if (typeof window === 'undefined') return;
    if (!sid) {
      window.localStorage.removeItem(ACTIVE_PRACTICE_KEY);
      return;
    }
    try {
      const raw = window.localStorage.getItem(ACTIVE_PRACTICE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if ((parsed?.sessionId || '') === sid) {
        window.localStorage.removeItem(ACTIVE_PRACTICE_KEY);
      }
    } catch {
      window.localStorage.removeItem(ACTIVE_PRACTICE_KEY);
    }
  }, []);

  // Agent state
  const [agentState, setAgentState] = useState('idle');
  const [currentQuestionText, setCurrentQuestionText] = useState('');

  // Transcript
  const transcriptRef = useRef(null);
  const [transcript, setTranscript] = useState([]);
  const [transcriptKey, setTranscriptKey] = useState(0);

  // Answer state
  const [answerText, setAnswerText] = useState('');
  const [isListening, setIsListening] = useState(false);

  const [isEnding, setIsEnding] = useState(false);

  // Controls
  const [hasMic, setHasMic] = useState(true);
  const [hasVideo, setHasVideo] = useState(true);
  const [volume, setVolume] = useState(true);

  // Recording refs
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const answerStartRef = useRef(null);
  const lastVoiceRef = useRef(null);
  const rafRef = useRef(null);
  const stopRecordingRef = useRef(null);
  const hasVoiceRef = useRef(false);
  const listeningTimerRef = useRef(null);
  const vadAudioCtxRef = useRef(null);
  const vadSourceRef = useRef(null);
  const vadAnalyserRef = useRef(null);
  const ttsQueueRef = useRef(Promise.resolve());
  const lastQuestionKeyRef = useRef('');
  const isSpeechPausedRef = useRef(false);
  const autoStartedRef = useRef(false);
  const sessionEndingRef = useRef(false);

  // Refs
  const answerTextRef = useRef('');
  const isSpeakingRef = useRef(false);

  // Update refs
  useEffect(() => { answerTextRef.current = answerText; }, [answerText]);

  // Timer
  useEffect(() => {
    if (phase !== 'practicing') return;
    const t = setInterval(() => setElapsedSec(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'practicing') return undefined;
    const t = setInterval(() => {
      if (sessionIdRef.current) {
        markActivePractice(sessionIdRef.current);
      }
    }, 10000);
    return () => clearInterval(t);
  }, [phase, markActivePractice]);

  // Transcript auto-scroll
  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript, transcriptKey]);

  // ── Speak from payload ───────────────────────────────────────────────
  const speakFromPayload = useCallback(async (payload) => {
    if (sessionEndingRef.current) return 0;
    if (!volume) return 0;
    const audioB64 = payload?.audio || await synthesizeSpeechBase64(
      payload?.text || payload?.message || payload?.greeting || ''
    );
    if (sessionEndingRef.current) return 0;
    if (!audioB64) return 0;
    isSpeakingRef.current = true;
    const duration = await playBase64Audio(audioB64);
    isSpeakingRef.current = false;
    return duration;
  }, [volume]);

  const enqueueSpeech = useCallback((payload) => {
    const run = async () => {
      if (sessionEndingRef.current) return 0;
      setAgentState('speaking');
      const duration = await speakFromPayload(payload);
      setAgentState('idle');
      return duration;
    };
    const queued = ttsQueueRef.current.catch(() => 0).then(run);
    ttsQueueRef.current = queued.catch(() => 0);
    return queued;
  }, [speakFromPayload]);

  const cleanupVADAudio = useCallback(() => {
    if (vadSourceRef.current) {
      try {
        vadSourceRef.current.disconnect();
      } catch {
        // ignore disconnect errors
      }
      vadSourceRef.current = null;
    }
    if (vadAnalyserRef.current) {
      try {
        vadAnalyserRef.current.disconnect();
      } catch {
        // ignore disconnect errors
      }
      vadAnalyserRef.current = null;
    }
    if (vadAudioCtxRef.current) {
      const ctx = vadAudioCtxRef.current;
      vadAudioCtxRef.current = null;
      ctx.close().catch(() => {});
    }
  }, []);

  // ── Stop recording ────────────────────────────────────────────────────
  const _stopRecording = useCallback(() => {
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    cleanupVADAudio();

    const mr = mediaRecorderRef.current;
    if (!mr || mr.state !== 'recording') {
      setIsListening(false);
      setAgentState('idle');
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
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
          setAgentState('idle');
          return;
        }
        const base64 = reader.result.split(',')[1];
        streamRef.current?.getTracks().forEach(t => t.stop());
        streamRef.current = null;
        mediaRecorderRef.current = null;
        chunksRef.current = [];
        setIsListening(false);
        setAgentState('idle');

        if (base64 && duration > 1 && hasVoiceRef.current) {
          // Use typed text if available, otherwise transcribe audio
          let answerText = answerTextRef.current?.trim();
          if (!answerText) {
            answerText = await transcribeAudio(base64);
            if (!answerText) {
              answerText = '(Không nhận diện được giọng nói)';
            }
          }

          setTranscript(t => [...t, {
            agent: { id: 'user', name: 'Bạn', role: 'Ứng viên', color: '#1a4a6e' },
            text: answerText,
            isUser: true,
            ts: formatTimestamp(),
          }]);
          setTranscriptKey(k => k + 1);
          ws.send('answer', {
            session_id: sessionIdRef.current,
            text: answerText,
            audio: base64,
            duration,
          });
        } else {
          // Fallback to prevent session hang when no voice or very short duration
          const fallbackText = '(Không nhận diện được âm thanh hoặc thời gian nói quá ngắn)';
          setTranscript(t => [...t, {
            agent: { id: 'user', name: 'Bạn', role: 'Ứng viên', color: '#1a4a6e' },
            text: fallbackText,
            isUser: true,
            ts: formatTimestamp(),
          }]);
          setTranscriptKey(k => k + 1);
          ws.send('answer', {
            session_id: sessionIdRef.current,
            text: fallbackText,
            audio: base64 || '',
            duration,
          });
        }
      };
      reader.readAsDataURL(blob);
    };
    try {
      mr.stop();
    } catch {
      // noop: media recorder may already be stopped
    }
  }, [ws, cleanupVADAudio]);

  // ── Start VAD ────────────────────────────────────────────────────────
  const _startVAD = useCallback((stream) => {
    if (sessionEndingRef.current) return;
    cleanupVADAudio();
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.75;
    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);
    vadAudioCtxRef.current = audioCtx;
    vadSourceRef.current = source;
    vadAnalyserRef.current = analyser;
    const samples = new Uint8Array(analyser.fftSize);

    const TEMP_PAUSE_MS = 1800;
    const HARD_STOP_SILENCE_MS = 2500;
    const NO_SPEECH_TIMEOUT_MS = 12000;
    const MIN_SPEECH_RMS = 0.03;
    const NOISE_FLOOR_ALPHA = 0.94;
    const NOISE_FLOOR_MARGIN = 2.1;
    const MIN_VOICE_FRAMES = 3;
    let noiseFloor = 0.012;
    let voiceFrames = 0;

    const stopThisRecording = () => {
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
      _stopRecording('silence_gap');
    };
    stopRecordingRef.current = stopThisRecording;

    const check = () => {
      if (sessionEndingRef.current) return;
      if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') return;

      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (let i = 0; i < samples.length; i++) {
        const n = (samples[i] - 128) / 128;
        sum += n * n;
      }
      const rms = Math.sqrt(sum / samples.length);
      const adaptiveThreshold = Math.max(MIN_SPEECH_RMS, noiseFloor * NOISE_FLOOR_MARGIN);

      if (rms >= adaptiveThreshold) {
        lastVoiceRef.current = Date.now();
        voiceFrames += 1;
        isSpeechPausedRef.current = false;
        if (voiceFrames >= MIN_VOICE_FRAMES) {
          hasVoiceRef.current = true;
        }
      } else {
        voiceFrames = 0;
        noiseFloor = noiseFloor * NOISE_FLOOR_ALPHA + rms * (1 - NOISE_FLOOR_ALPHA);
      }

      const elapsedMs = answerStartRef.current ? Date.now() - answerStartRef.current : 0;
      const silenceMs = Date.now() - (lastVoiceRef.current || Date.now());

      if (hasVoiceRef.current && silenceMs >= TEMP_PAUSE_MS) {
        // Pause tạm thời: chưa dừng ghi âm, chờ người dùng nói tiếp.
        isSpeechPausedRef.current = true;
      }

      // Nếu chưa nói gì trong thời gian dài hoặc đã nói rồi nhưng im lặng đủ lâu => dừng hẳn.
      if (!hasVoiceRef.current && elapsedMs >= NO_SPEECH_TIMEOUT_MS) {
        stopThisRecording();
        return;
      }
      if (hasVoiceRef.current && silenceMs >= HARD_STOP_SILENCE_MS) {
        stopThisRecording();
        return;
      }

      rafRef.current = requestAnimationFrame(check);
    };

    rafRef.current = requestAnimationFrame(check);
  }, [_stopRecording, cleanupVADAudio]);

  // ── Start recording ───────────────────────────────────────────────────
  const startRecording = useCallback(async () => {
    try {
      if (sessionEndingRef.current) return;
      if (!hasMic) return;

      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      if (sessionEndingRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }

      streamRef.current = stream;
      chunksRef.current = [];
      answerStartRef.current = Date.now();
      hasVoiceRef.current = false;
      isSpeechPausedRef.current = false;
      lastVoiceRef.current = Date.now();

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus' : 'audio/webm';
      const mr = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.start(250);
      setIsListening(true);
      setAnswerText('');
      _startVAD(stream);
    } catch (e) {
      console.error('[practice] mic error', e);
    }
  }, [hasMic, _startVAD]);

  // ── Toggle mic ───────────────────────────────────────────────────────
  const toggleMic = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => {
        if (t.kind === 'audio') t.enabled = !t.enabled;
      });
    }
    if (hasMic && isListening) {
      _stopRecording('mic_toggled');
    }
    setHasMic(m => !m);
  }, [hasMic, isListening, _stopRecording]);

  // ── Toggle video ─────────────────────────────────────────────────────
  const toggleVideo = useCallback(() => {
    setHasVideo(v => !v);
  }, []);

  // ── Schedule listening ────────────────────────────────────────────────
  const scheduleListening = useCallback((waitMs = 3000) => {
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
      setAgentState('listening');
      if (hasMic) {
        startRecording();
      }
      listeningTimerRef.current = null;
    }, Math.max(300, waitMs));
  }, [hasMic, startRecording]);

  // ── WebSocket event handlers ──────────────────────────────────────────
  useEffect(() => {
    // Register listeners - don't guard by sessionId since it's set by backend
    const cleanup = [];

    cleanup.push(ws.on('ready', async (payload) => {
      console.log('[practice] Ready event received:', payload);

      // Use server's session_id if provided
      if (payload.session_id) {
        console.log('[practice] Setting sessionId to:', payload.session_id);
        _setSessionId(payload.session_id);
        markActivePractice(payload.session_id);
      } else if (sessionIdRef.current) {
        markActivePractice(sessionIdRef.current);
      }

      setTranscript(t => [...t, {
        agent: PRACTICE_AGENT,
        text: payload.greeting || 'Chào bạn! Hãy bắt đầu buổi luyện tập.',
        isUser: false,
        ts: formatTimestamp(),
      }]);
      setTranscriptKey(k => k + 1);

      const greetDuration = await enqueueSpeech(payload);

      if (payload.current_question?.text) {
        const q = payload.current_question;
        console.log('[practice] Current question:', q.text);
        const qText = q.text || '';
        const qKey = normalizeQuestionKey(qText);
        if (qKey && qKey === lastQuestionKeyRef.current) {
          console.log('[practice] Skip duplicate current_question from ready');
          scheduleListening(600);
          return;
        }
        lastQuestionKeyRef.current = qKey;
        setCurrentQuestionText(qText);

        setTranscript(t => [...t, {
          agent: PRACTICE_AGENT,
          text: qText,
          isUser: false,
          isQuestion: true,
          ts: formatTimestamp(),
        }]);
        setTranscriptKey(k => k + 1);

        const qDuration = await enqueueSpeech({ text: qText });

        scheduleListening(Math.round(qDuration * 1000) + 500);
      } else {
        scheduleListening(Math.round(greetDuration * 1000) + 500);
      }
    }));

    cleanup.push(ws.on('question', async (payload) => {
      console.log('[practice] Question:', payload);

      const q = payload.question || payload;
      const qText = q.text || q.question?.text || '';
      const qKey = normalizeQuestionKey(qText);
      if (qKey && qKey === lastQuestionKeyRef.current) {
        console.log('[practice] Skip duplicate question event');
        return;
      }
      lastQuestionKeyRef.current = qKey;
      setCurrentQuestionText(qText);

      setTranscript(t => [...t, {
        agent: PRACTICE_AGENT,
        text: qText,
        isUser: false,
        isQuestion: true,
        ts: formatTimestamp(),
      }]);
      setTranscriptKey(k => k + 1);

      const qDuration = await enqueueSpeech({ text: qText });

      scheduleListening(Math.round(qDuration * 1000) + 500);
    }));

    cleanup.push(ws.on('coach_reply', async (payload) => {
      console.log('[practice] Coach reply:', payload);
      const coachText = payload.message || '';
      const rephrased = payload.rephrased_question || '';
      const rephrasedKey = normalizeQuestionKey(rephrased);
      if (rephrasedKey) {
        lastQuestionKeyRef.current = rephrasedKey;
        setCurrentQuestionText(rephrased);
      }
      if (coachText) {
        setTranscript(t => [...t, {
          agent: PRACTICE_AGENT,
          text: rephrased ? `${coachText} ${rephrased}` : coachText,
          isUser: false,
          ts: formatTimestamp(),
        }]);
        setTranscriptKey(k => k + 1);
      }
      if (coachText || rephrased) {
        const speakDuration = await enqueueSpeech({ text: [coachText, rephrased].filter(Boolean).join(' ') });
        scheduleListening(Math.round(speakDuration * 1000) + 500);
      }
    }));

    cleanup.push(ws.on('feedback', async (payload) => {
      console.log('[practice] Feedback:', payload);
    }));

    cleanup.push(ws.on('end', (payload) => {
      console.log('[practice] End:', payload);
      sessionEndingRef.current = true;
      stopPracticeAudio();
      if (listeningTimerRef.current) {
        clearTimeout(listeningTimerRef.current);
        listeningTimerRef.current = null;
      }
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      cleanupVADAudio();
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
      ws.disconnect();
      setAgentState('idle');
      setIsListening(false);
      setIsEnding(false);
      setHasMic(false);
      setHasVideo(false);
      setVolume(false);
      const finalSessionId = payload?.session_id || sessionIdRef.current || routeSessionId;
      clearActivePractice(finalSessionId || null);
      if (finalSessionId) {
        const initialReport = payload
          ? {
              ...payload,
              session_id: finalSessionId,
              target_role: config.role || '',
              target_industry: config.industry || '',
              practice_topics: config.focusTopics || [],
              practice_skills: config.focusSkills || [],
              question_results: Array.isArray(payload.answers) ? payload.answers : (payload.question_results || []),
            }
          : null;
        navigate(`/practice-report/${finalSessionId}`, {
          state: initialReport ? { initialReport } : undefined,
        });
      } else {
        navigate('/setup?mode=practice');
      }
    }));

    cleanup.push(ws.on('takeover_required', () => {
      const confirmed = window.confirm(
        'Ban dang co mot bai practice dang chay. Neu tiep tuc bai nay, bai cu se dong ngay, khong tao bao cao. Ban co muon tiep tuc khong?'
      );
      if (!confirmed) {
        ws.disconnect();
        setAgentState('idle');
        setIsListening(false);
        setIsEnding(false);
        navigate('/', { replace: true });
        return;
      }
      const retryPayload = {
        ...(lastStartPayloadRef.current || {}),
        token: getToken(),
        confirm_takeover: true,
      };
      lastStartPayloadRef.current = retryPayload;
      ws.send('start', retryPayload);
    }));

    cleanup.push(ws.on('session_force_closed', (payload) => {
      sessionEndingRef.current = true;
      stopPracticeAudio();
      clearActivePractice(payload?.session_id || sessionIdRef.current || null);
      if (listeningTimerRef.current) {
        clearTimeout(listeningTimerRef.current);
        listeningTimerRef.current = null;
      }
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      cleanupVADAudio();
      if (mediaRecorderRef.current) {
        try {
          mediaRecorderRef.current.onstop = null;
          if (mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        } catch {
          // ignore recorder shutdown errors
        }
      }
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      mediaRecorderRef.current = null;
      chunksRef.current = [];
      setAgentState('idle');
      setIsListening(false);
      setIsEnding(false);
      ws.disconnect();
      navigate('/', { replace: true });
    }));

    cleanup.push(ws.on('error', (payload) => {
      console.error('[practice] Error:', payload);
      setAgentState('idle');
      setIsEnding(false);
    }));

    return () => cleanup.forEach(fn => fn());
  }, [ws, enqueueSpeech, scheduleListening, _setSessionId, navigate, routeSessionId, config, markActivePractice, clearActivePractice, cleanupVADAudio]);

  // ── Skip question ────────────────────────────────────────────────────
  const handleSkip = useCallback(() => {
    ws.send('skip', { session_id: sessionIdRef.current });
    setAnswerText('');
    if (isListening) {
      _stopRecording('skip');
    }
  }, [ws, isListening, _stopRecording]);

  // ── Start practice session ───────────────────────────────────────────
  const handleStart = useCallback((opts = {}) => {
    const startConfig = {
      role: opts.role ?? config.role,
      industry: opts.industry ?? config.industry,
      nQuestions: opts.nQuestions ?? config.nQuestions,
      difficulty: opts.difficulty ?? config.difficulty,
      focusTopics: opts.focusTopics ?? config.focusTopics ?? [],
      focusSkills: opts.focusSkills ?? config.focusSkills ?? [],
      sessionId: opts.sessionId ?? routeSessionId ?? null,
      confirmTakeover: opts.confirmTakeover ?? false,
    };
    console.log('[practice] handleStart called');
    if (startConfig.sessionId) {
      _setSessionId(startConfig.sessionId);
    }
    setPhase('practicing');
    setTranscript([]);
    setTranscriptKey(0);
    setIsEnding(false);
    sessionEndingRef.current = false;
    stopPracticeAudio();
    setCurrentQuestionText('');
    lastQuestionKeyRef.current = '';
    setElapsedSec(0);
    setAgentState('idle');

    console.log('[practice] Calling ws.connect()');
    ws.connect();
    console.log('[practice] Queueing start message');
    const isResumeStart = Boolean(startConfig.sessionId);
    const hasExplicitOverrides = (
      Object.prototype.hasOwnProperty.call(opts, 'role') ||
      Object.prototype.hasOwnProperty.call(opts, 'industry') ||
      Object.prototype.hasOwnProperty.call(opts, 'nQuestions') ||
      Object.prototype.hasOwnProperty.call(opts, 'difficulty') ||
      Object.prototype.hasOwnProperty.call(opts, 'focusTopics') ||
      Object.prototype.hasOwnProperty.call(opts, 'focusSkills')
    );

    const startPayload = {
      session_id: startConfig.sessionId,
      token: getToken(),
    };
    if (!isResumeStart || hasExplicitOverrides) {
      if (startConfig.role) startPayload.role = startConfig.role;
      if (startConfig.industry) startPayload.industry = startConfig.industry;
      if (startConfig.nQuestions) startPayload.n_questions = startConfig.nQuestions;
      startPayload.difficulty = startConfig.difficulty || null;
      startPayload.focus_topics = startConfig.focusTopics;
      startPayload.focus_skills = startConfig.focusSkills;
    }
    if (startConfig.confirmTakeover) {
      startPayload.confirm_takeover = true;
    }

    lastStartPayloadRef.current = startPayload;
    ws.send('start', startPayload);
  }, [ws, config, routeSessionId, _setSessionId]);

  useEffect(() => {
    if (!routeSessionId || autoStartedRef.current) return;
    let cancelled = false;

    // Start immediately with persisted session id.
    // If setup page passed explicit config, include it; otherwise rely on backend-restored session meta.
    const startOpts = {
      sessionId: routeSessionId,
      ...(preloadedTakeover?.confirm ? { confirmTakeover: true } : {}),
      // Prioritize explicit role from setup, then URL param (from iframe/PracticeFrame), then fallback
      ...(preloadedStartConfig?.role ? { role: preloadedStartConfig.role }
        : urlTargetRole ? { role: urlTargetRole } : {}),
      ...(preloadedStartConfig?.industry ? { industry: preloadedStartConfig.industry } : {}),
      ...(preloadedStartConfig?.nQuestions ? { nQuestions: Number(preloadedStartConfig.nQuestions) } : {}),
      ...(Object.prototype.hasOwnProperty.call(preloadedStartConfig || {}, 'difficulty')
        ? { difficulty: preloadedStartConfig?.difficulty || '' }
        : {}),
      ...(Array.isArray(preloadedStartConfig?.focusTopics) ? { focusTopics: preloadedStartConfig.focusTopics } : {}),
      ...(Array.isArray(preloadedStartConfig?.focusSkills) ? { focusSkills: preloadedStartConfig.focusSkills } : {}),
    };
    const startTimer = setTimeout(() => {
      if (!cancelled && !autoStartedRef.current) {
        autoStartedRef.current = true;
        handleStart(startOpts);
      }
    }, 0);

    // Hydrate optional UI config in background; backend already restores session meta from session_id.
    getSession(routeSessionId)
      .then((meta) => {
        if (cancelled) return;
        const focusTopics = Array.isArray(meta.practice_topics) ? meta.practice_topics : [];
        const focusSkills = Array.isArray(meta.practice_skills) ? meta.practice_skills : [];
        const nQuestions = Number(meta.max_questions) || 5;
        const difficulty = '';
        setConfig((prev) => ({
          ...prev,
          role: meta.target_role || prev.role,
          industry: meta.target_industry || prev.industry,
          nQuestions,
          difficulty,
          focusTopics,
          focusSkills,
          topic: focusTopics.join(', '),
        }));
      })
      .catch(() => {
        if (cancelled) return;
        // Keep active flow; websocket/backend may still recover from persisted session.
        console.warn('[practice] failed to hydrate session meta from API');
      });

    return () => {
      cancelled = true;
      clearTimeout(startTimer);
    };
  }, [routeSessionId, handleStart, preloadedStartConfig, preloadedTakeover]);

  // ── End session ──────────────────────────────────────────────────────
  const handleEnd = useCallback(() => {
    if (isEnding) return;
    sessionEndingRef.current = true;
    setIsEnding(true);
    setHasMic(false);
    setHasVideo(false);
    setVolume(false);
    setIsListening(false);
    setAgentState('idle');
    stopPracticeAudio();
    if (listeningTimerRef.current) {
      clearTimeout(listeningTimerRef.current);
      listeningTimerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    cleanupVADAudio();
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
    ttsQueueRef.current = Promise.resolve();
    ws.send('end_session', { session_id: sessionIdRef.current });
  }, [ws, isEnding, cleanupVADAudio]);

  useEffect(() => () => {
    sessionEndingRef.current = true;
    stopPracticeAudio();
    if (listeningTimerRef.current) {
      clearTimeout(listeningTimerRef.current);
      listeningTimerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    cleanupVADAudio();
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
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    chunksRef.current = [];
    ttsQueueRef.current = Promise.resolve();
  }, [cleanupVADAudio]);

  useEffect(() => {
    if (routeSessionId || phase !== 'setup') return;
    navigate('/setup?mode=practice', { replace: true });
  }, [routeSessionId, phase, navigate]);

  // ── Render setup phase ────────────────────────────────────────────────
  if (phase === 'setup') {
    if (routeSessionId) {
      return (
        <AppShell active="interviews" topEyebrow="Practice Mode">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 200px)' }}>
            <div className="loading-spinner" />
          </div>
        </AppShell>
      );
    }
    return null;
  }

  // ── Render practicing phase (Google Meet style) ──────────────────────
  return (
    <div style={{
      height: '100vh',
      background: 'linear-gradient(180deg, #0a0a0f 0%, #12121a 100%)',
      color: 'white',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      {/* ── MAIN CONTENT ─────────────────────────────────────────────── */}
      <div style={{
        flex: 1,
        display: 'flex',
        overflow: 'hidden',
        padding: 12,
        gap: 12,
      }}>
        {/* ── LEFT: Meet Stage ─────────────────────────────────────── */}
        <div style={{
          flex: 1,
          display: 'flex',
          minWidth: 0,
        }}>
          {/* Main stage */}
          <div style={{
            flex: 1,
            background: 'rgba(255,255,255,0.03)',
            borderRadius: 16,
            overflow: 'hidden',
            minHeight: 180,
            position: 'relative',
            border: '1px solid rgba(255,255,255,0.08)',
          }} title={currentQuestionText || ''}>
            <SelfView hasVideo={hasVideo} isListening={isListening} active={!isEnding} />

            {/* Floating AI Coach tile (Google Meet style) */}
            <div style={{
              position: 'absolute',
              right: 14,
              bottom: 14,
              width: 212,
              height: 132,
              borderRadius: 14,
              background: agentState === 'speaking'
                ? 'linear-gradient(155deg, rgba(99,102,241,0.45), rgba(35,42,78,0.88))'
                : 'linear-gradient(155deg, rgba(24,28,46,0.82), rgba(14,16,30,0.88))',
              border: agentState === 'speaking'
                ? '2px solid rgba(129,140,248,0.95)'
                : '1px solid rgba(255,255,255,0.18)',
              boxShadow: agentState === 'speaking'
                ? '0 14px 35px rgba(99,102,241,0.35)'
                : '0 10px 24px rgba(0,0,0,0.35)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              backdropFilter: 'blur(6px)',
              zIndex: 6,
            }}>
              <div style={{
                width: 74,
                height: 74,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {agentState === 'speaking' && (
                  <>
                    <div style={{
                      position: 'absolute',
                      inset: 6,
                      borderRadius: '50%',
                      border: '2px solid rgba(129,140,248,0.9)',
                      animation: 'ai-ripple 2.1s linear infinite',
                    }} />
                    <div style={{
                      position: 'absolute',
                      inset: 6,
                      borderRadius: '50%',
                      border: '2px solid rgba(165,180,252,0.75)',
                      animation: 'ai-ripple 2.1s linear 0.7s infinite',
                    }} />
                    <div style={{
                      position: 'absolute',
                      inset: 6,
                      borderRadius: '50%',
                      border: '2px solid rgba(199,210,254,0.62)',
                      animation: 'ai-ripple 2.1s linear 1.4s infinite',
                    }} />
                  </>
                )}
                <div style={{
                  width: 54,
                  height: 54,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #1a4a6e, #818cf8)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: 24,
                  fontWeight: 700,
                  boxShadow: '0 6px 14px rgba(99,102,241,0.35)',
                  zIndex: 2,
                }}>
                  {PRACTICE_AGENT.name.charAt(0)}
                </div>
              </div>
              <div style={{ textAlign: 'center', lineHeight: 1.25 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'white' }}>
                  {PRACTICE_AGENT.name}
                </div>
                <div style={{
                  marginTop: 2,
                  fontSize: 10,
                  color: agentState === 'speaking' ? '#c7d2fe' : 'rgba(255,255,255,0.65)',
                  fontFamily: 'monospace',
                  letterSpacing: 0.3,
                }}>
                  {agentState === 'speaking' ? 'ĐANG NÓI' : agentState === 'listening' ? 'ĐANG NGHE' : 'SẴN SÀNG'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Transcript panel ──────────────────────────────── */}
        <div style={{
          width: 340,
          flexShrink: 0,
          background: 'rgba(255,255,255,0.03)',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}>
          <div style={{
            padding: '14px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <span style={{ fontSize: 13, fontWeight: 700 }}>Diễn biến</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={14} color="rgba(255,255,255,0.4)" />
              <span style={{ fontSize: 12, fontFamily: 'monospace', color: 'rgba(255,255,255,0.6)' }}>
                {fmt(elapsedSec)}
              </span>
            </div>
          </div>

          <div
            ref={transcriptRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '12px 16px',
            }}
          >
            {transcript.length === 0 && (
              <div style={{
                textAlign: 'center',
                color: 'rgba(255,255,255,0.2)',
                fontSize: 12,
                marginTop: 40,
              }}>
                Buổi luyện tập sắp bắt đầu...
              </div>
            )}
            {transcript.map((item, i) => (
              <Bubble
                key={`${i}-${transcriptKey}`}
                agent={item.agent}
                text={item.text}
                isUser={item.isUser}
                timestamp={item.ts}
                score={item.score}
              />
            ))}
          </div>

        </div>
      </div>

      {/* ── BOTTOM CONTROLS ────────────────────────────────────────── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        padding: '16px 20px 24px',
        flexShrink: 0,
      }}>
        <button onClick={toggleMic} style={{
          width: 52, height: 52, borderRadius: '50%',
          background: hasMic ? 'rgba(255,255,255,0.1)' : '#ef4444',
          border: '2px solid rgba(255,255,255,0.2)',
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.2s',
        }}>
          {hasMic ? <Mic size={22} color="white" /> : <MicOff size={22} color="white" />}
        </button>

        <button onClick={toggleVideo} style={{
          width: 52, height: 52, borderRadius: '50%',
          background: hasVideo ? 'rgba(255,255,255,0.1)' : '#ef4444',
          border: '2px solid rgba(255,255,255,0.2)',
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.2s',
        }}>
          {hasVideo ? <Video size={22} color="white" /> : <VideoOff size={22} color="white" />}
        </button>

        <button onClick={handleSkip} style={{
          width: 52, height: 52, borderRadius: '50%',
          background: 'rgba(255,255,255,0.1)',
          border: '2px solid rgba(255,255,255,0.2)',
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.2s',
        }}>
          <SkipForward size={22} color="white" />
        </button>

        <button onClick={() => setVolume(v => !v)} style={{
          width: 52, height: 52, borderRadius: '50%',
          background: volume ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)',
          border: `2px solid ${volume ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.1)'}`,
          cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.2s',
        }}>
          {volume ? <Volume2 size={22} color="white" /> : <VolumeX size={22} color="rgba(255,255,255,0.3)" />}
        </button>

        <div style={{ width: 1, height: 32, background: 'rgba(255,255,255,0.1)', margin: '0 8px' }} />

        <button onClick={handleEnd} disabled={isEnding} style={{
          width: 100, height: 52, borderRadius: 26,
          background: '#ef4444', border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 8,
          transition: 'all 0.2s',
          opacity: isEnding ? 0.7 : 1,
        }}>
          <Phone size={20} color="white" style={{ transform: 'rotate(135deg)' }} />
          <span style={{ color: 'white', fontSize: 14, fontWeight: 600 }}>{isEnding ? 'Đang kết thúc' : 'Rời'}</span>
        </button>
      </div>

      <style>{`
        @keyframes pulse-ring {
          0% { opacity: 0.8; transform: scale(1); }
          70% { opacity: 0; transform: scale(1.3); }
          100% { opacity: 0; transform: scale(1.3); }
        }
        @keyframes ai-ripple {
          0% { opacity: 0.78; transform: scale(0.96); }
          70% { opacity: 0.12; }
          100% { opacity: 0; transform: scale(2.15); }
        }
        @keyframes sound-wave {
          0%, 100% { height: 6px; }
          50% { height: 24px; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}
