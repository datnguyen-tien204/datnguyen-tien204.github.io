/**
 * HintsPanel - STAR method hints panel for practice sessions.
 * Not used in Zen Interview mode.
 */
export default function HintsPanel() {
  const starItems = [
    { letter: 'S', title: 'Situation', hint: 'Briefly set the scene. What was the project? What were the initial constraints or tight deadlines?' },
    { letter: 'T', title: 'Task', hint: 'What was your specific role and responsibility in overcoming this challenge?' },
    { letter: 'A', title: 'Action', hint: 'Detail the precise steps you took. Mention how you handled shifting requirements (e.g., agile adjustments, communication).' },
    { letter: 'R', title: 'Result', hint: 'Quantify the outcome. Did you meet the deadline? What was the positive impact?' },
  ];

  return (
    <div className="bg-surface-container border-2 border-primary-fixed rounded-xl p-6 flex flex-col max-h-[420px] lg:max-h-[520px]">
      <div className="flex items-center gap-2 mb-4 pb-4 border-b border-primary-fixed-dim shrink-0">
        <span className="material-symbols-outlined text-primary text-xl">lightbulb</span>
        <h3 className="text-h3 font-heading font-semibold text-on-surface">Sample Hints</h3>
      </div>
      <div className="min-h-0 overflow-y-auto pr-2">
        <p className="text-body-md text-on-surface-variant mb-4">
          For behavioral questions regarding challenges, structure your answer using the <strong>STAR</strong> method:
        </p>
        <ul className="space-y-4 text-body-md text-on-surface">
          {starItems.map((item) => (
            <li key={item.letter} className="flex gap-4 bg-surface-container-lowest p-4 rounded-lg shadow-sm border border-surface-variant">
              <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold shrink-0">
                {item.letter}
              </div>
              <div>
                <span className="font-semibold block mb-1">{item.title}</span>
                <span className="text-on-surface-variant text-sm">{item.hint}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
