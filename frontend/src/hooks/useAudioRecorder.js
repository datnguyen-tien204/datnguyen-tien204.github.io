import { useCallback, useRef, useState, useEffect } from 'react';

/**
 * useAudioRecorder — lightweight audio recording hook with RMS energy-based
 * silence detection.
 *
 * NOTE: For interview/practice pages, prefer using useSileroVAD directly
 * for ML-based voice activity detection. This hook is kept for simple
 * cases that don't need Silero VAD.
 *
 * @param {Object} options
 * @param {Function} options.onAutoStop - called when silence is detected
 * @param {number} options.silenceThreshold - RMS threshold for voice (default 0.015)
 * @param {number} options.silenceDurationMs - silence duration to trigger auto-stop (default 2000ms)
 */
export function useAudioRecorder(options = {}) {
  const {
    onAutoStop,
    silenceThreshold = 0.015,
    silenceDurationMs = 2000,
  } = options;

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);
  const chunksRef = useRef([]);
  const startTimeRef = useRef(null);
  const lastVoiceAtRef = useRef(null);
  const stopReasonRef = useRef('manual');
  const mountedRef = useRef(true);
  const stopPromiseRef = useRef(null);
  const silenceTimerRef = useRef(null);

  const [recording, setRecording] = useState(false);
  const [error, setError] = useState(null);
  const [audioLevel, setAudioLevel] = useState(0);

  const clearMonitor = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    lastVoiceAtRef.current = null;
    analyserRef.current = null;
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  }, []);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const stop = useCallback((reason = 'manual') => {
    const mr = mediaRecorderRef.current;
    if (stopPromiseRef.current) {
      return stopPromiseRef.current;
    }
    if (!mr || mr.state === 'inactive') {
      clearMonitor();
      stopStream();
      if (mountedRef.current) {
        setRecording(false);
        setAudioLevel(0);
      }
      return Promise.resolve(null);
    }

    stopReasonRef.current = reason;
    clearMonitor();

    stopPromiseRef.current = new Promise((resolve) => {
      const duration = startTimeRef.current ? (Date.now() - startTimeRef.current) / 1000 : 0;

      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result.split(',')[1];
          stopStream();
          mediaRecorderRef.current = null;
          chunksRef.current = [];
          startTimeRef.current = null;
          stopPromiseRef.current = null;
          if (mountedRef.current) {
            setRecording(false);
            setAudioLevel(0);
          }
          resolve({ base64, duration, blob });
        };
        reader.readAsDataURL(blob);
      };

      try {
        mr.stop();
      } catch {
        stopPromiseRef.current = null;
        clearMonitor();
        stopStream();
        mediaRecorderRef.current = null;
        chunksRef.current = [];
        startTimeRef.current = null;
        if (mountedRef.current) {
          setRecording(false);
          setAudioLevel(0);
        }
        resolve(null);
      }
    });

    return stopPromiseRef.current;
  }, [clearMonitor, stopStream]);

  const start = useCallback(async () => {
    try {
      clearMonitor();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });
      
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      chunksRef.current = [];
      startTimeRef.current = Date.now();
      stopReasonRef.current = 'manual';
      lastVoiceAtRef.current = Date.now();

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? { mimeType: 'audio/webm;codecs=opus' }
        : undefined;
      const mr = mimeType ? new MediaRecorder(stream, mimeType) : new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      streamRef.current = stream;

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.start(250);
      setRecording(true);
      setError(null);
      setAudioLevel(0);

      // Voice activity detection via RMS energy
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioContextCtor && onAutoStop) {
        const audioContext = new AudioContextCtor();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.8;
        audioContextRef.current = audioContext;
        analyserRef.current = analyser;

        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);
        const samples = new Uint8Array(analyser.fftSize);

        const monitor = () => {
          if (!mountedRef.current || !mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') {
            return;
          }

          const currentAnalyser = analyserRef.current;
          if (!currentAnalyser) return;

          currentAnalyser.getByteTimeDomainData(samples);
          let sumSquares = 0;
          for (let i = 0; i < samples.length; i++) {
            const normalized = (samples[i] - 128) / 128;
            sumSquares += normalized * normalized;
          }

          const rms = Math.sqrt(sumSquares / samples.length);
          const level = Math.min(100, Math.round(rms * 500));
          setAudioLevel(level);

          if (rms >= silenceThreshold) {
            lastVoiceAtRef.current = Date.now();
          }

          // Check for silence
          if (
            lastVoiceAtRef.current &&
            Date.now() - lastVoiceAtRef.current >= silenceDurationMs &&
            stopReasonRef.current !== 'silence'
          ) {
            stopReasonRef.current = 'silence';
            void stop('silence').then((result) => {
              if (result && typeof onAutoStop === 'function' && mountedRef.current) {
                onAutoStop(result);
              }
            });
            return;
          }

          rafRef.current = requestAnimationFrame(monitor);
        };

        rafRef.current = requestAnimationFrame(monitor);
      }
    } catch (e) {
      setError(e.message || 'Cannot access microphone');
      setRecording(false);
    }
  }, [clearMonitor, onAutoStop, silenceDurationMs, silenceThreshold, stop]);

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearMonitor();
      stopStream();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      mediaRecorderRef.current = null;
      chunksRef.current = [];
    };
  }, [clearMonitor, stopStream]);

  return { 
    recording, 
    error,
    audioLevel,
    start, 
    stop,
    isSupported: typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia,
  };
}
