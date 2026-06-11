import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Camera,
  CameraOff,
  Clock,
  Loader,
  Mic,
  Send,
  Square,
  Volume2,
  X,
  CheckCircle,
  Sparkles,
} from 'lucide-react';
import { getSession } from '../services/api';
import InterviewerAvatar from '../components/InterviewerAvatar';
import NLPFeedback from '../components/NLPFeedback';
import CVOverlay from '../components/CVOverlay';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { useCamera } from '../hooks/useCamera';
import { useInterviewWS } from '../hooks/useInterviewWS';
import { useTTSPlayer } from '../hooks/useTTSPlayer';

function useTimer(active) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => setSecs((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
}

const PHASES = [
  { id: 'warmup', label: 'Warmup', color: '#1a4a6e' },
  { id: 'behavioral', label: 'Behavioral', color: '#2d8a9e' },
  { id: 'deep', label: 'Technical', color: '#ec4899' },
  { id: 'wrapup', label: 'Wrap-up', color: '#10b981' },
];

function PhaseIndicator({ current, questionsAsked, maxQuestions }) {
  const currentIndex = PHASES.findIndex(p => p.id === current);
  
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
      {PHASES.map((phase, index) => {
        const isCompleted = index < currentIndex;
        const isActive = index === currentIndex;
        return (
          <div key={phase.id} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 600,
                borderRadius: 'var(--radius-full)',
                background: isActive ? phase.color : isCompleted ? 'var(--success)' : 'var(--bg-secondary)',
                color: isActive || isCompleted ? 'white' : 'var(--text-tertiary)',
                transition: 'all 0.3s ease',
                boxShadow: isActive ? `0 4px 12px ${phase.color}40` : 'none',
              }}
            >
              {phase.label}
            </div>
            {index < PHASES.length - 1 && (
              <div style={{
                width: '32px',
                height: '2px',
                background: isCompleted ? 'var(--success)' : 'var(--border-light)',
                borderRadius: '1px',
              }} />
            )}
          </div>
        );
      })}
      <div style={{
        marginLeft: 'auto',
        padding: '8px 16px',
        fontSize: '13px',
        fontWeight: 600,
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--radius-full)',
        color: 'var(--text-secondary)',
      }}>
        {questionsAsked}/{maxQuestions} questions
      </div>
    </div>
  );
}

