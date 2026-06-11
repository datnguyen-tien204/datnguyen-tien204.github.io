import { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Moon,
  Settings,
  Sun,
  TrendingUp,
  User,
} from 'lucide-react';
import { useAuth } from '../contexts/authContext';
import { useTheme } from '../contexts/themeContext.jsx';

function getInitials(value) {
  return (value || '?')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function PageIntro({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div className="page-header-copy">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}

export default function AppShell({
  active = 'dashboard',
  topEyebrow = 'Navigation',
  topTabs: _topTabs = [],
  searchPlaceholder: _searchPlaceholder = 'Search...',
  children,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark, toggle } = useTheme();

  const navItems = useMemo(() => [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
    { id: 'interviews', label: 'Interview', icon: MessageSquare, to: '/zen-interview/setup' },
    { id: 'progress', label: 'Progress', icon: TrendingUp, to: '/progress' },
    { id: 'profile', label: 'Profile', icon: User, to: '/profile' },
  ], []);

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const userLabel = user?.full_name || user?.email?.split('@')[0] || 'User';

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img
              src="/InterviewAI_Logo.png"
              alt="InterviewAI"
              style={{ width: 40, height: 40, borderRadius: 10, objectFit: 'contain', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.16)' }}
            />
            <div className="sidebar-logo">InterviewAI</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id || location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.id}
                to={item.to}
                className={`nav-item${isActive ? ' active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            className="btn btn-primary"
            style={{ width: '100%', marginBottom: '12px', justifyContent: 'flex-start' }}
            onClick={() => navigate('/zen-interview/setup')}
          >
            <MessageSquare size={16} />
            <span>New Session</span>
          </button>

          <div className="user-info">
            <div className="user-avatar">{getInitials(user?.full_name || user?.email)}</div>
            <div className="user-details">
              <div className="user-name">{userLabel}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>

          <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={handleLogout}>
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="main-header">
          <div className="header-left">
            <div className="eyebrow">{topEyebrow}</div>
          </div>
          <div className="header-right">
            <button
              onClick={toggle}
              className="btn btn-ghost"
              style={{
                width: '44px',
                height: '44px',
                padding: 0,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.3s ease',
              }}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <div style={{
              padding: '8px 16px',
              borderRadius: '8px',
              background: 'rgba(99, 102, 241, 0.08)',
              color: 'var(--primary-600)',
              fontSize: '14px',
              fontWeight: 600,
            }}>
              {user?.target_role || 'Interview Practice'}
            </div>
          </div>
        </header>

        <main className="main-body">{children}</main>
      </div>
    </div>
  );
}
