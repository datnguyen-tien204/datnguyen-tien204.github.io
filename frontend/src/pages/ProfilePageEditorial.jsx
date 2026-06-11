import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  Check,
  FileText,
  Key,
  Link as LinkIcon,
  Loader,
  LogOut,
  Mail,
  Plug,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Upload,
  User,
  X,
} from 'lucide-react';
import { authUpdateMe, authUploadCV, getMCPConnectors, initMCPOAuth, removeMCPConnection, setMCPApiKey, toggleMCPConnection } from '../services/api';
import { useAuth } from '../contexts/authContext';
import AppShell, { PageIntro } from '../components/AppShell';

const ROLES = ['Backend Engineer', 'Frontend Engineer', 'Full-Stack Engineer', 'Data Engineer', 'ML Engineer', 'Product Manager', 'DevOps / SRE', 'QA Engineer', 'Business Analyst', 'UX/UI Designer', 'Other'];
const CV_ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.bmp';

const MCP_META = {
  google:    { icon: BookOpen,  color: '#4285F4', label: 'Google Workspace',   desc: 'Connect your personal Google account — Gmail, Calendar, Drive and Docs.' },
  gmail:     { icon: Mail,      color: '#EA4335', label: 'Gmail',              desc: 'Read and manage your Gmail inbox and search emails.' },
  outlook:   { icon: Mail,      color: '#0078D4', label: 'Microsoft Outlook',   desc: 'Access Outlook emails, calendar and contacts.' },
  notion:    { icon: FileText,  color: '#1a4a6e', label: 'Notion',              desc: 'Connect your Notion workspace — notes, docs and databases.' },
  linkedin:  { icon: LinkIcon,  color: '#0A66C2', label: 'LinkedIn',            desc: 'Connect your LinkedIn profile — network insights and job data.' },
  github:    { icon: LinkIcon,  color: '#333333', label: 'GitHub',               desc: 'Connect your GitHub account — repositories and contributions.' },
  brightdata:{ icon: LinkIcon,  color: '#FF6B35', label: 'Bright Data',         desc: 'Web data scraping using your Bright Data API key.' },
  agenthire: { icon: Briefcase, color: '#10B981', label: 'AgentHire',          desc: 'Job posting and candidate search with your AgentHire API key.' },
};

