/**
 * StatCard - Dashboard stat card showing streak, hours, score etc.
 */
export default function StatCard({ icon, iconBg, iconColor, label, value, description, onClick, variant = 'practice' }) {
  const variantClass = {
    streak: 'stat-card--streak',
    practice: 'stat-card--practice',
    score: 'stat-card--score',
    courses: 'stat-card--courses',
  }[variant] || 'stat-card--practice';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`stat-card ${variantClass} card-lumen w-full text-left rounded-2xl p-6 relative overflow-hidden cursor-pointer transition-all`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`stat-icon w-12 h-12 rounded-2xl ${iconBg || 'icon-tile-deep'} ${iconColor || 'text-white'} flex items-center justify-center shadow-sm`}>
          <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            {icon}
          </span>
        </div>
        <span className="badge badge-primary">
          {label}
        </span>
      </div>
      <h3 className="text-h3 font-heading font-semibold text-on-surface mb-1">{value}</h3>
      <p className="text-body-sm text-on-surface-variant">{description}</p>
    </button>
  );
}
