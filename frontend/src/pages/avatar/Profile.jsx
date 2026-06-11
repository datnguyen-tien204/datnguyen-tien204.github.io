import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  authUpdateMe,
  authUploadCV,
  getMCPConnectors,
  getUserPreferences,
  initMCPOAuth,
  removeMCPConnection,
  registerAgentHireMCP,
  setMCPApiKey,
  toggleMCPConnection,
  updateUserPreferences,
} from '../../services/api';
import { useAuth } from '../../contexts/authContext';
import { useTheme } from '../../contexts/themeContext.jsx';
import { useI18n } from '../../contexts/i18nContext.jsx';

const CV_ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.bmp';

const roleOptions = [
  'Backend Engineer',
  'Frontend Engineer',
  'Full-Stack Engineer',
  'Data Engineer',
  'ML Engineer',
  'Product Manager',
  'DevOps / SRE',
  'QA Engineer',
  'Business Analyst',
  'UX/UI Designer',
  'Other',
];

const defaultSettings = {
  emailDigest: true,
  practiceReminders: true,
  interviewTips: true,
  profileVisible: false,
  compactMode: false,
  language: 'vi',
  appearance: 'light',
};

function preferencesToSettings(preferences = {}) {
  return {
    ...defaultSettings,
    language: preferences.language || defaultSettings.language,
    appearance: preferences.appearance || defaultSettings.appearance,
    emailDigest: preferences.email_digest ?? defaultSettings.emailDigest,
    practiceReminders: preferences.practice_reminders ?? defaultSettings.practiceReminders,
    interviewTips: preferences.interview_tips ?? defaultSettings.interviewTips,
    profileVisible: preferences.profile_visible ?? defaultSettings.profileVisible,
    compactMode: preferences.compact_mode ?? defaultSettings.compactMode,
  };
}

function settingsToPreferences(settings) {
  return {
    language: settings.language || defaultSettings.language,
    appearance: settings.appearance || defaultSettings.appearance,
    email_digest: Boolean(settings.emailDigest),
    practice_reminders: Boolean(settings.practiceReminders),
    interview_tips: Boolean(settings.interviewTips),
    profile_visible: Boolean(settings.profileVisible),
    compact_mode: Boolean(settings.compactMode),
  };
}

const languageOptions = [
  { value: 'vi', label: 'Tiếng Việt', description: 'Ưu tiên giao diện và luyện tập bằng tiếng Việt.' },
  { value: 'en', label: 'English', description: 'Use English for practice defaults and app preferences.' },
  { value: 'zh', label: '中文', description: 'Ưu tiên tiếng Trung cho các tuỳ chọn luyện tập.' },
];

const appearanceOptions = [
  { value: 'light', label: 'Sáng', icon: 'light_mode', description: 'Nền sáng, dễ đọc trong môi trường ban ngày.' },
  { value: 'dark', label: 'Tối', icon: 'dark_mode', description: 'Nền tối, giảm chói khi luyện tập lâu.' },
];

const groqGoogleConnectorNames = ['groq_gmail', 'groq_googlecalendar', 'groq_googledrive'];

const connectorIcons = {
  groq_gmail: 'mail',
  groq_googlecalendar: 'calendar_month',
  groq_googledrive: 'folder',
  brightdata: 'travel_explore',
  agenthire: 'work',
  outlook: 'alternate_email',
  notion: 'description',
  linkedin: 'badge',
  github: 'code',
};

const connectorFallbacks = [
  {
    name: 'groq_gmail',
    display_name: 'Gmail via Groq',
    provider: 'groq',
    service: 'Gmail',
    auth_type: 'oauth_token',
    connected: false,
    enabled: false,
    scope: 'https://www.googleapis.com/auth/gmail.readonly',
    groq_connector_id: 'connector_gmail',
    description: 'Read and search Gmail messages through Groq MCP Connectors.',
  },
  {
    name: 'groq_googlecalendar',
    display_name: 'Google Calendar via Groq',
    provider: 'groq',
    service: 'Google Calendar',
    auth_type: 'oauth_token',
    connected: false,
    enabled: false,
    scope: 'https://www.googleapis.com/auth/calendar.events',
    groq_connector_id: 'connector_googlecalendar',
    description: 'View and search calendar events through Groq MCP Connectors.',
  },
  {
    name: 'groq_googledrive',
    display_name: 'Google Drive via Groq',
    provider: 'groq',
    service: 'Google Drive',
    auth_type: 'oauth_token',
    connected: false,
    enabled: false,
    scope: 'https://www.googleapis.com/auth/drive.readonly',
    groq_connector_id: 'connector_googledrive',
    description: 'Search and fetch Drive documents through Groq MCP Connectors.',
  },
];

