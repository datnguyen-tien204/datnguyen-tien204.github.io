/**
 * useTTSPlayer — WebSocket-based streaming TTS playback.
 *
 * Opens a WebSocket connection to /ws/tts, receives base64-encoded audio chunks
 * in real-time, and plays them immediately using the Web Audio API so the user
 * hears speech without waiting for the full synthesis to finish.
 *
 * Usage:
 *   const tts = useTTSPlayer();
 *   tts.speak('Xin chào, tôi là người phỏng vấn');   // async, non-blocking
 *   tts.stop();                                        // interrupt & stop
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { WS_BASE, withWsToken } from '../services/api';

export function useTTSPlayer(options = {}) {
  const { onStart, onEnd, onError } = options;

  const wsRef            = useRef(null);
  const audioCtxRef      = useRef(null);
  const sourceRef        = useRef(null);
  const sampleRateRef     = useRef(24000);
  const startedRef        = useRef(false);
  const mountedRef        = useRef(true);
  const currentTextRef    = useRef('');
  const stopTriggeredRef  = useRef(false);

  const [speaking, setSpeaking] = useState(false);
  const [error, setError]       = useState(null);

  // ── AudioContext lifecycle ──────────────────────────────────────────────

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)({
        sampleRate: sampleRateRef.current,
      });
    }
    return audioCtxRef.current;
  }, []);

  const ensureSource = useCallback((sampleRate) => {
    const ctx = getAudioCtx();
    if (ctx.sampleRate !== sampleRate) {
      // Sample rate changed — close old context to recreate with new rate
      ctx.close().catch(() => {});
      audioCtxRef.current = null;
    }
    const ac = getAudioCtx();
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch { void 0; }
      sourceRef.current = null;
    }
    return ac;
  }, [getAudioCtx]);

  // ── WAV helper: strip header, return PCM byte length and raw PCM offset ──
  // Returns { pcmStart, pcmByteLen } for the given WAV bytes.
  // Returns null if not a valid WAV.
  function parseWavHeader(wavBytes) {
    const bytes = wavBytes instanceof Uint8Array
      ? wavBytes
      : new Uint8Array(wavBytes);
    // Check RIFF header
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.length < 44) return null;
    const riff = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
    if (riff !== 'RIFF') return null;
    const wave = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11));
    if (wave !== 'WAVE') return null;
    // Find 'fmt ' chunk
    let offset = 12;
    while (offset < bytes.length - 7) {
      const chunkId = String.fromCharCode(
        view.getUint8(offset), view.getUint8(offset + 1),
        view.getUint8(offset + 2), view.getUint8(offset + 3),
      );
      const chunkSize = view.getUint32(offset + 4, true);
      if (chunkId === 'fmt ') {
        const numChannels = view.getUint16(offset + 10, true);
        const bitsPerSample = view.getUint16(offset + 22, true);
        if (numChannels !== 1 || bitsPerSample !== 16) {
          console.warn('[TTS] Unsupported WAV format: channels=%d, bps=%d', numChannels, bitsPerSample);
        }
      }
      if (chunkId === 'data') {
        return { pcmStart: offset + 8, pcmByteLen: chunkSize };
      }
      offset += 8 + chunkSize;
      if (chunkSize % 2 !== 0) offset += 1; // WAVE chunks are word-aligned
    }
    return null;
  }

  // ── Start or continue buffered playback ─────────────────────────────────
  // Called whenever we have accumulated enough PCM samples.
  function schedulePlayback(ac, pcmSamples) {
    if (stopTriggeredRef.current) return;
    const totalSamples = pcmSamples.length;
    if (totalSamples === 0) return;

    // Use a new AudioBuffer each time so chunks don't overlap
    const audioBuffer = ac.createBuffer(1, totalSamples, sampleRateRef.current);
    audioBuffer.copyToChannel(pcmSamples, 0);

    const source = ac.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ac.destination);
    source.onended = () => {
      if (sourceRef.current === source) sourceRef.current = null;
    };
    sourceRef.current = source;
    source.start();
  }

  // ── Decode a WAV blob to PCM Float32Array ──────────────────────────────
  function decodeWavToPcm(wavBytes) {
    return new Promise((resolve, reject) => {
      const ac = getAudioCtx();
      const bytes = wavBytes instanceof Uint8Array
        ? wavBytes
        : new Uint8Array(wavBytes);
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      ac.decodeAudioData(buffer).then(
        (audioBuffer) => resolve(audioBuffer.getChannelData(0)),
        () => {
          // Fallback: manual parse (16-bit mono PCM)
          const header = parseWavHeader(bytes);
          if (!header) { reject(new Error('Cannot decode audio')); return; }
          const { pcmStart, pcmByteLen } = header;
          const pcm16 = new Int16Array(bytes.buffer, bytes.byteOffset + pcmStart, pcmByteLen >> 1);
          const float32 = new Float32Array(pcm16.length);
          for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768;
          resolve(float32);
        },
      );
    });
  }

  function concatUint8Arrays(chunks) {
    const totalLength = chunks.reduce((sum, item) => sum + item.length, 0);
    const merged = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    return merged;
  }

  // ── Main speak function ─────────────────────────────────────────────────
  const speak = useCallback(async (text, voiceId = null) => {
    if (!text || !text.trim()) return;

    // Interrupt any current playback
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch { void 0; }
      sourceRef.current = null;
    }
    stopTriggeredRef.current = false;
    startedRef.current = false;
    currentTextRef.current = text;

    setError(null);
    setSpeaking(true);
    onStart?.();

    const ws = new WebSocket(withWsToken(`${WS_BASE}/ws/tts`));
    wsRef.current = ws;

    const wavChunks = [];

    ws.onopen = () => {
      if (!mountedRef.current) { ws.close(); return; }
      ws.send(JSON.stringify({ text, voice_id: voiceId }));
    };

    ws.onmessage = async (evt) => {
      if (!mountedRef.current || stopTriggeredRef.current) return;
      let msg;
      try { msg = JSON.parse(evt.data); } catch { return; }

      const event = msg.event;
      const data  = msg.data || {};

      if (event === 'ready') {
        sampleRateRef.current = data.sample_rate || 24000;
        if (!startedRef.current) {
          startedRef.current = true;
        }
        return;
      }

      if (event === 'chunk') {
        const b64 = data.data;
        if (!b64) return;
        const binaryStr = atob(b64);
        const buf = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) buf[i] = binaryStr.charCodeAt(i);
        wavChunks.push(buf);
        return;
      }

      if (event === 'complete') {
        try {
          const wavBytes = concatUint8Arrays(wavChunks);
          if (wavBytes.length > 0 && !stopTriggeredRef.current) {
            const ac = ensureSource(sampleRateRef.current);
            if (ac.state === 'suspended') {
              await ac.resume().catch(() => {});
            }
            const pcm = await decodeWavToPcm(wavBytes);
            schedulePlayback(ac, pcm);
          }
        } catch (err) {
          const errMsg = err?.message || 'Failed to play TTS audio';
          setError(errMsg);
          onError?.(errMsg);
          console.warn('[TTS] Playback error:', err);
        }
        wavChunks.length = 0;
        try { ws.close(); } catch { void 0; }
        if (onEnd) onEnd();
      }

      if (event === 'provider_fallback') {
        // Blaze failed mid-stream; clear buffer so VieNeu chunks start fresh
        wavChunks.length = 0;
        return;
      }

      if (event === 'error') {
        const errMsg = data.message || 'TTS error';
        setError(errMsg);
        console.error('[TTS]', errMsg);
        onError?.(errMsg);
        wavChunks.length = 0;
        try { ws.close(); } catch { void 0; }
      }
    };

    ws.onerror = (e) => {
      console.error('[TTS WS] error', e);
      setError('WebSocket connection error');
      onError?.('WebSocket connection error');
    };

    ws.onclose = () => {
      wavChunks.length = 0;
      if (mountedRef.current) {
        setSpeaking(false);
      }
    };
  }, [onStart, onEnd, onError, getAudioCtx, ensureSource, decodeWavToPcm]);

  useEffect(() => {
    const unlockAudio = () => {
      const ac = getAudioCtx();
      if (ac.state === 'suspended') {
        ac.resume().catch(() => {});
      }
    };

    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, [getAudioCtx]);

  // ── Stop / interrupt playback ──────────────────────────────────────────
  const stop = useCallback(() => {
    stopTriggeredRef.current = true;
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch { void 0; }
      sourceRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setSpeaking(false);
  }, []);

  // ── Cleanup on unmount ──────────────────────────────────────────────────
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stop();
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    };
  }, [stop]);

  return { speak, stop, speaking, error };
}
