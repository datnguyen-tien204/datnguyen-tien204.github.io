import { useRef, useState, useCallback, useEffect } from 'react';

export function useCamera() {
  const videoRef    = useRef(null);
  const canvasRef   = useRef(null);
  const streamRef   = useRef(null);
  const intervalRef = useRef(null);

  const [active, setActive]     = useState(false);
  const [error, setError]       = useState(null);

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setActive(true);
      setError(null);
    } catch (e) {
      setError(e.message || 'Cannot access camera');
    }
  }, []);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    clearInterval(intervalRef.current);
    setActive(false);
  }, []);

  // Capture single frame as base64 JPEG
  const captureFrame = useCallback(() => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !active) return null;

    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    // Strip the data:image/jpeg;base64, prefix
    return canvas.toDataURL('image/jpeg', 0.7).split(',')[1];
  }, [active]);

  // Start sending frames on interval; calls onFrame(base64) each tick
  const startCapture = useCallback((onFrame, intervalMs = 2000) => {
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      const frame = captureFrame();
      if (frame) onFrame(frame);
    }, intervalMs);
  }, [captureFrame]);

  const stopCapture = useCallback(() => {
    clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    return () => {
      clearInterval(intervalRef.current);
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  return { videoRef, canvasRef, active, error, start, stop, captureFrame, startCapture, stopCapture };
}