export default function InterviewPageEditorial() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const ws = useInterviewWS(sessionId);
  const { connect, disconnect, connected, on, sendFrame, sendAnswer, sendEnd } = ws;
  const cam = useCamera();
  const { stopCapture } = cam;
  const timer = useTimer(Boolean(sessionId));

  const [sessionMeta, setSessionMeta] = useState(null);
  const [phase, setPhase] = useState('warmup');
  const [qAsked, setQAsked] = useState(0);
  const [maxQ, setMaxQ] = useState(8);
  const [currentQ, setCurrentQ] = useState(null);
  const [answerText, setAnswerText] = useState('');
  const [nlpResult, setNlpResult] = useState(null);
  const [cvResult, setCvResult] = useState(null);
  const [ended, setEnded] = useState(false);
  const [wrapMsg, setWrapMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [avatarState, setAvatarState] = useState('idle');
  const [compactLog, setCompactLog] = useState([]);
  const logEndRef = useRef(null);
  const submittingRef = useRef(false);
  const timeoutRefs = useRef([]);
  const tts = useTTSPlayer();
  const { speak: ttsSpeak, stop: ttsStop, speaking } = tts;
  const displayedAvatarState = speaking ? 'speaking' : avatarState;

  const clearAllTimeouts = useCallback(() => {
    for (const id of timeoutRefs.current) {
      clearTimeout(id);
    }
    timeoutRefs.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn, delay) => {
    const id = setTimeout(() => {
      timeoutRefs.current = timeoutRefs.current.filter((current) => current !== id);
      fn();
    }, delay);
    timeoutRefs.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [compactLog]);

  const pushLog = useCallback((label, message) => {
    const ts = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    setCompactLog((current) => [...current.slice(-5), { label, message, ts }]);
  }, []);

  // TTS: Speak question text via WebSocket streaming
  const speakQuestion = useCallback(async (text) => {
    if (!text) return;
    ttsStop(); // stop any previous playback
    await ttsSpeak(text);
  }, [ttsSpeak, ttsStop]);

  const submitAnswer = useCallback(async (audioResult = null) => {
    if (!currentQ || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setAvatarState('thinking');

    const audioBase64 = audioResult?.base64 || null;
    const duration = audioResult?.duration || 0;

    sendAnswer(currentQ.question_id, answerText, audioBase64, duration);
  }, [answerText, currentQ, sendAnswer]);

  const handleAutoStop = useCallback((result) => {
    pushLog('AUDIO', 'Auto stopped');
    void submitAnswer(result);
  }, [pushLog, submitAnswer]);

  const mic = useAudioRecorder({ onAutoStop: handleAutoStop });

  useEffect(() => {
    getSession(sessionId)
      .then((data) => {
        setSessionMeta(data);
        setMaxQ(data?.max_questions || 8);
      })
      .catch(() => null);
  }, [sessionId]);

  useEffect(() => {
    const unsubs = [
      on('ready', (payload) => {
        setCurrentQ(payload.question);
        setPhase(payload.phase || 'warmup');
        setLoading(false);
        setAvatarState('speaking');
        scheduleTimeout(() => setAvatarState('listening'), 2600);
        pushLog('READY', 'Session started');
        // TTS: Speak the first question
        if (payload.question?.text) {
          scheduleTimeout(() => speakQuestion(payload.question.text), 500);
        }
      }),
      on('question', (payload) => {
        setCurrentQ(payload);
        setQAsked((value) => value + 1);
        setAnswerText('');
        setSubmitting(false);
        submittingRef.current = false;
        setAvatarState('speaking');
        scheduleTimeout(() => setAvatarState('listening'), 2400);
        pushLog('Q', payload.text?.slice(0, 50) + '...');
        // TTS: Speak question
        if (payload.text) {
          scheduleTimeout(() => speakQuestion(payload.text), 300);
        }
      }),
      on('nlp_feedback', (payload) => {
        setNlpResult(payload);
        setSubmitting(false);
        submittingRef.current = false;
        setAvatarState('thinking');
        scheduleTimeout(() => setAvatarState('idle'), 1800);
        pushLog('NLP', `Score: ${payload.overall_nlp_score?.toFixed?.(1) || '0.0'}`);
      }),
      on('frame_result', (payload) => setCvResult(payload)),
      on('phase_advance', (payload) => {
        setPhase(payload.to_phase);
        pushLog('PHASE', `${payload.from_phase} → ${payload.to_phase}`);
      }),
      on('wrapup', (payload) => {
        setWrapMsg(payload.message || '');
        setAvatarState('idle');
        ttsStop();
      }),
      on('end', (payload) => {
        setEnded(true);
        submittingRef.current = false;
        stopCapture();
        ttsStop();
        pushLog('END', 'Redirecting...');
        if (payload.report_ready) {
          scheduleTimeout(() => navigate(`/report/${sessionId}`), 1800);
        }
      }),
      on('error', (payload) => pushLog('ERROR', payload.message || 'Unknown')),
    ];
    return () => {
      unsubs.forEach((unsub) => unsub && unsub());
      clearAllTimeouts();
    };
  }, [navigate, on, pushLog, sessionId, stopCapture, speakQuestion, scheduleTimeout, clearAllTimeouts, ttsStop]);

  useEffect(() => {
    const timer = setTimeout(() => connect(), 0);
    return () => { clearTimeout(timer); clearAllTimeouts(); disconnect(); };
  }, [connect, disconnect, sessionId, clearAllTimeouts]);

  useEffect(() => {
    return () => {
      clearAllTimeouts();
    };
  }, [clearAllTimeouts]);

  const toggleCamera = async () => {
    if (cam.active) { cam.stop(); return; }
    await cam.start();
    cam.startCapture((frame) => sendFrame(frame), 2000);
  };

  const toggleMic = async () => {
    if (mic.recording) {
      const result = await mic.stop();
      await submitAnswer(result);
      return;
    }
    await mic.start();
    pushLog('AUDIO', 'Recording started');
  };

  if (loading) {
    return (
      <div className="interview-layout">
        <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '24px 40px' }}>
            <div className="loading-spinner" />
            <span>Connecting to interview session...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="interview-layout">

      {/* Header */}
      <header className="interview-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            padding: '8px 16px',
            borderRadius: 'var(--radius-full)',
            background: connected ? 'var(--success-light)' : 'var(--error-light)',
            color: connected ? 'var(--success)' : 'var(--error)',
            fontSize: '13px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: connected ? 'var(--success)' : 'var(--error)',
              animation: connected ? 'pulse 2s infinite' : 'none',
            }} />
            {connected ? 'Live' : 'Connecting'}
          </div>
          <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 500 }}>
            {sessionMeta?.target_role || 'Interview'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 20px',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-full)',
            fontSize: '15px',
            fontWeight: 700,
            fontFamily: 'var(--font-display)',
          }}>
            <Clock size={16} />
            <span>{timer}</span>
          </div>

          {!ended && (
            <button className="btn btn-danger" onClick={() => sendEnd()}>
              <X size={16} />
              <span>End</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="interview-content">
        {/* Left: Question & Answer */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Phase & Question Info */}
          <div className="card" style={{ padding: '20px 24px' }}>
            <PhaseIndicator current={phase} questionsAsked={qAsked} maxQuestions={maxQ} />
          </div>

          {wrapMsg ? (
            <div className="card animate-scaleIn" style={{ display: 'grid', placeItems: 'center', textAlign: 'center', padding: '64px' }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'var(--gradient-success)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '24px',
                boxShadow: '0 8px 24px rgba(16, 185, 129, 0.3)',
              }}>
                <CheckCircle size={40} color="white" />
              </div>
              <h2 style={{ marginBottom: '12px' }}>Session Complete!</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', maxWidth: '400px' }}>{wrapMsg}</p>
              <button className="btn btn-primary btn-lg" onClick={() => navigate(`/report/${sessionId}`)}>
                <Sparkles size={18} />
                <span>View Report</span>
              </button>
            </div>
          ) : (
            <div className="question-card">
              {/* Question Header */}
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                  <span className="badge badge-primary">{currentQ?.phase || phase}</span>
                  {currentQ?.dimension && <span className="badge">{currentQ.dimension}</span>}
                  {/* TTS Button */}
                  {currentQ?.text && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => speakQuestion(currentQ.text)}
                      style={{ marginLeft: 'auto', padding: '8px 12px' }}
                      title="Read question aloud"
                    >
                      <Volume2 size={16} />
                      <span>{speaking ? 'Speaking...' : 'Listen'}</span>
                    </button>
                  )}
                </div>
                <h2 className="question-text" style={{
                  background: 'linear-gradient(135deg, var(--text-primary) 0%, var(--text-secondary) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}>
                  {currentQ?.text || 'Waiting for question...'}
                </h2>
              </div>

              {/* Answer Area */}
              <div className="answer-area">
                <textarea
                  className="answer-input"
                  value={answerText}
                  onChange={(event) => setAnswerText(event.target.value)}
                  placeholder="Type your answer here..."
                  disabled={submitting || mic.recording}
                />

                <div className="answer-actions">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {/* Voice Recording Button */}
                    <button
                      className={`btn ${mic.recording ? 'btn-danger' : 'btn-primary'}`}
                      onClick={toggleMic}
                      disabled={submitting}
                      style={{
                        padding: '12px 24px',
                        borderRadius: 'var(--radius-full)',
                        minWidth: '140px',
                        boxShadow: mic.recording ? '0 4px 12px rgba(239, 68, 68, 0.3)' : '0 4px 12px rgba(99, 102, 241, 0.3)',
                      }}
                    >
                      {mic.recording ? (
                        <>
                          <Square size={16} />
                          <span>Stop</span>
                          {/* Audio level indicator */}
                          <div style={{
                            width: '60px',
                            height: '8px',
                            background: 'rgba(255,255,255,0.3)',
                            borderRadius: '4px',
                            overflow: 'hidden',
                          }}>
                            <div style={{
                              width: `${mic.audioLevel || 0}%`,
                              height: '100%',
                              background: 'white',
                              borderRadius: '4px',
                              transition: 'width 0.1s',
                            }} />
                          </div>
                        </>
                      ) : (
                        <>
                          <Mic size={16} />
                          <span>Voice</span>
                        </>
                      )}
                    </button>
                    
                    {mic.recording && (
                      <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.8)', animation: 'pulse 1s infinite' }}>
                        Recording...
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                      className="btn btn-ghost"
                      onClick={() => setAnswerText('')}
                      disabled={submitting || mic.recording}
                    >
                      Clear
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={() => submitAnswer()}
                      disabled={submitting || mic.recording || (!answerText.trim() && !mic.recording)}
                      style={{ minWidth: '120px' }}
                    >
                      {submitting ? (
                        <Loader size={16} className="spin" />
                      ) : (
                        <>
                          <span>Submit</span>
                          <Send size={16} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Sidebar */}
        <div className="sidebar-panel">
          {/* AI Interviewer / Camera */}
          <div className="panel-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              background: 'linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)',
              padding: '20px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: '#10b981',
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                }}>
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: '#10b981',
                    animation: 'pulse 2s infinite',
                  }} />
                  HD LIVE
                </div>
                <button
                  onClick={toggleCamera}
                  style={{
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '50%',
                    color: 'white',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {cam.active ? <CameraOff size={16} /> : <Camera size={16} />}
                </button>
              </div>
              <div style={{ display: 'grid', placeItems: 'center' }}>
                {cam.active ? (
                  <CVOverlay videoRef={cam.videoRef} canvasRef={cam.canvasRef} cvResult={cvResult} active={cam.active} />
                ) : (
                  <InterviewerAvatar state={displayedAvatarState} size={200} name="AI Interviewer" />
                )}
              </div>
            </div>
          </div>

          {/* Event Log */}
          <div className="panel-card">
            <div className="panel-header">
              Activity Log
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
              {compactLog.length > 0 ? compactLog.map((entry, index) => (
                <div
                  key={`${entry.ts}-${index}`}
                  style={{
                    padding: '10px 12px',
                    background: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '12px',
                    borderLeft: '3px solid var(--primary-500)',
                  }}
                >
                  <div style={{ color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                    {entry.ts} · {entry.label}
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>{entry.message}</div>
                </div>
              )) : (
                <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', textAlign: 'center', padding: '16px' }}>
                  Activity will appear here
                </div>
              )}
              <div ref={logEndRef} />
            </div>
          </div>

          {/* Instant Feedback */}
          <div className="panel-card">
            <div className="panel-header">
              Instant Feedback
            </div>
            <NLPFeedback result={nlpResult} />
          </div>
        </div>
      </div>
    </div>
  );
}
