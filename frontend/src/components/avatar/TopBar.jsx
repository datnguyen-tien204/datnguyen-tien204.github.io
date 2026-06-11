import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/authContext';
import { useI18n } from '../../contexts/i18nContext.jsx';
import { useTour } from '../../contexts/tourContext.jsx';
import NotificationPanel from './NotificationPanel';

/**
 * TopBar - used inside MainLayout (with sidebar).
 * Has search bar, notification/help/settings buttons, and user avatar.
 */
export function TopBar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { startTour } = useTour();

  const avatarSrc = user?.avatar_url || null;
  const initial = user?.full_name ? user.full_name.charAt(0).toUpperCase() : (user?.name ? user.name.charAt(0).toUpperCase() : (user?.email ? user.email.charAt(0).toUpperCase() : 'U'));

  return (
    <>
      <header className="sticky top-0 z-50 flex justify-between items-center px-6 py-3 w-full border-b border-outline-variant/70 bg-[var(--header-bg)] backdrop-blur-xl font-body antialiased shadow-[0_8px_32px_rgba(12,35,64,0.06)]">
        <div
          className="flex items-center bg-surface/80 rounded-full px-4 py-2 w-64 border border-outline-variant/50 cursor-pointer hover:bg-surface transition-colors shadow-[0_6px_16px_rgba(12,35,64,0.05)]"
          onClick={() => navigate('/search')}
        >
          <span className="material-symbols-outlined text-outline text-[18px] mr-2">search</span>
          <input
            className="bg-transparent border-none focus:ring-0 focus:outline-none p-0 text-body-sm text-on-surface w-full placeholder:text-outline/70 cursor-pointer"
            placeholder={t('Search...')}
            type="text"
            readOnly
          />
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {/* Notification bell — managed by NotificationPanel */}
            <NotificationPanel />

            {/* Help / guided tour */}
            <button
              onClick={startTour}
              className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-primary-light hover:text-primary transition-colors"
              title={t('Help')}
            >
              <span className="material-symbols-outlined text-[20px]">help</span>
            </button>

            <button onClick={() => navigate('/profile')} className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-primary-light hover:text-primary transition-colors" title={t('Settings')}>
              <span className="material-symbols-outlined text-[20px]">settings</span>
            </button>
          </div>
          <div className="h-5 w-px bg-outline-variant" />
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="rounded-full focus:outline-none focus-visible:shadow-[0_0_0_3px_rgba(59,110,165,0.3)]"
            title={t('Open profile')}
          >
            {avatarSrc ? (
              <img
                alt="User profile"
                className="w-8 h-8 rounded-full border border-outline-variant/30 object-cover"
                src={avatarSrc}
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container text-sm font-bold border border-outline-variant/30">
                {initial}
              </span>
            )}
          </button>
        </div>
      </header>

    </>
  );
}

/**
 * ContentTopBar - used for pages without sidebar (detail, prepare, session).
 * Has back button, title, and optional action buttons.
 */
export function ContentTopBar({ title = 'InterviewAI', onBack, actions }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useI18n();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  const avatarSrc = user?.avatar_url || null;
  const initial = user?.full_name ? user.full_name.charAt(0).toUpperCase() : (user?.name ? user.name.charAt(0).toUpperCase() : (user?.email ? user.email.charAt(0).toUpperCase() : 'U'));

  return (
    <header className="sticky top-0 z-50 flex justify-between items-center px-6 py-3 w-full border-b border-outline-variant bg-[var(--header-bg)] backdrop-blur-md shadow-sm">
      <div className="flex items-center gap-4">
        <button
          onClick={handleBack}
          className="text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors p-2 -ml-2 rounded-full"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </button>
        <span className="font-heading text-[20px] text-on-surface font-semibold tracking-tight">{title}</span>
      </div>
      <div className="flex items-center gap-2">
        {actions}
        <NotificationPanel />
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="ml-2 rounded-full focus:outline-none focus-visible:shadow-[0_0_0_3px_rgba(59,110,165,0.3)]"
          title={t('Open profile')}
        >
          {avatarSrc ? (
            <img
              alt="User profile"
              className="w-8 h-8 rounded-full border border-outline-variant/30 object-cover"
              src={avatarSrc}
            />
          ) : (
            <span className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container text-sm font-bold border border-outline-variant/50">
              {initial}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
