import { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import { WS_BASE } from '../services/api';

export function usePracticeWS(sessionId) {
  const wsRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef({});

  const connect = useCallback((config = {}) => {
    if (!sessionId) return;
    // Guard: không tạo kết nối mới nếu đã có kết nối đang mở hoặc đang kết nối
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const ws = new WebSocket(`${WS_BASE}/ws/practice/${sessionId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      console.log('[practice-ws] Connected');

      // Send start config if provided
      if (Object.keys(config).length > 0) {
        ws.send(JSON.stringify({ type: 'start', ...config }));
      }
    };

    ws.onclose = () => {
      setConnected(false);
      console.log('[practice-ws] Disconnected');
    };

    ws.onerror = (e) => console.error('[practice-ws] Error', e);

    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        console.log('[practice-ws] Received:', data.event);

        // Call registered listener
        const fn = listenersRef.current[data.event];
        if (fn) fn(data.payload, data);

        // Call 'message' listener for all messages
        const allFn = listenersRef.current['message'];
        if (allFn) allFn(data, data);
      } catch(e) {
        console.error('[practice-ws] parse error', e);
      }
    };
  }, [sessionId]);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  const on = useCallback((eventType, fn) => {
    listenersRef.current[eventType] = fn;
    return () => { delete listenersRef.current[eventType]; };
  }, []);

  const send = useCallback((type, extra = {}) => {
    if (wsRef.current?.readyState === WebSocket.OPEN)
      wsRef.current.send(JSON.stringify({ type, ...extra }));
  }, []);

  const startPractice = useCallback((config = {}) => {
    send('start', config);
  }, [send]);

  const submitAnswer = useCallback((text, audioB64 = null, duration = 0) => {
    send('answer', { text, audio: audioB64, duration });
  }, [send]);

  const skipQuestion = useCallback(() => {
    send('skip');
  }, [send]);

  const endSession = useCallback(() => {
    send('end_session');
  }, [send]);

  const sendPing = useCallback(() => {
    send('ping');
  }, [send]);

  // Keepalive
  useEffect(() => {
    if (!connected) return;
    const t = setInterval(sendPing, 20000);
    return () => clearInterval(t);
  }, [connected, sendPing]);

  // Cleanup on unmount
  useEffect(() => () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  return useMemo(() => ({
    connect,
    disconnect,
    connected,
    on,
    send,
    startPractice,
    submitAnswer,
    skipQuestion,
    endSession,
    sendPing,
  }), [connect, disconnect, connected, on, send, startPractice, submitAnswer, skipQuestion, endSession, sendPing]);
}
