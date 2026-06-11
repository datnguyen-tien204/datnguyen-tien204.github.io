/**
 * useSileroVAD — React hook wrapping @ricky0123/vad-web Silero VAD FrameProcessor.
 *
 * Architecture:
 *   - Uses Silero VAD FrameProcessor for ML-based speech detection
 *   - Feeds audio frames via ScriptProcessorNode (resampled to 16kHz)
 *   - Does NOT manage its own MediaStream — the parent component controls the stream
 *     and can share it with MediaRecorder. This avoids double mic access.
 *   - Provides callbacks: onSpeechStart, onSpeechEnd, onSilence, onNoSpeech
 *
 * Usage:
 *   const vad = useSileroVAD({ onSpeechEnd: (audio) => ... });
 *   // When stream is ready:
 *   await vad.attachStream(stream);
 *   // When done:
 *   await vad.detach();
 */

import { useCallback, useRef, useState } from 'react';

const DEFAULT_OPTIONS = {
  // Silero VAD tuning (for interview / voice call use case)
  positiveSpeechThreshold: 0.5,
  negativeSpeechThreshold: 0.15,
  redemptionMs: 400,           // grace period after speech → silence before declaring end
  preSpeechPadMs: 200,         // ms of audio prepended before detected speech start
  minSpeechMs: 250,            // discard segments shorter than this
  submitUserSpeechOnPause: false,

  // Timeouts (backend-originated, enforced as fallback)
  noSpeechTimeoutMs: 6000,
  maxRecordingMs: 20000,
  silenceGapMs: 2500,
};