function ApiKeyModal({ connector, name, onClose, onSubmit, submitting }) {
  const [value, setValue] = useState('');
  const inputRef = useRef(null);

  useEffect(() => { setTimeout(() => inputRef.current && inputRef.current.focus(), 50); }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div className="card" style={{ width: '100%', maxWidth: '440px', padding: '32px', margin: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Key size={20} color="var(--bg-inverse)" />
            <h3 style={{ margin: 0 }}>Connect {name}</h3>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--text-tertiary)', display: 'flex' }}>
            <X size={20} />
          </button>
        </div>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
          Enter your {name} API key. This will be stored securely encrypted and used only for your account.
        </p>
        <div className="form-group">
          <label className="label">{name} API Key</label>
          <input
            ref={inputRef}
            className="input"
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') onSubmit(connector, value); }}
            placeholder={'Your ' + name + ' API key...'}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => onSubmit(connector, value)} disabled={submitting || value.trim().length < 8}>
            {submitting ? <><Loader size={14} className="spin" /> Saving...</> : <><Check size={14} /> Connect</>}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePageEditorial() {
  const { user, refreshUser } = useAuth();
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    full_name: user?.full_name || '', email: user?.email || '', phone: user?.phone || '',
    location: user?.location || '', linkedin_url: user?.linkedin_url || '',
    target_role: user?.target_role || '', years_experience: user?.years_experience || 0, bio: user?.bio || '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cvName, setCvName] = useState(user?.cv_filename || '');
  const [error, setError] = useState('');

  const [mcpConnectors, setMcpConnectors] = useState([]);
  const [mcpLoading, setMcpLoading] = useState(false);
  const [mcpError, setMcpError] = useState('');
  const [mcpAction, setMcpAction] = useState('');
  const [apiKeyModal, setApiKeyModal] = useState(null);
  const [apiKeySubmitting, setApiKeySubmitting] = useState(false);

  const loadMCPConnectors = async () => {
    setMcpLoading(true);
    setMcpError('');
    try {
      const data = await getMCPConnectors();
      setMcpConnectors(data.connectors || []);
    } catch (err) {
      setMcpError(err.message || 'Failed to load MCP connections.');
    } finally {
      setMcpLoading(false);
    }
  };

  useEffect(() => { if (user) loadMCPConnectors(); }, [user]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get('mcp_connected');
    const errorParam = params.get('mcp_error');
    if (connected || errorParam) {
      window.history.replaceState({}, '', window.location.pathname);
      if (errorParam) setMcpError('Connection failed: ' + errorParam);
      loadMCPConnectors();
    }
  }, []);

  const handleMCPOAuth = async (connector) => {
    setMcpError('');
    try {
      const data = await initMCPOAuth(connector);
      if (data.auth_url) window.location.href = data.auth_url;
    } catch (err) {
      setMcpError(err.message || 'Failed to start OAuth for ' + connector + '.');
    }
  };

  const handleMCPToggle = async (connector, currentEnabled) => {
    setMcpAction(connector);
    try {
      await toggleMCPConnection(connector, !currentEnabled);
      await loadMCPConnectors();
    } catch (err) {
      setMcpError(err.message || 'Failed to update MCP status.');
    } finally {
      setMcpAction('');
    }
  };

  const handleMCPRemove = async (connector) => {
    if (!window.confirm('Disconnect ' + connector + '? You will need to reconnect to use it.')) return;
    setMcpAction(connector);
    try {
      await removeMCPConnection(connector);
      await loadMCPConnectors();
    } catch (err) {
      setMcpError(err.message || 'Failed to remove MCP connection.');
    } finally {
      setMcpAction('');
    }
  };

  const handleApiKeySubmit = async (connector, apiKey) => {
    if (!apiKey || apiKey.trim().length < 8) { setMcpError('API key must be at least 8 characters.'); return; }
    setApiKeySubmitting(true);
    setMcpError('');
    try {
      await setMCPApiKey(connector, apiKey.trim());
      setApiKeyModal(null);
      await loadMCPConnectors();
    } catch (err) {
      setMcpError(err.message || 'Failed to save API key.');
    } finally {
      setApiKeySubmitting(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    setCvName(user.cv_filename || '');
    setForm({
      full_name: user.full_name || '', email: user.email || '', phone: user.phone || '',
      location: user.location || '', linkedin_url: user.linkedin_url || '',
      target_role: user.target_role || '', years_experience: user.years_experience || 0, bio: user.bio || '',
    });
  }, [user]);

  const cvProfile = user?.cv_profile || {};
  const experiences = Array.isArray(cvProfile?.experiences) ? cvProfile.experiences : [];
  const strengths = Array.isArray(user?.cv_strengths) ? user.cv_strengths : [];
  const growthAreas = Array.isArray(user?.cv_growth_areas) ? user.cv_growth_areas : [];
  const highlights = Array.isArray(user?.cv_highlights) ? user.cv_highlights : [];

  const setField = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await authUpdateMe(form);
      await refreshUser();
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    } catch (err) {
      setError(err.message || 'Cannot save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCV = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const result = await authUploadCV(file);
      setForm((current) => ({
        ...current,
        full_name: result?.full_name || current.full_name,
        phone: result?.phone || current.phone,
        location: result?.location || current.location,
        linkedin_url: result?.linkedin_url || current.linkedin_url,
        target_role: result?.target_role || current.target_role,
        years_experience: result?.years_experience ?? current.years_experience,
        bio: result?.bio || result?.cv_summary || current.bio,
      }));
      await refreshUser();
      setCvName(file.name);
    } catch (err) {
      setError(err.message || 'Cannot upload CV.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppShell active="profile" topEyebrow="Profile">
      <PageIntro
        eyebrow="Settings"
        title={form.full_name || 'Your Profile'}
        subtitle="Manage your personal information and CV"
      />

      <input ref={fileRef} type="file" accept={CV_ACCEPT} hidden onChange={handleCV} />

      <div className="card animate-fadeIn" style={{ display: 'flex', alignItems: 'center', gap: '32px', marginBottom: '32px', padding: '32px' }}>
        <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'var(--bg-inverse)', color: 'var(--text-inverse)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', fontWeight: 700, flexShrink: 0 }}>
          <User size={40} />
        </div>
        <div style={{ flex: 1 }}>
          <h2 style={{ marginBottom: '8px' }}>{form.full_name || 'New User'}</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '12px' }}>{form.target_role || 'Add target role for personalized interviews'}</p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span className="badge badge-success">{cvName ? 'CV uploaded' : 'No CV'}</span>
            {form.years_experience > 0 && <span className="badge">{form.years_experience} years exp</span>}
            <span className="badge">{experiences.length} experiences</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader size={16} className="spin" /> : <Upload size={16} />}
            <span>{uploading ? 'Uploading...' : 'Upload CV'}</span>
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '24px' }}>
        <div className="card animate-fadeIn" style={{ padding: '32px' }}>
          <h3 style={{ marginBottom: '24px' }}>Personal Information</h3>
          <form onSubmit={handleSave} style={{ display: 'grid', gap: '20px' }}>
            <div className="grid-2">
              <div className="form-group"><label className="label">Full name</label><input className="input" value={form.full_name} onChange={setField('full_name')} /></div>
              <div className="form-group"><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={setField('email')} /></div>
            </div>
            <div className="grid-2">
              <div className="form-group"><label className="label">Phone</label><input className="input" value={form.phone} onChange={setField('phone')} /></div>
              <div className="form-group"><label className="label">Location</label><input className="input" value={form.location} onChange={setField('location')} /></div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="label">Target role</label>
                <select className="input select" value={form.target_role} onChange={setField('target_role')}>
                  <option value="">Select role</option>
                  {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Years of experience</label>
                <input className="input" type="number" min={0} max={40} value={form.years_experience}
                  onChange={(event) => setForm((current) => ({ ...current, years_experience: Number(event.target.value || 0) }))} />
              </div>
            </div>
            <div className="form-group"><label className="label">LinkedIn URL</label><input className="input" value={form.linkedin_url} onChange={setField('linkedin_url')} placeholder="https://linkedin.com/in/..." /></div>
            <div className="form-group"><label className="label">Bio</label><textarea className="input textarea" value={form.bio} onChange={setField('bio')} rows={3} /></div>
            {error && <div className="badge badge-error" style={{ padding: '12px' }}>{error}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', paddingTop: '8px' }}>
              <span style={{ fontSize: '14px', color: 'var(--text-secondary)', alignSelf: 'center' }}>{cvName ? 'Current: ' + cvName : 'No CV uploaded'}</span>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? <Loader size={16} className="spin" /> : saved ? <Check size={16} /> : <Sparkles size={16} />}
                <span>{saving ? 'Saving...' : saved ? 'Saved' : 'Save changes'}</span>
              </button>
            </div>
          </form>
        </div>

        <div style={{ display: 'grid', gap: '20px' }}>
          <div className="card animate-fadeIn">
            <h4 style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI Summary</h4>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>{user?.cv_summary || cvProfile?.summary || 'Upload CV to get AI-powered summary'}</p>
            {strengths.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--success)', marginBottom: '8px', textTransform: 'uppercase' }}>Strengths</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>{strengths.map((item, i) => <span key={i} className="badge badge-success">{item}</span>)}</div>
              </div>
            )}
            {growthAreas.length > 0 && (
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--warning)', marginBottom: '8px', textTransform: 'uppercase' }}>Growth Areas</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {growthAreas.map((item, i) => (
                    <div key={i} style={{ fontSize: '13px', color: 'var(--text-secondary)', padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)' }}>{item}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="card animate-fadeIn">
            <h4 style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Skills & Role</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {form.target_role && <span className="badge">{form.target_role}</span>}
              {(cvProfile?.skills || []).slice(0, 8).map((item, i) => <span key={i} className="badge">{item}</span>)}
            </div>
          </div>
          {highlights.length > 0 && (
            <div className="card animate-fadeIn">
              <h4 style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Highlights</h4>
              <div style={{ display: 'grid', gap: '12px' }}>
                {highlights.slice(0, 3).map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)' }}>
                    <Briefcase size={16} style={{ color: 'var(--text-tertiary)', marginTop: '2px' }} />
                    <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {experiences.length > 0 && (
        <div className="card animate-fadeIn" style={{ marginTop: '24px', padding: '32px' }}>
          <h3 style={{ marginBottom: '24px' }}>Experience Timeline</h3>
          <div style={{ position: 'relative', paddingLeft: '32px', borderLeft: '2px solid var(--border)' }}>
            {experiences.slice(0, 4).map((item, index) => (
              <div key={index} style={{ position: 'relative', marginBottom: index < 3 ? '32px' : 0 }}>
                <div style={{ position: 'absolute', left: '-37px', top: '4px', width: '12px', height: '12px', borderRadius: '50%', background: index === 0 ? 'var(--bg-inverse)' : 'var(--border)', border: '2px solid var(--bg-card)' }} />
                <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                  {item.start_date || item.start || 'Present'}{(item.end_date || item.end) && ' — ' + (item.end_date || item.end)}
                </div>
                <div style={{ fontWeight: 600, marginBottom: '4px' }}>{item.title || item.role || 'Role'}</div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: '8px' }}>{item.company || 'Company'}</div>
                {item.description && <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{item.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card animate-fadeIn" style={{ marginTop: '24px', padding: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <Plug size={20} color="var(--bg-inverse)" />
          <h3 style={{ margin: 0 }}>MCP Integrations</h3>
        </div>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Connect your personal accounts — the AI Agent will use your own credentials to interact with these services.
        </p>

        {mcpError && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px', background: 'rgba(239,68,68,0.08)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '14px', color: '#ef4444' }}>
            <AlertCircle size={15} />{mcpError}
          </div>
        )}

        {mcpLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '2rem', justifyContent: 'center', color: 'var(--text-secondary)' }}>
            <Loader size={18} className="spin" /><span>Loading MCP connections...</span>
          </div>
        ) : mcpConnectors.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '14px' }}>
            No MCP connectors configured. Contact admin to enable integrations.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '12px' }}>
            {mcpConnectors.map((conn) => {
              const meta = MCP_META[conn.name] || {};
              const Icon = meta.icon || Plug;
              const color = meta.color || 'var(--bg-inverse)';
              const isLoading = mcpAction === conn.name;
              const authType = conn.auth_type || 'oauth';
              const isConnected = conn.connected;
              const hasCreds = conn.has_credentials !== false;
              const isOAuth = authType === 'oauth';
              const isApiKey = authType === 'api_key';
              const displayName = meta.label || conn.display_name || conn.name;
              return (
                <div key={conn.name} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                  <div style={{ width: 44, height: 44, borderRadius: 10, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={20} color={color} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                      <strong style={{ fontSize: '15px' }}>{displayName}</strong>
                      {isConnected ? (
                        <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: 20, background: 'rgba(16,185,129,0.12)', color: 'var(--success)', fontWeight: 600 }}>CONNECTED</span>
                      ) : hasCreds ? (
                        <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: 20, background: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}>NOT CONNECTED</span>
                      ) : (
                        <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: 20, background: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}>PENDING SETUP</span>
                      )}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{meta.desc || conn.name}</div>
                    {isConnected && (
                      <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                        {isApiKey
                          ? 'API key connected · Stored securely encrypted' + (conn.created_at ? ' · Connected ' + new Date(conn.created_at).toLocaleDateString() : '')
                          : (conn.has_refresh_token ? 'Token auto-refreshes' : 'Token') + (conn.created_at ? ' · Connected ' + new Date(conn.created_at).toLocaleDateString() : '')
                        }
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    {isConnected ? [
                      <button key="t" title={conn.enabled ? 'Temporarily disable' : 'Re-enable'} onClick={() => handleMCPToggle(conn.name, conn.enabled)} disabled={isLoading}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: conn.enabled ? 'var(--success)' : 'var(--text-tertiary)', display: 'flex', alignItems: 'center' }}>
                        {isLoading && mcpAction === conn.name ? <Loader size={17} className="spin" /> : (conn.enabled ? <ToggleRight size={22} /> : <ToggleLeft size={22} />)}
                      </button>,
                      <button key="r" title="Disconnect" onClick={() => handleMCPRemove(conn.name)} disabled={isLoading}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: '#ef4444', display: 'flex', alignItems: 'center' }}>
                        {isLoading ? <Loader size={15} className="spin" /> : <LogOut size={16} />}
                      </button>
                    ] : hasCreds ? (
                      isOAuth ? (
                        <button key="oauth" className="btn btn-primary" onClick={() => handleMCPOAuth(conn.name)} style={{ fontSize: '13px', padding: '8px 16px' }}>
                          <Plug size={14} />Connect
                        </button>
                      ) : (
                        <button key="apikey" className="btn btn-primary" onClick={() => setApiKeyModal({ connector: conn.name, name: displayName })} style={{ fontSize: '13px', padding: '8px 16px' }}>
                          <Key size={14} />Enter API Key
                        </button>
                      )
                    ) : (
                      <span key="pending" style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic' }}>Admin required</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ marginTop: '20px', padding: '12px 16px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
          <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
          <span>Your credentials are secured via encryption. Each user has their own tokens — others cannot access your connected accounts.</span>
        </div>
      </div>

      {apiKeyModal && (
        <ApiKeyModal
          connector={apiKeyModal.connector}
          name={apiKeyModal.name}
          onClose={() => setApiKeyModal(null)}
          onSubmit={handleApiKeySubmit}
          submitting={apiKeySubmitting}
        />
      )}
    </AppShell>
  );
}
