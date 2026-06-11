import { useNavigate } from 'react-router-dom';

/**
 * ExperienceCard - Card for explore experience items on dashboard and explore page.
 */
export default function ExperienceCard({ id, image, category, categoryColor, title, description, duration, gradient }) {
  const navigate = useNavigate();
  const normalizedCategory = String(category || '').toLowerCase();
  const categoryClass = normalizedCategory.includes('technical')
    ? 'badge-technical'
    : normalizedCategory.includes('system')
      ? 'badge-sysdesign'
      : normalizedCategory.includes('communication')
        ? 'badge-communication'
        : 'badge-behavioral';
  const thumbnailClass = normalizedCategory.includes('technical')
    ? 'thumbnail-category-technical'
    : normalizedCategory.includes('system')
      ? 'thumbnail-category-sysdesign'
      : normalizedCategory.includes('communication')
        ? 'thumbnail-category-communication'
        : 'thumbnail-category-behavioral';

  return (
    <div
      onClick={() => navigate(`/experience/${id}`)}
      className="card card-interactive card-lumen rounded-2xl p-1 relative group cursor-pointer overflow-hidden flex flex-col transition-all"
    >
      <div className={`h-32 w-full ${image ? '' : `thumbnail-placeholder ${thumbnailClass}`} rounded-lg mb-4 relative overflow-hidden`}>
        {image && (
          <img
            alt={category}
            className="w-full h-full object-cover opacity-80 mix-blend-multiply"
            src={image}
          />
        )}
        <div className={`absolute top-3 left-3 badge ${categoryClass}`}>
          {category}
        </div>
      </div>
      <div className="px-4 pb-5 flex-1 flex flex-col">
        <h3 className="text-h3 font-heading font-semibold text-on-surface mb-2 line-clamp-2 leading-snug">{title}</h3>
        <p className="text-body-sm text-on-surface-variant mb-4 flex-1">{description}</p>
        <div className="flex items-center justify-between mt-auto">
          <span className="text-label-sm font-semibold text-outline flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">schedule</span> {duration}
          </span>
          <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface group-hover:bg-[var(--ocean)] group-hover:text-on-primary transition-colors">
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </div>
        </div>
      </div>
    </div>
  );
}
