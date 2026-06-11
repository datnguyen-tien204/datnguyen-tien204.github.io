/**
 * TrackCard - Card for practice track items (Behavioral, Technical, etc.)
 */
export default function TrackCard({ icon, iconBg, iconTextColor, title, description, progress, total, status, onAction }) {
  const percent = total > 0 ? Math.round((progress / total) * 100) : 0;

  const statusBadge = () => {
    switch (status) {
      case 'in-progress':
        return <span className="badge badge-primary uppercase tracking-wider">In Progress</span>;
      case 'completed':
        return (
          <span className="badge badge-technical uppercase tracking-wider">
            <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span> Completed
          </span>
        );
      case 'locked':
        return (
          <span className="badge uppercase tracking-wider bg-surface text-on-surface-variant border-outline-variant">
            <span className="material-symbols-outlined text-xs">lock</span> Locked
          </span>
        );
      default:
        return <span className="badge uppercase tracking-wider bg-white text-on-surface-variant border-outline-variant">Not Started</span>;
    }
  };

  const actionButton = () => {
    switch (status) {
      case 'in-progress':
        return (
          <button onClick={onAction} className="btn btn-primary w-full">
            Continue Track
          </button>
        );
      case 'completed':
        return (
          <button onClick={onAction} className="btn btn-secondary w-full">
            Review Track
          </button>
        );
      case 'locked':
        return (
          <button disabled className="btn btn-ghost w-full cursor-not-allowed">
            Locked
          </button>
        );
      default:
        return (
          <button onClick={onAction} className="btn btn-secondary w-full">
            Start Track
          </button>
        );
    }
  };

  const isLocked = status === 'locked';

  return (
    <div className="card card-interactive card-lumen rounded-2xl p-6 flex flex-col transition-all">
      <div className="flex justify-between items-start mb-4">
        <div className={`w-12 h-12 ${iconBg || 'icon-tile-deep'} rounded-xl flex items-center justify-center ${iconTextColor || 'text-white'} ${isLocked ? 'opacity-50' : ''}`}>
          <span className="material-symbols-outlined text-3xl">{icon}</span>
        </div>
        {statusBadge()}
      </div>
      <h3 className={`text-h3 font-heading font-semibold text-on-surface mb-1 ${isLocked ? 'opacity-70' : ''}`}>{title}</h3>
      <p className={`text-body-sm text-on-surface-variant mb-6 flex-1 ${isLocked ? 'opacity-70' : ''}`}>{description}</p>
      <div className={`mb-6 ${isLocked ? 'opacity-50' : ''}`}>
        <div className="flex justify-between text-label-caps font-semibold uppercase text-on-surface-variant mb-1 text-[12px] tracking-wider">
          <span>{status === 'locked' ? 'Requires Fundamentals' : `${progress}/${total} Completed`}</span>
          {status !== 'locked' && <span>{percent}%</span>}
        </div>
        <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${status === 'completed' ? 'bg-technical' : 'bg-primary'}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
      {actionButton()}
    </div>
  );
}
