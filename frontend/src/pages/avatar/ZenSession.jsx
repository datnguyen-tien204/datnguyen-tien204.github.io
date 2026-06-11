import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AIInterviewer from '../../components/avatar/interview/AIInterviewer';

const WAVEFORM_HEIGHTS = [18, 34, 24, 44, 30, 50, 28, 40, 22, 46, 32, 52, 26, 42, 20, 38, 30, 48, 24, 36];

/**
 * ZenSession - Real interview simulation WITHOUT hints.
 * Receives config from ZenSetup via location.state.
 */
export default function ZenSession() {
  const location = useLocation();
  const navigate = useNavigate();
  const config = location.state || { industry: 'Tech', role: 'Developer', difficulty: 'Mid-level', duration: 30, mode: 'voice' };

  const [questionIndex, setQuestionIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(config.duration * 60);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  const intervalRef = useRef(null);

  // Timer countdown
  useEffect(() => {
    if (!isPaused && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            handleEndInterview();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [isPaused]);

  const formatTime = (seconds) => {
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const totalQuestions = config.duration === 15 ? 3 : config.duration === 30 ? 5 : 8;

  const questions = [
    `Tell me about yourself and why you're interested in ${config.role} at ${config.industry}.`,
    `Describe a challenging technical problem you faced and how you solved it.`,
    `How do you prioritize tasks when working on multiple projects?`,
    `Tell me about a time you had to collaborate with a difficult team member.`,
    `Where do you see yourself in 3-5 years?`,
    `What questions do you have about this role or our company?`,
    `Describe a project you're most proud of.`,
    `How do you stay updated with the latest trends in ${config.industry}?`,
  ];

  const handleNextQuestion = () => {
    if (questionIndex < totalQuestions - 1) {
      setQuestionIndex((prev) => prev + 1);
    } else {
      handleEndInterview();
    }
  };

  const handleSkipQuestion = () => {
    handleNextQuestion();
  };

  const handleEndInterview = () => {
    setIsRecording(false);
    setShowEndConfirm(false);
    navigate('/zen-interview/report', {
      state: {
        config,
        questionsAnswered: questionIndex + 1,
        totalQuestions,
        duration: config.duration * 60 - timeLeft,
      },
    });
  };

  const toggleRecording = () => {
    setIsRecording((prev) => !prev);
  };

  const togglePause = () => {
    setIsPaused((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Bar */}
      <header className="glass-panel border-b border-outline-variant/70 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowEndConfirm(true)}
            className="text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
          <div>
            <h1 className="text-body-sm font-medium text-on-surface">Zen Interview</h1>
            <p className="text-xs text-on-surface-variant">
              {config.industry} • {config.role} • {config.difficulty}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Question counter */}
          <div className="text-center">
            <div className="text-xs text-on-surface-variant">Question</div>
            <div className="text-body-lg font-semibold text-on-surface">
              {questionIndex + 1} / {totalQuestions}
            </div>
          </div>

          {/* Timer */}
          <div className={`text-center px-4 py-2 rounded-lg ${timeLeft < 60 ? 'bg-error/10 text-error' : 'bg-surface-container text-on-surface'}`}>
            <div className="text-xs text-on-surface-variant">Time Left</div>
            <div className="text-body-lg font-semibold tabular-nums">
              {formatTime(timeLeft)}
            </div>
          </div>

          {/* Mode indicator */}
          <div className="flex items-center gap-2 text-on-surface-variant">
            <span className="material-symbols-outlined text-xl">
              {config.mode === 'voice' ? 'mic' : 'keyboard'}
            </span>
            <span className="text-xs capitalize">{config.mode}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-grow flex flex-col items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-3xl">
          {/* AI Interviewer Card */}
          <AIInterviewer
            question={questions[questionIndex]}
            questionNumber={questionIndex + 1}
            totalQuestions={totalQuestions}
            elapsed={formatTime(config.duration * 60 - timeLeft)}
            isRecording={isRecording}
          />

          {/* Recording Controls */}
          <div className="mt-8 flex flex-col items-center gap-4">
            {/* Waveform visualization placeholder */}
            {isRecording && (
              <div className="w-full h-16 bg-surface-container rounded-xl flex items-center justify-center gap-1 px-4">
                {[...Array(20)].map((_, i) => (
                  <div
                    key={i}
                    className="w-1 bg-primary rounded-full animate-pulse"
                    style={{
                      height: `${WAVEFORM_HEIGHTS[i]}px`,
                      animationDelay: `${i * 50}ms`,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Control buttons */}
            <div className="flex items-center gap-4">
              <button
                onClick={togglePause}
                className="w-14 h-14 rounded-full bg-surface border border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors"
                title={isPaused ? 'Resume' : 'Pause'}
              >
                <span className="material-symbols-outlined">
                  {isPaused ? 'play_arrow' : 'pause'}
                </span>
              </button>

              <button
                onClick={toggleRecording}
                className={`w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-[0_18px_42px_rgba(12,35,64,0.18)] ${
                  isRecording
                    ? 'bg-error text-on-error hover:bg-error/90 ring-8 ring-[rgba(220,38,38,0.14)]'
                    : 'bg-[image:var(--gradient-deep)] text-on-primary hover:scale-[1.02] ring-8 ring-[rgba(45,138,158,0.12)]'
                }`}
                title={isRecording ? 'Stop' : 'Start Recording'}
              >
                {isRecording ? (
                  <span className="material-symbols-outlined text-3xl">stop</span>
                ) : (
                  <span className="material-symbols-outlined text-3xl">mic</span>
                )}
              </button>

              <button
                onClick={handleSkipQuestion}
                className="w-14 h-14 rounded-full bg-surface border border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors"
                title="Skip Question"
              >
                <span className="material-symbols-outlined">skip_next</span>
              </button>
            </div>

            <p className="text-body-sm text-on-surface-variant">
              {isRecording ? 'Recording... Tap to stop' : 'Tap to start recording your answer'}
            </p>
          </div>
        </div>
      </div>

      {/* End Interview Button */}
      <div className="p-4 border-t border-outline-variant bg-surface">
        <div className="flex justify-between items-center max-w-3xl mx-auto">
          <button
            onClick={() => setShowEndConfirm(true)}
            className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
          >
            End Interview Early
          </button>
          <button
            onClick={handleNextQuestion}
            className="bg-primary text-on-primary px-6 py-3 rounded-xl font-medium flex items-center gap-2 hover:bg-on-primary-fixed-variant transition-colors"
          >
            {questionIndex < totalQuestions - 1 ? 'Next Question' : 'Finish'}
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
        </div>
      </div>

      {/* End Confirmation Modal */}
      {showEndConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface-container-lowest rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-h3 font-heading font-semibold text-on-surface mb-2">
              End Interview?
            </h3>
            <p className="text-body-sm text-on-surface-variant mb-6">
              You've answered {questionIndex + 1} of {totalQuestions} questions.
              Are you sure you want to end the interview?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowEndConfirm(false)}
                className="flex-1 py-3 rounded-xl border border-outline-variant text-on-surface font-medium hover:bg-surface-container transition-colors"
              >
                Continue
              </button>
              <button
                onClick={handleEndInterview}
                className="flex-1 py-3 rounded-xl bg-error text-on-error font-medium hover:bg-error/90 transition-colors"
              >
                End Interview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
