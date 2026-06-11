/**
 * RoleCard - Card for selecting interview role (Frontend Dev, PM, Data Scientist).
 */
export default function RoleCard({ icon, title, description, selected, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`card card-lumen rounded-2xl p-6 cursor-pointer relative overflow-hidden transition-all duration-200 ${
        selected
          ? 'border-2 border-primary bg-primary-light selection-glow'
          : 'hover:border-primary/20 hover:shadow-md group'
      }`}
    >
      {selected && (
        <div className="absolute top-0 right-0 bg-primary text-on-primary p-1 rounded-bl-lg">
          <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
        </div>
      )}
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
        selected ? 'icon-tile-deep' : 'bg-surface text-on-surface-variant group-hover:icon-tile-ocean group-hover:text-white'
      } transition-colors`}>
        <span className="material-symbols-outlined text-2xl">{icon}</span>
      </div>
      <h3 className="text-h3 font-heading font-semibold text-on-surface text-lg mb-1">{title}</h3>
      <p className="text-body-sm text-on-surface-variant">{description}</p>
    </div>
  );
}
