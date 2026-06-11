/**
 * AIInterviewer - The AI avatar display with chat bubble for interview questions.
 */
export default function AIInterviewer({ question, questionNumber, totalQuestions, elapsed }) {
  return (
    <section className="flex flex-col h-[600px] lg:h-[calc(100vh-160px)] bg-white border border-outline-variant/70 rounded-[28px] shadow-[0_24px_60px_rgba(12,35,64,0.1)] overflow-hidden relative">
      {/* Top Status Bar */}
      <div className="flex justify-between items-center px-6 py-4 border-b border-outline-variant/70 bg-[color:var(--surface-tint)]">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#6cf8bb] animate-pulse" />
          <span className="text-label-caps font-semibold uppercase text-on-surface-variant tracking-wider text-[12px]">
            Behavioral Question {questionNumber}/{totalQuestions}
          </span>
        </div>
        <div className="flex gap-2">
          <span className="bg-surface-container-low text-on-surface-variant text-label-caps font-semibold px-3 py-1 rounded-full border border-outline-variant text-[12px]">
            {elapsed} Elapsed
          </span>
        </div>
      </div>

      {/* Interviewer Display Area */}
      <div className="flex-grow flex flex-col p-6 lg:p-10 relative bg-[#fafafa]">
        {/* AI Avatar */}
        <div className="flex flex-col items-center justify-center mb-10">
          <div className="w-20 h-20 icon-tile-deep rounded-full flex items-center justify-center shadow-lg mb-4 border-4 border-white z-10 relative">
            <span className="material-symbols-outlined text-4xl text-on-primary">record_voice_over</span>
            <div className="absolute inset-0 rounded-full border-2 border-primary opacity-30 scale-125 animate-ping" />
          </div>
          <span className="text-body-md text-on-surface font-semibold">Alex (AI Interviewer)</span>
        </div>

        {/* Chat Bubble */}
        <div className="bg-white border border-outline-variant/70 rounded-[24px] rounded-tl-none p-6 shadow-[0_12px_28px_rgba(12,35,64,0.08)] max-w-[90%] md:max-w-[80%] relative z-10 self-center lg:self-start lg:ml-10">
          <p className="text-h3 font-heading font-semibold text-on-surface leading-snug">
            "{question}"
          </p>
        </div>

        {/* Audio Waveform */}
        <div className="absolute bottom-0 left-0 w-full h-32 flex items-end justify-center pb-10 opacity-80 pointer-events-none"
          style={{ background: 'linear-gradient(to top, color-mix(in oklab, var(--mist) 22%, white), transparent)' }}>
          <div className="flex items-end justify-center h-16 w-full max-w-md px-6">
            {[4, 8, 12, 6, 16, 10, 5, 14, 7, 11, 4, 9, 14, 6, 3].map((h, i) => (
              <div
                key={i}
                className={`wave-bar bg-primary ${i % 3 === 0 ? 'bg-primary-fixed-dim' : ''}`}
                style={{ height: `${h * 4}px` }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
