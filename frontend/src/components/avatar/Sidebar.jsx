import { NavLink, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/authContext';
import { useI18n } from '../../contexts/i18nContext.jsx';
import { getMySubscription } from '../../services/api';

const navItems = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { to: '/learning-paths', icon: 'school', label: 'Learning Paths' },
  { to: '/zen-interview/setup', icon: 'psychology', label: 'Zen Interview' },
];

const footerItems = [
  { to: '/search', icon: 'search', label: 'Search' },
  { to: '/notes', icon: 'edit_note', label: 'Notes' },
  { to: '/forum', icon: 'forum', label: 'Forum' },
  { to: '/quiz', icon: 'quiz', label: 'Quiz' },
  { to: '/subscription', icon: 'credit_card', label: 'Subscription' },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const [subscription, setSubscription] = useState(null);
  const activeTier = subscription?.status === 'active' ? subscription?.tier : 'free';
  const showUpgrade = !activeTier || activeTier === 'free' || activeTier === 'basic';
  const planLabel = activeTier && activeTier !== 'free' ? activeTier.charAt(0).toUpperCase() + activeTier.slice(1) : '';

  useEffect(() => {
    if (!user) {
      setSubscription(null);
      return undefined;
    }
    let cancelled = false;
    getMySubscription()
      .then((data) => {
        if (!cancelled) setSubscription(data);
      })
      .catch(() => {
        if (!cancelled) setSubscription(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <aside className="w-64 h-screen border-r border-outline-variant/70 bg-[var(--sidebar-bg)] backdrop-blur-xl flex flex-col p-4 gap-y-1 font-body text-sm font-medium z-10 shrink-0 hidden md:flex shadow-[12px_0_40px_rgba(12,35,64,0.04)]">
      {/* Logo */}
      <div className="px-3 py-4 mb-4 flex items-center gap-3">
        <img className="w-9 h-9 rounded-xl object-contain shadow-sm" src="/InterviewAI_Logo.png" alt="InterviewAI" />
        <div>
          <div className="text-xl font-heading font-semibold tracking-tight text-on-surface leading-tight">InterviewAI</div>
          <div className="text-xs text-on-surface-variant font-normal uppercase tracking-[0.12em]">{t('Professional Suite')}</div>
        </div>
      </div>

      {/* Main Nav */}
      <nav className="flex-1 flex flex-col gap-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/dashboard'}
            className={({ isActive }) =>
              isActive
                ? 'bg-primary-light text-primary rounded-xl px-3 py-2.5 flex items-center gap-3 cursor-pointer active:scale-[0.98] font-semibold shadow-sm'
                : 'text-on-surface-variant hover:bg-primary-light hover:text-primary rounded-xl px-3 py-2.5 flex items-center gap-3 transition-all duration-200 ease-in-out cursor-pointer active:scale-[0.98]'
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className="material-symbols-outlined"
                  style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                >
                  {item.icon}
                </span>
                {t(item.label)}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="mt-auto flex flex-col gap-y-1">
        {/* Extra features */}
        <nav className="flex flex-col gap-y-1 mb-2">
          {footerItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive
                  ? 'bg-primary-light text-primary rounded-lg px-3 py-2 flex items-center gap-3 cursor-pointer active:scale-[0.98] text-xs font-semibold'
                  : 'text-on-surface-variant hover:bg-primary-light hover:text-primary rounded-lg px-3 py-2 flex items-center gap-3 transition-all duration-200 ease-in-out cursor-pointer active:scale-[0.98] text-xs'
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className="material-symbols-outlined"
                    style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  >
                    {item.icon}
                  </span>
                  {t(item.label)}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User info + logout */}
        <div className="pt-4 border-t border-outline-variant">
          {user && (
            <div
              onClick={() => navigate('/profile')}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') navigate('/profile');
              }}
              role="button"
              tabIndex={0}
              className="flex w-full items-center gap-3 px-3 py-2 mb-2 rounded-lg text-left hover:bg-primary-light transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container text-xs font-bold">
                {user.full_name ? user.full_name.charAt(0).toUpperCase() : (user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase())}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-on-surface truncate">{user.full_name || user.name || user.email}</div>
                {planLabel && <div className="text-[11px] text-on-surface-variant truncate">{planLabel}</div>}
              </div>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleLogout();
                }}
                className="text-on-surface-variant hover:text-error transition-colors p-1 rounded-md"
                title={t('Logout')}
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
              </button>
            </div>
          )}
          {showUpgrade ? (
            <button
              onClick={() => navigate('/subscription')}
              className="btn btn-primary w-full py-2.5 px-4 text-label-md flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">upgrade</span>
              {activeTier === 'basic' ? t('Upgrade to Pro') : t('Upgrade to Pro')}
            </button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
