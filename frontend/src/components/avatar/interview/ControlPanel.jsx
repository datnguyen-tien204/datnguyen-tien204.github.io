/**
 * ControlPanel - Recording controls for interview sessions.
 * Used in both Practice and Zen modes.
 */
export default function ControlPanel({ showHintToggle = true }) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-soft p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-body-lg text-on-surface font-semibold">Your Response</span>
        {showHintToggle && (
          <label className="flex items-center cursor-pointer gap-3">
            <span className="text-body-sm text-on-surface-variant font-medium">Show Hint</span>
            <div className="relative">
              <div className="block bg-primary w-12 h-6 rounded-full transition-colors" />
              <div className="dot absolute right-1 top-1 bg-white w-4 h-4 rounded-full transition-transform" />
            </div>
          </label>
        )}
      </div>
      <button className="w-full bg-primary text-on-primary text-body-lg font-semibold py-4 px-6 rounded-lg flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(0,0,0,0.15)] hover:bg-surface-tint transition-all focus:outline-none focus:ring-4 focus:ring-primary/20 group">
        <span className="material-symbols-outlined text-2xl group-hover:scale-110 transition-transform">mic</span>
        Record Answer
      </button>
      <button className="w-full bg-surface-container-lowest border border-outline text-on-surface text-body-md font-medium py-3 px-6 rounded-lg hover:bg-surface-container-low transition-colors focus:outline-none focus:ring-2 focus:ring-outline/50">
        Skip Question
      </button>
    </div>
  );
}
