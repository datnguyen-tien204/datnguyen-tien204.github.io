import { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import { WS_BASE, withWsToken } from '../services/api';

export function useInterviewWS(sessionId) {
  const wsRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef({});

  const connect = useCallback(() => {
    if (!sessionId) return;
    // Guard: không tạo kết nối mới nếu đã có kết nối đang mở hoặc đang kết nối
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    const ws = new WebSocket(withWsToken(`${WS_BASE}/ws/${sessionId}`));
    wsRef.current = ws;
    ws.onopen    = () => { setConnected(true); console.log('[ws] Connected'); };
    ws.onclose   = () => { setConnected(false); };
    ws.onerror   = (e) => console.error('[ws] Error', e);
    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        const fn = listenersRef.current[data.event];
        if (fn) fn(data.payload, data);
      } catch(e) { console.error('[ws] parse error', e); }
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

  const sendAnswer = useCallback((questionId, text, audiob64=null, duration=0) =>
    send('answer', { question_id: questionId, text, audio: audiob64, duration }), [send]);
  const sendFrame  = useCallback((b64) => send('frame', { data: b64 }), [send]);
  const sendPing   = useCallback(() => send('ping'), [send]);
  const sendEnd    = useCallback(() => send('end_session'), [send]);

  // Keepalive
  useEffect(() => {
    if (!connected) return;
    const t = setInterval(sendPing, 20000);
    return () => clearInterval(t);
  }, [connected, sendPing]);

  useEffect(() => () => wsRef.current?.close(), []);

  return useMemo(() => ({
    connect,
    disconnect,
    connected,
    on,
    send,
    sendAnswer,
    sendFrame,
    sendEnd,
  }), [connect, disconnect, connected, on, send, sendAnswer, sendFrame, sendEnd]);
}