export function useSileroVAD(options = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // ── VAD model + state ───────────────────────────────────────────────
  const frameProcessorRef = useRef(null);
  const messageRef = useRef(null);
  const audioCtxRef = useRef(null);
  const scriptNodeRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  // Accumulation buffer for resampling to 16kHz
  const inputBufferRef = useRef([]);    // Float32Array chunks from AudioContext
  const inputSampleCountRef = useRef(0); // total samples in inputBuffer

  // Tracking state
  const speechActiveRef = useRef(false);
  const lastSpeechAtRef = useRef(null);
  const recordingStartRef = useRef(null);
  const stopRequestedRef = useRef(false);
  const processingRef = useRef(false);

  // UI state
  const [vadState, setVadState] = useState('idle');  // idle | loading | ready | active | error
  const [vadError, setVadError] = useState(null);
  const [speechProbability, setSpeechProbability] = useState(0);

  // ── Resample helper ─────────────────────────────────────────────────
  // Convert Float32Array from srcRate to dstRate (target 16000 Hz for Silero)
  function resample(input, srcRate, dstRate) {
    if (srcRate === dstRate) return input;
    const ratio = srcRate / dstRate;
    const outputLen = Math.round(input.length / ratio);
    const output = new Float32Array(outputLen);
    for (let i = 0; i < outputLen; i++) {
      const srcIdx = i * ratio;
      const lo = Math.floor(srcIdx);
      const hi = Math.min(lo + 1, input.length - 1);
      const frac = srcIdx - lo;
      output[i] = input[lo] * (1 - frac) + input[hi] * frac;
    }
    return output;
  }

  // ── Load Silero FrameProcessor ─────────────────────────────────────
  const loadFrameProcessor = useCallback(async () => {
    if (frameProcessorRef.current) return frameProcessorRef.current;

    setVadState('loading');
    try {
      const vadModule = await import('@ricky0123/vad-web');
      const { FrameProcessor, Message, defaultModelFetcher } = vadModule;
      messageRef.current = Message;

      // Load the ONNX model
      const model = await defaultModelFetcher({
        baseAssetPath: './',
        onnxWASMBasePath: './',
      });

      // Silero expects 1536 samples per frame at 16kHz
      const MS_PER_FRAME = 96; // 1536 samples / 16000 Hz = 96ms

      frameProcessorRef.current = new FrameProcessor(
        model.process.bind(model),
        model.reset.bind(model),
        {
          positiveSpeechThreshold: opts.positiveSpeechThreshold,
          negativeSpeechThreshold: opts.negativeSpeechThreshold,
          redemptionMs: opts.redemptionMs,
          preSpeechPadMs: opts.preSpeechPadMs,
          minSpeechMs: opts.minSpeechMs,
          submitUserSpeechOnPause: opts.submitUserSpeechOnPause,
        },
        MS_PER_FRAME,
      );

      setVadState('ready');
      return frameProcessorRef.current;
    } catch (err) {
      const msg = err?.message || 'Failed to load Silero VAD';
      console.error('[useSileroVAD] load error:', msg);
      setVadError(msg);
      setVadState('error');
      return null;
    }
  }, [opts]);

  // ── Process accumulated samples → feed to Silero ──────────────────
  const processBufferedSamples = useCallback(async (srcRate) => {
    const fp = frameProcessorRef.current;
    if (!fp) return;
    const Message = messageRef.current;
    if (!Message) return;

    // Concatenate all buffered chunks
    const totalLen = inputBufferRef.current.reduce((s, a) => s + a.length, 0);
    if (totalLen === 0) return;

    const combined = new Float32Array(totalLen);
    let offset = 0;
    for (const chunk of inputBufferRef.current) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }
    inputBufferRef.current = [];
    inputSampleCountRef.current = 0;

    // Resample to 16kHz
    const targetRate = 16000;
    const resampled = resample(combined, srcRate, targetRate);

    // Silero needs 1536 samples (96ms at 16kHz). If we have more, chunk it.
    const FRAME_SIZE = 1536;
    for (let i = 0; i + FRAME_SIZE <= resampled.length; i += FRAME_SIZE) {
      const frame = resampled.subarray(i, i + FRAME_SIZE);
      await fp.process(frame, (event) => {
        if (stopRequestedRef.current) return;

        if (event.msg === Message.FrameProcessed) {
          const prob = event.probs?.isSpeech ?? 0;
          setSpeechProbability(Math.round(prob * 100));
          opts.onFrameProcessed?.(event);

          if (prob >= opts.positiveSpeechThreshold) {
            lastSpeechAtRef.current = Date.now();
          }
        } else if (event.msg === Message.VADMisfire) {
          speechActiveRef.current = false;
          opts.onVADMisfire?.();
        } else if (event.msg === Message.SpeechStart) {
          speechActiveRef.current = true;
          lastSpeechAtRef.current = Date.now();
          opts.onSpeechStart?.();
        } else if (event.msg === Message.SpeechRealStart) {
          opts.onSpeechRealStart?.();
        } else if (event.msg === Message.SpeechEnd) {
          // Silero detected end of a speech segment
          speechActiveRef.current = false;
          opts.onSpeechEnd?.(event.audio);
        }
      });
    }
  }, [opts]);

  // ── Backend-originated timeout watcher ─────────────────────────────
  const startTimeoutWatcher = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const check = () => {
      if (stopRequestedRef.current) return;

      const now = Date.now();
      const elapsed = recordingStartRef.current ? now - recordingStartRef.current : 0;
      const silenceMs = lastSpeechAtRef.current ? now - lastSpeechAtRef.current : 0;

      if (opts.maxRecordingMs && elapsed >= opts.maxRecordingMs) {
        stopRequestedRef.current = true;
        opts.onMaxDuration?.();
        return;
      }

      if (
        opts.noSpeechTimeoutMs &&
        !speechActiveRef.current &&
        elapsed >= opts.noSpeechTimeoutMs
      ) {
        stopRequestedRef.current = true;
        opts.onNoSpeech?.();
        return;
      }

      if (
        opts.silenceGapMs &&
        silenceMs >= opts.silenceGapMs &&
        speechActiveRef.current
      ) {
        stopRequestedRef.current = true;
        opts.onSilenceGap?.();
        return;
      }

      rafRef.current = requestAnimationFrame(check);
    };

    rafRef.current = requestAnimationFrame(check);
  }, [opts]);

  // ── Attach stream and start VAD processing ─────────────────────────
  const attachStream = useCallback(async (stream, audioContextSampleRate = 48000) => {
    stopRequestedRef.current = false;
    speechActiveRef.current = false;
    lastSpeechAtRef.current = Date.now();
    recordingStartRef.current = Date.now();
    inputBufferRef.current = [];
    inputSampleCountRef.current = 0;
    processingRef.current = false;

    const fp = await loadFrameProcessor();
    if (!fp) {
      opts.onVADLoadError?.();
      return false;
    }

    // Create AudioContext
    const audioCtx = new AudioContext({ sampleRate: audioContextSampleRate });
    audioCtxRef.current = audioCtx;

    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(audioCtx.destination); // keep context alive

    // Use ScriptProcessorNode to receive audio chunks.
    // The chunk size (bufferSize) determines how often onaudioprocess fires.
    // bufferSize must be one of: 256, 512, 1024, 2048, 4096, 8192, 16384
    // We use 2048 as a reasonable default.
    const BUFFER_SIZE = 2048;
    const scriptNode = audioCtx.createScriptProcessor(BUFFER_SIZE, 1, 1);
    scriptNodeRef.current = scriptNode;

    const srcSamplesNeeded = Math.round(1536 * audioContextSampleRate / 16000);
    const drainBufferedSamples = async () => {
      if (processingRef.current || stopRequestedRef.current) return;
      processingRef.current = true;
      try {
        while (!stopRequestedRef.current && inputSampleCountRef.current >= srcSamplesNeeded) {
          await processBufferedSamples(audioContextSampleRate);
        }
      } finally {
        processingRef.current = false;
      }
    };

    scriptNode.onaudioprocess = (e) => {
      if (stopRequestedRef.current) return;

      const inputData = e.inputBuffer.getChannelData(0);
      // Accumulate into buffer
      inputBufferRef.current.push(new Float32Array(inputData));
      inputSampleCountRef.current += inputData.length;

      // Silero needs 1536 samples at 16kHz. Accumulate until we have enough
      // at the target 16kHz rate.
      // Time to fill 1536 samples at 16kHz = 96ms.
      // At srcRate, that's 96ms * srcRate / 1000 samples.
      if (inputSampleCountRef.current >= srcSamplesNeeded) {
        void drainBufferedSamples();
      }
    };

    source.connect(scriptNode);
    scriptNode.connect(audioCtx.destination);

    // Activate the frame processor
    fp.resume();

    // Start backend-originated timeout watcher as fallback
    startTimeoutWatcher();

    setVadState('active');
    return true;
  }, [loadFrameProcessor, processBufferedSamples, opts, startTimeoutWatcher]);

  // ── Detach / stop ───────────────────────────────────────────────────
  const detach = useCallback(async () => {
    stopRequestedRef.current = true;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (scriptNodeRef.current) {
      try { scriptNodeRef.current.disconnect(); } catch { /* ignore */ }
      scriptNodeRef.current = null;
    }

    if (audioCtxRef.current) {
      try { await audioCtxRef.current.close(); } catch { /* ignore */ }
      audioCtxRef.current = null;
    }

    inputBufferRef.current = [];
    inputSampleCountRef.current = 0;
    processingRef.current = false;
    streamRef.current = null;

    if (frameProcessorRef.current) {
      try { frameProcessorRef.current.pause(() => {}); } catch { /* ignore */ }
    }

    setVadState('ready');
    setSpeechProbability(0);
  }, []);

  // ── Destroy (release model memory) ────────────────────────────────
  const destroy = useCallback(async () => {
    await detach();
    frameProcessorRef.current = null;
    messageRef.current = null;
  }, [detach]);

  // ── API ─────────────────────────────────────────────────────────────
  return {
    vadState,
    vadError,
    speechProbability,
    attachStream,
    detach,
    destroy,
    isActive: vadState === 'active',
    isReady: vadState === 'ready' || vadState === 'active',
    loadFrameProcessor,  // call to preload model on mount
  };
}