function displayName(user) {
  return user?.full_name || user?.name || user?.email || 'Your profile';
}

function userInitial(user) {
  const source = user?.full_name || user?.name || user?.email || 'U';
  return source.charAt(0).toUpperCase();
}

function Field({ label, children, className = '' }) {
  const { t } = useI18n();
  return (
    <label className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">{t(label)}</span>
      {children}
    </label>
  );
}

function TextInput(props) {
  return (
    <input
      {...props}
      className={`h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 ${props.className || ''}`}
    />
  );
}

function Toggle({ checked, onChange, label, description }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-slate-300 hover:bg-slate-50"
    >
      <span>
        <span className="block text-sm font-semibold text-slate-800">{t(label)}</span>
        <span className="mt-1 block text-xs leading-5 text-slate-500">{t(description)}</span>
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-blue-600' : 'bg-slate-300'}`}>
        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${checked ? 'left-6' : 'left-1'}`} />
      </span>
    </button>
  );
}

function OptionPicker({ label, description, options, value, onChange }) {
  const { t } = useI18n();
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">{t(label)}</h3>
        <p className="mt-1 text-xs leading-5 text-slate-500">{t(description)}</p>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`rounded-lg border px-3 py-3 text-left transition ${
              value === option.value
                ? 'border-blue-500 bg-blue-50 text-blue-900 ring-2 ring-blue-100'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2 text-sm font-bold">
              {option.icon && <span className="material-symbols-outlined text-[18px]">{option.icon}</span>}
              {t(option.label)}
            </span>
            <span className="mt-1 block text-xs leading-5 text-slate-500">{t(option.description)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ConsentModal({ connector, onClose, onSubmit, submitting }) {
  if (!connector) return null;

  const providerName = connector.provider === 'groq' ? 'Google Workspace' : (connector.display_name || connector.name);
  const isAutoApi = connector.auth_type === 'auto_api';
  const signInProvider = connector.name === 'github' ? 'GitHub' : connector.name === 'linkedin' ? 'LinkedIn' : connector.provider === 'groq' ? 'Google' : (connector.display_name || connector.name);
  const actionLabel = isAutoApi ? `Create ${connector.display_name || connector.name} key` : `Sign in with ${signInProvider}`;
  const appName = connector.provider === 'groq' ? `${connector.service || 'Google Workspace'} to Interview AI` : `${connector.display_name || connector.name} to Interview AI`;
  const appIcon = connectorIcons[connector.name] || 'extension';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 px-4 py-6">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="relative overflow-hidden bg-[radial-gradient(circle_at_15%_20%,#fbbf24_0,#38bdf8_34%,#2563eb_72%)] px-8 pb-8 pt-7 text-center text-white">
          <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full p-2 text-white/80 transition hover:bg-white/15 hover:text-white">
            <span className="material-symbols-outlined text-[21px]">close</span>
          </button>
          <div className="mx-auto flex w-fit items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-white text-slate-700 shadow-lg">
              <span className="material-symbols-outlined text-[28px]">{appIcon}</span>
            </span>
            <span className="h-8 w-px bg-white/50" />
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-950 text-white shadow-lg">
              <span className="material-symbols-outlined text-[28px]">smart_toy</span>
            </span>
          </div>
          <h3 className="mt-6 text-2xl font-extrabold tracking-tight">Add {appName}</h3>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/95">
            {isAutoApi
              ? `Interview AI will create a user-level ${connector.display_name || connector.name} candidate key through the provider API and store it encrypted for personalized course generation.`
              : connector.has_credentials === false
              ? `${providerName} sign-in is not configured in this app yet. Once OAuth credentials are added, users can connect without copying tokens or API keys.`
              : `Let Interview AI use ${providerName} only when generating personalized learning paths, lesson outlines, practice tasks, and resource suggestions.`}
          </p>
          <button
            type="button"
            onClick={() => onSubmit(connector.name)}
            disabled={submitting || connector.has_credentials === false}
            className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Connecting...' : actionLabel}
            <span className="material-symbols-outlined text-[18px]">open_in_new</span>
          </button>
          {connector.has_credentials === false && (
            <p className="mt-3 text-xs font-semibold text-white">OAuth is not configured on this backend yet.</p>
          )}
        </div>

        <div className="max-h-[44vh] overflow-y-auto bg-slate-950 px-6 py-5 text-slate-200">
          <div className="space-y-4 text-sm leading-6">
            <p><strong className="text-white">You're in control.</strong> You can enable, disable, or disconnect this app from Connected Apps at any time.</p>
            <p><strong className="text-white">No password sharing.</strong> Interview AI never asks for your Google, GitHub, or LinkedIn password. Authentication happens on the provider consent screen.</p>
            <p><strong className="text-white">Data used by this app.</strong> The assistant can use the connected app only for context relevant to your custom course generation request.</p>
            {isAutoApi && (
              <p><strong className="text-white">Automatic setup.</strong> This app creates the provider API key for you, so you do not need to copy one manually.</p>
            )}
            {!isAutoApi && connector.has_credentials === false && (
              <p><strong className="text-white">Setup required.</strong> This connector needs OAuth client credentials before sign-in can be opened for users.</p>
            )}
            {connector.scope && (
              <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-slate-400">Requested permission</div>
                <code className="mt-2 block break-all text-xs text-slate-200">{connector.scope}</code>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ApiKeyModal({ connector, onClose, onSubmit, submitting }) {
  const [value, setValue] = useState('');
  const [showSecret, setShowSecret] = useState(false);

  if (!connector) return null;

  const appIcon = connectorIcons[connector.name] || 'extension';
  const name = connector.display_name || connector.name;
  const credentialUrl = connector.credential_url || connector.docs_url || 'https://brightdata.com/cp/setting/users';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 px-4 py-6">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="relative overflow-hidden bg-[radial-gradient(circle_at_15%_20%,#f59e0b_0,#38bdf8_42%,#1e293b_82%)] px-8 pb-7 pt-7 text-center text-white">
          <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full p-2 text-white/80 transition hover:bg-white/15 hover:text-white">
            <span className="material-symbols-outlined text-[21px]">close</span>
          </button>
          <div className="mx-auto flex w-fit items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-white text-slate-700 shadow-lg">
              <span className="material-symbols-outlined text-[28px]">{appIcon}</span>
            </span>
            <span className="h-8 w-px bg-white/50" />
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-950 text-white shadow-lg">
              <span className="material-symbols-outlined text-[28px]">smart_toy</span>
            </span>
          </div>
          <h3 className="mt-6 text-2xl font-extrabold tracking-tight">Add {name} to Interview AI</h3>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/95">
            Bright Data authenticates API requests with an API key. Add a user-level key from Bright Data Account settings; Interview AI stores it encrypted.
          </p>
        </div>

        <div className="bg-slate-950 px-6 py-5 text-slate-200">
          <div className="space-y-4 text-sm leading-6">
            <p><strong className="text-white">Use least privilege.</strong> Bright Data recommends user-level API access instead of broad admin keys where possible.</p>
            <p><strong className="text-white">Stored securely.</strong> The key is encrypted in `mcp_connections` and is never returned by the API.</p>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-slate-400">Bright Data API key</span>
              <div className="mt-2 flex overflow-hidden rounded-lg bg-white ring-1 ring-white/15">
                <input
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  type={showSecret ? 'text' : 'password'}
                  autoComplete="off"
                  className="min-w-0 flex-1 px-3 py-3 text-sm text-slate-900 outline-none"
                  placeholder="Paste Bright Data API key"
                />
                <button type="button" onClick={() => setShowSecret((current) => !current)} className="px-3 text-slate-500 hover:bg-slate-100 hover:text-slate-800">
                  <span className="material-symbols-outlined text-[19px]">{showSecret ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
            </label>
            <div className="flex flex-wrap justify-between gap-2 pt-1">
              <a href={credentialUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1 rounded-lg border border-white/15 px-3 text-sm font-bold text-slate-200 hover:bg-white/10">
                Get API key
                <span className="material-symbols-outlined text-[17px]">open_in_new</span>
              </a>
              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="h-10 rounded-lg border border-white/15 px-4 text-sm font-bold text-slate-200 hover:bg-white/10">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => onSubmit(connector.name, value)}
                  disabled={submitting || value.trim().length < 8}
                  className="h-10 rounded-lg bg-white px-4 text-sm font-bold text-slate-950 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Connecting...' : 'Connect'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConnectorManageRow({ connector, busy, onConnect, onToggle, onDisconnect, onApiKey }) {
  const { t } = useI18n();
  const connected = Boolean(connector.connected);
  const enabled = Boolean(connector.enabled);
  const isGroqGoogle = groqGoogleConnectorNames.includes(connector.name);
  const canConnect = connector.auth_type === 'oauth' || connector.auth_type === 'auto_api';
  const icon = connectorIcons[connector.name] || 'extension';
  const statusText = connected ? (enabled ? 'Connected and enabled' : 'Connected but disabled') : 'Not connected';
  const statusClass = connected
    ? enabled ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-amber-200'
    : 'bg-slate-100 text-slate-600 ring-slate-200';

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <span className="material-symbols-outlined text-[21px]">{icon}</span>
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-950">{connector.display_name || connector.name}</span>
              {connector.provider === 'groq' && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">Groq</span>}
            </span>
            <span className="mt-0.5 block text-xs text-slate-500">{connector.service || connector.groq_connector_id || connector.auth_type}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${statusClass}`}>{t(statusText)}</span>
          {!connected && (isGroqGoogle || canConnect) && (
            <button type="button" onClick={() => onConnect(connector)} disabled={busy === connector.name} className="h-8 rounded-lg bg-blue-600 px-3 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60">
              {t('Connect')}
            </button>
          )}
          {!connected && connector.auth_type === 'api_key' && (
            <button type="button" onClick={() => onApiKey(connector)} disabled={busy === connector.name} className="h-8 rounded-lg bg-blue-600 px-3 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60">
              {t('Connect')}
            </button>
          )}
          {connected && (
            <>
              <button type="button" onClick={() => onToggle(connector.name, enabled)} disabled={busy === connector.name} className="h-8 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                {enabled ? t('Disable') : t('Enable')}
              </button>
              <button type="button" onClick={() => onDisconnect(connector.name)} disabled={busy === connector.name} className="h-8 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-60">
                {t('Disconnect')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ConnectedAppsModal({ open, connectors, busy, message, onClose, onRefresh, onConnect, onToggle, onDisconnect, onApiKey }) {
  const { t } = useI18n();
  if (!open) return null;

  const groqConnectors = connectors.filter((item) => groqGoogleConnectorNames.includes(item.name));
  const otherConnectors = connectors.filter((item) => !groqGoogleConnectorNames.includes(item.name));

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 px-4 py-6">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-lg border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-950">{t('Manage Connected Apps')}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
              {t('Connect only the services you need. Google Workspace uses Groq MCP Connectors and requires Google OAuth access, not your Google password.')}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-blue-50 px-3 py-2 text-xs leading-5 text-blue-800">
            <span>{t('Connect apps with provider sign-in. Tokens are stored encrypted and can be disabled or disconnected here.')}</span>
            <button type="button" onClick={onRefresh} className="rounded-md bg-white px-3 py-1.5 font-bold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-100">
              {t('Refresh')}
            </button>
          </div>

          {message && <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">{message}</div>}

          <div className="space-y-5">
            <section>
              <div className="mb-2 flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-violet-600">hub</span>
                <h3 className="text-sm font-bold text-slate-900">{t('Google Workspace via Groq')}</h3>
              </div>
              <div className="space-y-2">
                {groqConnectors.map((connector) => (
                  <ConnectorManageRow
                    key={connector.name}
                    connector={connector}
                    busy={busy}
                    onConnect={onConnect}
                    onToggle={onToggle}
                    onDisconnect={onDisconnect}
                    onApiKey={onApiKey}
                  />
                ))}
              </div>
            </section>

            {otherConnectors.length > 0 && (
              <section>
                <div className="mb-2 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-slate-600">extension</span>
                  <h3 className="text-sm font-bold text-slate-900">{t('Other Connectors')}</h3>
                </div>
                <div className="space-y-2">
                  {otherConnectors.map((connector) => (
                    <ConnectorManageRow
                      key={connector.name}
                      connector={connector}
                      busy={busy}
                      onConnect={onConnect}
                      onToggle={onToggle}
                      onDisconnect={onDisconnect}
                      onApiKey={onApiKey}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const { user, refreshUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { setLanguage } = useI18n();
  const { t } = useI18n();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    location: '',
    linkedin_url: '',
    target_role: '',
    years_experience: 0,
    bio: '',
  });
  const [settings, setSettings] = useState(() => ({
    ...defaultSettings,
    language: localStorage.getItem('app_language') || defaultSettings.language,
    appearance: localStorage.getItem('theme') || defaultSettings.appearance,
  }));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [mcpMessage, setMcpMessage] = useState('');
  const [mcpBusy, setMcpBusy] = useState('');
  const [connections, setConnections] = useState([]);
  const [consentModal, setConsentModal] = useState(null);
  const [apiKeyModal, setApiKeyModal] = useState(null);
  const [appsModalOpen, setAppsModalOpen] = useState(false);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [preferencesSaving, setPreferencesSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      full_name: user.full_name || user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      location: user.location || '',
      linkedin_url: user.linkedin_url || '',
      target_role: user.target_role || '',
      years_experience: user.years_experience || 0,
      bio: user.bio || '',
    });
  }, [user]);

  useEffect(() => {
    setSettings((current) => (
      current.appearance === theme ? current : { ...current, appearance: theme }
    ));
  }, [theme]);

  useEffect(() => {
    const lang = settings.language || 'vi';
    localStorage.setItem('app_language', lang);
    document.documentElement.lang = lang;
  }, [settings.language]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setPreferencesReady(false);

    async function loadPreferences() {
      try {
        const preferences = await getUserPreferences();
        if (!active) return;
        const next = preferencesToSettings(preferences);
        setSettings(next);
        setLanguage(next.language);
        setTheme(next.appearance);
      } catch {
        if (!active) return;
        const fallback = {
          ...defaultSettings,
          language: localStorage.getItem('app_language') || defaultSettings.language,
          appearance: localStorage.getItem('theme') || defaultSettings.appearance,
        };
        setSettings((current) => ({ ...fallback, ...current }));
      } finally {
        if (active) setPreferencesReady(true);
      }
    }

    loadPreferences();
    return () => { active = false; };
  }, [user, user?.user_id, user?.email, setLanguage, setTheme]);

  const persistPreferences = async (nextSettings) => {
    setPreferencesSaving(true);
    setError('');
    try {
      await updateUserPreferences(settingsToPreferences(nextSettings));
    } catch (err) {
      setError(err?.message || 'Không lưu được tuỳ chọn cá nhân hoá.');
    } finally {
      setPreferencesSaving(false);
    }
  };

  const updateSetting = (key, value) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
    if (key === 'language') setLanguage(value);
    persistPreferences(next);
  };

  const updateAppearance = (value) => {
    setTheme(value);
    updateSetting('appearance', value);
  };

  const loadConnectors = async () => {
    try {
      const data = await getMCPConnectors();
      const byName = new Map((data.connectors || []).map((item) => [item.name, item]));
      for (const fallback of connectorFallbacks) {
        if (!byName.has(fallback.name)) byName.set(fallback.name, fallback);
      }
      setConnections(Array.from(byName.values()).filter((item) => item.name !== 'google' && item.name !== 'gmail'));
    } catch {
      setConnections(connectorFallbacks);
    }
  };

  useEffect(() => {
    loadConnectors();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('connectedApps') === '1') {
      setAppsModalOpen(true);
    }
    const connected = params.get('mcp_connected');
    const mcpError = params.get('mcp_error');
    const connector = params.get('connector') || connected;
    if (!connected && !mcpError) return;

    const payload = { type: 'mcp:oauth_complete', connected, error: mcpError, connector };
    const isOAuthPopup = window.name?.startsWith('mcp_oauth_');

    if (window.opener || isOAuthPopup) {
      try {
        window.opener?.postMessage(payload, window.location.origin);
      } catch {
        // Fall through to the storage event path below.
      }
      try {
        window.localStorage.setItem('mcp_oauth_complete', JSON.stringify({ ...payload, at: Date.now() }));
      } catch {
        // Ignore storage failures; the popup still attempts to close.
      }
      window.close();
      return;
    }

    setAppsModalOpen(true);
    setMcpMessage(mcpError ? `Connection failed: ${mcpError}` : `${connected} connected.`);
    loadConnectors();
    window.history.replaceState({}, '', window.location.pathname);
  }, []);

  useEffect(() => {
    const handleOAuthMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== 'mcp:oauth_complete') return;
      setAppsModalOpen(true);
      setMcpMessage(event.data.error ? `Connection failed: ${event.data.error}` : `${event.data.connected || event.data.connector} connected.`);
      loadConnectors();
    };

    const handleOAuthStorage = (event) => {
      if (event.key !== 'mcp_oauth_complete' || !event.newValue) return;
      try {
        const data = JSON.parse(event.newValue);
        if (data?.type !== 'mcp:oauth_complete') return;
        setAppsModalOpen(true);
        setMcpMessage(data.error ? `Connection failed: ${data.error}` : `${data.connected || data.connector} connected.`);
        loadConnectors();
      } catch {
        // Ignore malformed cross-window storage events.
      }
    };

    window.addEventListener('message', handleOAuthMessage);
    window.addEventListener('storage', handleOAuthStorage);
    return () => {
      window.removeEventListener('message', handleOAuthMessage);
      window.removeEventListener('storage', handleOAuthStorage);
    };
  }, []);

  const cvProfile = user?.cv_profile || {};
  const skills = Array.isArray(cvProfile.skills) ? cvProfile.skills : [];
  const strengths = Array.isArray(user?.cv_strengths) ? user.cv_strengths : [];
  const growthAreas = Array.isArray(user?.cv_growth_areas) ? user.cv_growth_areas : [];
  const connectedCount = connections.filter((item) => item.enabled || item.connected).length;
  const connectedApps = connections.filter((item) => item.connected);

  const setField = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      await authUpdateMe({
        ...form,
        years_experience: Number(form.years_experience || 0),
      });
      await refreshUser();
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    } catch (err) {
      setError(err.message || 'Cannot save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadCV = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      await authUploadCV(file);
      await refreshUser();
    } catch (err) {
      setError(err.message || 'Cannot upload CV.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleOAuthConnect = async (connectorName) => {
    setMcpBusy(connectorName);
    setMcpMessage('');
    try {
      const data = await initMCPOAuth(connectorName);
      if (data.auth_url) {
        const popup = window.open(
          data.auth_url,
          `mcp_oauth_${connectorName}`,
          'popup=yes,width=520,height=720,menubar=no,toolbar=no,location=no,status=no',
        );
        if (!popup) {
          window.location.href = data.auth_url;
        }
      }
    } catch (err) {
      setMcpMessage(err.message || 'Cannot start OAuth connection.');
    } finally {
      setMcpBusy('');
    }
  };

  const openConsentModal = (connector) => {
    setMcpMessage('');
    setConsentModal(connector);
  };

  const submitConsent = async (connectorName) => {
    if (connectorName === 'agenthire') {
      setMcpBusy(connectorName);
      setMcpMessage('');
      try {
        await registerAgentHireMCP('US');
        setConsentModal(null);
        await loadConnectors();
        setMcpMessage('AgentHire connected.');
      } catch (err) {
        setMcpMessage(err.message || 'Cannot connect AgentHire.');
      } finally {
        setMcpBusy('');
      }
      return;
    }
    await handleOAuthConnect(connectorName);
    setConsentModal(null);
  };

  const openApiKeyModal = (connector) => {
    setMcpMessage('');
    setApiKeyModal(connector);
  };

  const handleApiKeyConnect = async (connectorName, value) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setMcpBusy(connectorName);
    setMcpMessage('');
    try {
      await setMCPApiKey(connectorName, trimmed);
      setApiKeyModal(null);
      await loadConnectors();
      setMcpMessage(`${connectorName} connected.`);
    } catch (err) {
      setMcpMessage(err.message || 'Cannot save API key.');
    } finally {
      setMcpBusy('');
    }
  };

  const handleToggleConnector = async (connector, enabled) => {
    setMcpBusy(connector);
    setMcpMessage('');
    try {
      await toggleMCPConnection(connector, !enabled);
      await loadConnectors();
      setMcpMessage(!enabled ? 'Connector enabled.' : 'Connector disabled.');
    } catch (err) {
      setMcpMessage(err.message || 'Cannot update connector.');
    } finally {
      setMcpBusy('');
    }
  };

  const handleDisconnectConnector = async (connector) => {
    if (!window.confirm('Disconnect this app? You can reconnect it later.')) return;
    setMcpBusy(connector);
    setMcpMessage('');
    try {
      await removeMCPConnection(connector);
      await loadConnectors();
      setMcpMessage('Connector disconnected.');
    } catch (err) {
      setMcpMessage(err.message || 'Cannot disconnect connector.');
    } finally {
      setMcpBusy('');
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <input ref={fileRef} type="file" accept={CV_ACCEPT} hidden onChange={handleUploadCV} />

      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="User profile" className="h-20 w-20 rounded-full border border-slate-200 object-cover" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700">
                  {userInitial(user)}
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950">{displayName(user)}</h1>
                <p className="mt-1 text-sm text-slate-500">{form.target_role || t('Add a target role for personalized practice')}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    {user?.cv_filename ? t('CV uploaded') : t('No CV uploaded')}
                  </span>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    {connectedCount} {t('integrations connected')}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {Number(form.years_experience || 0)} {t('years experience')}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <span className="material-symbols-outlined text-[18px]">upload_file</span>
                {uploading ? t('Uploading...') : t('Upload CV')}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 transition hover:bg-red-100"
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                {t('Sign out')}
              </button>
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
        )}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
          <form onSubmit={handleSave} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-950">{t('Personal Information')}</h2>
                <p className="mt-1 text-sm text-slate-500">{t('Used to tailor interview questions, reports, and learning recommendations.')}</p>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">{saved ? 'check' : 'save'}</span>
                {saving ? t('Saving...') : saved ? t('Saved') : t('Save')}
              </button>
            </div>

            <div className="grid gap-x-4 gap-y-5 md:grid-cols-2">
              <Field label="Full name">
                <TextInput value={form.full_name} onChange={setField('full_name')} placeholder="Your name" />
              </Field>
              <Field label="Email">
                <TextInput value={form.email} onChange={setField('email')} type="email" placeholder="you@example.com" />
              </Field>
              <Field label="Phone">
                <TextInput value={form.phone} onChange={setField('phone')} placeholder="+84..." />
              </Field>
              <Field label="Location">
                <TextInput value={form.location} onChange={setField('location')} placeholder="City, country" />
              </Field>
              <Field label="LinkedIn">
                <TextInput value={form.linkedin_url} onChange={setField('linkedin_url')} placeholder="https://linkedin.com/in/..." />
              </Field>
              <Field label="Target role">
                <select
                  value={form.target_role}
                  onChange={setField('target_role')}
                  className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                >
                  <option value="">{t('Select role')}</option>
                  {roleOptions.map((role) => <option key={role} value={role}>{role}</option>)}
                </select>
              </Field>
              <Field label="Years of experience">
                <TextInput value={form.years_experience} onChange={setField('years_experience')} type="number" min="0" max="50" />
              </Field>
              <Field label="Professional bio" className="md:col-span-2">
                <textarea
                  value={form.bio}
                  onChange={setField('bio')}
                  rows={8}
                  className="min-h-[190px] resize-y rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm leading-6 text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  placeholder={t('Short summary of your background, goals, and interview target.')}
                />
              </Field>
            </div>
          </form>

          <aside className="flex flex-col gap-6">
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-slate-950">{t('CV Intelligence')}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{user?.cv_summary || cvProfile.summary || t('Upload a CV to generate a profile summary.')}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(strengths.length ? strengths : skills).slice(0, 8).map((skill) => (
                  <span key={skill} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">{skill}</span>
                ))}
                {!strengths.length && !skills.length && (
                  <span className="text-sm text-slate-500">{t('No skills extracted yet.')}</span>
                )}
              </div>
              {growthAreas.length > 0 && (
                <div className="mt-4 rounded-lg bg-amber-50 p-4">
                  <div className="text-xs font-bold uppercase tracking-[0.08em] text-amber-700">{t('Growth areas')}</div>
                  <ul className="mt-2 space-y-1.5 text-sm leading-6 text-amber-800">
                    {growthAreas.slice(0, 3).map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>
              )}
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">{t('Connected Apps')}</h2>
                  <p className="mt-1 text-sm text-slate-500">{connectedCount} {t('active integrations')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAppsModalOpen(true)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  title={t('Manage connected apps')}
                >
                  <span className="material-symbols-outlined text-[20px]">settings</span>
                </button>
              </div>

              <div className="mt-4 space-y-2">
                {connectedApps.length > 0 ? connectedApps.map((item) => {
                  const icon = connectorIcons[item.name] || 'extension';
                  return (
                    <div key={item.name} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 transition hover:border-slate-300 hover:bg-slate-50">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                          <span className="material-symbols-outlined text-[19px]">{icon}</span>
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-slate-800">{item.display_name || item.name}</div>
                          <div className="text-xs text-slate-500">{item.enabled ? t('Enabled') : t('Disabled')}</div>
                        </div>
                      </div>
                      <span className={`h-2.5 w-2.5 rounded-full ${item.enabled ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                    </div>
                  );
                }) : (
                  <div className="rounded-lg border border-dashed border-slate-300 px-4 py-5 text-center">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                      <span className="material-symbols-outlined text-[20px]">extension_off</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-700">{t('No apps connected')}</p>
                    <button type="button" onClick={() => setAppsModalOpen(true)} className="mt-3 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700">
                      {t('Connect app')}
                    </button>
                  </div>
                )}
              </div>
            </section>
          </aside>
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-950">{t('Settings')}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {preferencesSaving
                ? 'Đang lưu tuỳ chọn cá nhân hoá...'
                : preferencesReady
                ? t('Control notifications, privacy, and workspace preferences.')
                : 'Đang tải tuỳ chọn cá nhân hoá...'}
            </p>
          </div>
          <div className="mb-4 grid gap-3 lg:grid-cols-2">
            <OptionPicker
              label="Ngôn ngữ"
              description="Chọn ngôn ngữ ưu tiên cho các luồng luyện tập và tuỳ chọn trong ứng dụng."
              options={languageOptions}
              value={settings.language}
              onChange={(value) => updateSetting('language', value)}
            />
            <OptionPicker
              label="Giao diện"
              description="Chuyển nhanh giữa chế độ sáng và tối cho workspace."
              options={appearanceOptions}
              value={settings.appearance}
              onChange={updateAppearance}
            />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <Toggle checked={settings.emailDigest} onChange={(value) => updateSetting('emailDigest', value)} label="Weekly email digest" description="Receive a concise summary of progress and recommended practice." />
            <Toggle checked={settings.practiceReminders} onChange={(value) => updateSetting('practiceReminders', value)} label="Practice reminders" description="Show reminders for planned interview practice sessions." />
            <Toggle checked={settings.interviewTips} onChange={(value) => updateSetting('interviewTips', value)} label="Interview tips" description="Surface contextual coaching tips while preparing." />
            <Toggle checked={settings.profileVisible} onChange={(value) => updateSetting('profileVisible', value)} label="Public learning profile" description="Allow instructors and collaborators to view your progress summary." />
            <Toggle checked={settings.compactMode} onChange={(value) => updateSetting('compactMode', value)} label="Compact dashboard density" description="Use tighter spacing on data-heavy pages." />
          </div>
        </section>
      </div>
      <ConsentModal
        connector={consentModal}
        onClose={() => setConsentModal(null)}
        onSubmit={submitConsent}
        submitting={Boolean(mcpBusy)}
      />
      <ApiKeyModal
        connector={apiKeyModal}
        onClose={() => setApiKeyModal(null)}
        onSubmit={handleApiKeyConnect}
        submitting={Boolean(mcpBusy)}
      />
      <ConnectedAppsModal
        open={appsModalOpen}
        connectors={connections}
        busy={mcpBusy}
        message={mcpMessage}
        onClose={() => setAppsModalOpen(false)}
        onRefresh={loadConnectors}
        onConnect={openConsentModal}
        onToggle={handleToggleConnector}
        onDisconnect={handleDisconnectConnector}
        onApiKey={openApiKeyModal}
      />
    </main>
  );
}
