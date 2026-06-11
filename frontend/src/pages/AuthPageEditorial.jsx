import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader,
  Mail,
} from 'lucide-react';
import {
  authLogin,
  authMe,
  authOAuthStartUrl,
  authRegister,
  authResetPassword,
  authSendEmailCode,
} from '../services/api';
import { useAuth } from '../contexts/authContext';

const REGISTER_STEPS = [
  { id: 'account', label: 'Account' },
  { id: 'profile', label: 'Profile' },
  { id: 'goals', label: 'Goals' },
];

const DEFAULT_FORM = {
  email: '',
  password: '',
  verification_code: '',
  reset_code: '',
  reset_password: '',
  full_name: '',
  phone: '',
  location: '',
  linkedin_url: '',
  target_role: '',
  years_experience: '',
  bio: '',
};

const HERO_LINES = [
  'Build your profile once. Practice smarter every time.',
  'Train with AI feedback tuned to your target role.',
  'Turn every mock interview into measurable progress.',
];

function GoogleIcon() {
  return (
    <svg className="auth-provider-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.37c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37z" />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg className="auth-provider-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 .5C5.65.5.5 5.65.5 12c0 5.1 3.29 9.4 7.86 10.93.58.1.79-.25.79-.56v-2.16c-3.2.7-3.87-1.36-3.87-1.36-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.25 3.33.95.1-.74.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.16 1.18A10.9 10.9 0 0 1 12 6.02c.98 0 1.96.13 2.88.39 2.2-1.49 3.16-1.18 3.16-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.26 5.68.42.36.78 1.07.78 2.16v3.15c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

export default function AuthPageEditorial() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { login } = useAuth();
  const [tab, setTab] = useState('login');
  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState('');
  const [codeLoading, setCodeLoading] = useState('');
  const [codeSent, setCodeSent] = useState({ register: false, reset_password: false });
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [heroLineIndex, setHeroLineIndex] = useState(0);
  const [heroText, setHeroText] = useState('');
  const [deletingHeroText, setDeletingHeroText] = useState(false);

  const step = REGISTER_STEPS[stepIndex];
  const passwordScore = useMemo(() => {
    let score = 0;
    if (form.password.length >= 8) score += 1;
    if (/[A-Z]/.test(form.password)) score += 1;
    if (/\d/.test(form.password)) score += 1;
    if (/[^A-Za-z0-9]/.test(form.password)) score += 1;
    return score;
  }, [form.password]);

  useEffect(() => {
    const currentLine = HERO_LINES[heroLineIndex];
    const isComplete = heroText === currentLine;
    const isEmpty = heroText.length === 0;
    const delay = isComplete && !deletingHeroText ? 2200 : deletingHeroText ? 70 : 105;

    const timer = window.setTimeout(() => {
      if (!deletingHeroText && isComplete) {
        setDeletingHeroText(true);
        return;
      }
      if (deletingHeroText && isEmpty) {
        setDeletingHeroText(false);
        setHeroLineIndex((current) => (current + 1) % HERO_LINES.length);
        return;
      }
      setHeroText((current) => (
        deletingHeroText
          ? current.slice(0, -1)
          : currentLine.slice(0, current.length + 1)
      ));
    }, delay);

    return () => window.clearTimeout(timer);
  }, [deletingHeroText, heroLineIndex, heroText]);

  useEffect(() => {
    const oauthToken = searchParams.get('oauth_token');
    const oauthError = searchParams.get('oauth_error');
    const nextPath = searchParams.get('next') || '/dashboard';

    if (oauthError) {
      setError(oauthError);
      setSearchParams({}, { replace: true });
      return;
    }

    if (!oauthToken) return;

    login(oauthToken, null);
    authMe()
      .then((user) => {
        login(oauthToken, user);
        navigate(nextPath, { replace: true });
      })
      .catch(() => {
        setError('Could not finish OAuth login. Please try again.');
        setSearchParams({}, { replace: true });
      });
  }, [login, navigate, searchParams, setSearchParams]);

  const setField = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setError('');
    setStepIndex(0);
  };

  const validateCurrentStep = () => {
    if (tab === 'login') return true;
    if (tab === 'forgot') {
      if (!form.email) return 'Email is required.';
      if (!form.reset_code.trim()) return 'Enter the reset code from your email.';
      if (!form.reset_password || form.reset_password.length < 8) return 'New password must be at least 8 characters.';
      return true;
    }
    if (step.id === 'account') {
      if (!form.email || !form.password) return 'Email and password are required.';
      if (form.password.length < 8) return 'Password must be at least 8 characters.';
      if (passwordScore < 2) return 'Use a stronger password with letters and numbers.';
      if (!form.verification_code.trim()) return 'Enter the verification code from your email.';
    }
    if (step.id === 'profile' && !form.full_name.trim()) return 'Full name is required.';
    if (step.id === 'goals' && !form.target_role.trim()) return 'Target role helps personalize your practice.';
    return true;
  };

  const nextStep = () => {
    const result = validateCurrentStep();
    if (result !== true) {
      setError(result);
      return;
    }
    setError('');
    setStepIndex((current) => Math.min(current + 1, REGISTER_STEPS.length - 1));
  };

  const startOAuth = (provider) => {
    setError('');
    setOauthLoading(provider);
    window.location.href = authOAuthStartUrl(provider, '/learning-paths');
  };

  const sendCode = async (purpose) => {
    if (!form.email) {
      setError('Enter your email first.');
      return;
    }
    setError('');
    setCodeLoading(purpose);
    try {
      await authSendEmailCode(form.email, purpose);
      setCodeSent((current) => ({ ...current, [purpose]: true }));
    } catch (err) {
      setError(err.message || 'Could not send verification email.');
    } finally {
      setCodeLoading('');
    }
  };

  const submitAuth = async (event) => {
    event.preventDefault();
    const validation = validateCurrentStep();
    if (validation !== true) {
      setError(validation);
      return;
    }
    if (tab === 'register' && stepIndex < REGISTER_STEPS.length - 1) {
      nextStep();
      return;
    }

    setError('');
    setLoading(true);
    try {
      if (tab === 'forgot') {
        await authResetPassword({
          email: form.email,
          code: form.reset_code,
          new_password: form.reset_password,
        });
        setError('');
        switchTab('login');
        return;
      }

      const payload = {
        ...form,
        years_experience: Number(form.years_experience || 0),
      };
      const res = tab === 'login'
        ? await authLogin({ email: form.email, password: form.password }, { timeoutMs: 12000 })
        : await authRegister(payload);

      if (!res?.access_token || !res?.user) throw new Error('Cannot receive login data.');
      login(res.access_token, res.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-showcase" aria-label="InterviewAI">
        <div className="auth-brand-row">
          <img className="auth-brand-image" src="/InterviewAI_Logo.png" alt="InterviewAI" />
          <div>
            <strong>InterviewAI</strong>
            <small>Operating System</small>
          </div>
        </div>
        <div className="auth-showcase-copy">
          <p className="auth-kicker">Personalized interview practice</p>
          <h1 className="auth-typewriter" aria-live="polite">
            {heroText}
            <span className="auth-typewriter-caret" aria-hidden="true" />
          </h1>
          <p>
            Sign in quickly with OAuth or create a guided profile so the app can tune questions,
            learning paths, and feedback to your target role.
          </p>
        </div>
        <div className="auth-preview-panel">
          <div>
            <span className="auth-preview-label">Next session</span>
            <strong>{form.target_role || 'Software Engineer'} mock interview</strong>
          </div>
          <div className="auth-preview-meter"><span style={{ width: `${35 + passwordScore * 12}%` }} /></div>
        </div>
      </section>

      <main className="auth-container">
        <div className="auth-header">
          <div className="auth-logo">
            <img className="auth-logo-img" src="/InterviewAI_Logo.png" alt="" />
            <span>InterviewAI</span>
          </div>
          <h2 className="auth-title">
            {tab === 'login' ? 'Welcome back' : tab === 'forgot' ? 'Reset password' : 'Create your account'}
          </h2>
          <p className="auth-subtitle">
            {tab === 'login'
              ? 'Continue your practice in seconds.'
              : tab === 'forgot'
                ? 'We will send a secure code to your email.'
                : 'Verify your email, then finish your profile.'}
          </p>
        </div>

        <div className="auth-card">
          <div className="auth-tabs">
            <button className={`auth-tab${tab === 'login' ? ' active' : ''}`} onClick={() => switchTab('login')} type="button">
              Sign in
            </button>
            <button className={`auth-tab${tab === 'register' ? ' active' : ''}`} onClick={() => switchTab('register')} type="button">
              Sign up
            </button>
          </div>

          {tab !== 'forgot' && (
            <div className="auth-oauth-row">
              <button type="button" className="auth-oauth-btn" onClick={() => startOAuth('google')} disabled={Boolean(oauthLoading)}>
                {oauthLoading === 'google' ? <Loader size={18} className="spin" /> : <GoogleIcon />}
                Sign in with Google
              </button>
              <button type="button" className="auth-oauth-btn" onClick={() => startOAuth('github')} disabled={Boolean(oauthLoading)}>
                {oauthLoading === 'github' ? <Loader size={18} className="spin" /> : <GithubIcon />}
                GitHub
              </button>
            </div>
          )}

          {tab !== 'forgot' && <div className="auth-divider"><span>or use email</span></div>}

          {tab === 'register' && (
            <div className="auth-stepper">
              {REGISTER_STEPS.map((item, index) => (
                <div key={item.id} className={`auth-step${index === stepIndex ? ' active' : ''}${index < stepIndex ? ' done' : ''}`}>
                  <span>{index < stepIndex ? <Check size={14} /> : index + 1}</span>
                  {item.label}
                </div>
              ))}
            </div>
          )}

          <form className="auth-form" onSubmit={submitAuth}>
            {(tab === 'login' || tab === 'forgot' || step.id === 'account') && (
              <>
                <div className="form-group">
                  <label className="label">Email</label>
                  <div className="auth-input-icon">
                    <Mail size={18} />
                    <input className="input" type="email" value={form.email} onChange={setField('email')} placeholder="you@example.com" required />
                  </div>
                </div>
                {tab !== 'forgot' && (
                  <div className="form-group">
                    <label className="label">Password</label>
                    <div className="password-input">
                      <input className="input" type={showPw ? 'text' : 'password'} value={form.password} onChange={setField('password')} placeholder="Enter your password" required minLength={tab === 'register' ? 8 : 6} />
                      <button type="button" className="password-toggle" onClick={() => setShowPw((current) => !current)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                        {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {tab === 'register' && <div className={`auth-password-strength score-${passwordScore}`}><span /></div>}
                    {tab === 'login' && (
                      <button className="btn-link auth-forgot-link" type="button" onClick={() => switchTab('forgot')}>
                        Forgot password?
                      </button>
                    )}
                  </div>
                )}

                {tab === 'register' && (
                  <div className="form-group">
                    <label className="label">Email verification code</label>
                    <div className="auth-code-row">
                      <input className="input" type="text" inputMode="numeric" maxLength={6} value={form.verification_code} onChange={setField('verification_code')} placeholder="123456" required />
                      <button className="auth-code-btn" type="button" onClick={() => sendCode('register')} disabled={codeLoading === 'register'}>
                        {codeLoading === 'register' ? <Loader size={16} className="spin" /> : codeSent.register ? 'Resend' : 'Send code'}
                      </button>
                    </div>
                    {codeSent.register && <p className="auth-help">We sent a 6-digit code to your email.</p>}
                  </div>
                )}

                {tab === 'forgot' && (
                  <>
                    <div className="form-group">
                      <label className="label">Reset code</label>
                      <div className="auth-code-row">
                        <input className="input" type="text" inputMode="numeric" maxLength={6} value={form.reset_code} onChange={setField('reset_code')} placeholder="123456" required />
                        <button className="auth-code-btn" type="button" onClick={() => sendCode('reset_password')} disabled={codeLoading === 'reset_password'}>
                          {codeLoading === 'reset_password' ? <Loader size={16} className="spin" /> : codeSent.reset_password ? 'Resend' : 'Send code'}
                        </button>
                      </div>
                      {codeSent.reset_password && <p className="auth-help">Check your inbox for the reset code.</p>}
                    </div>
                    <div className="form-group">
                      <label className="label">New password</label>
                      <input className="input" type="password" value={form.reset_password} onChange={setField('reset_password')} placeholder="At least 8 characters" required minLength={8} />
                    </div>
                  </>
                )}
              </>
            )}

            {tab === 'register' && step.id === 'profile' && (
              <>
                <div className="form-group">
                  <label className="label">Full name</label>
                  <input className="input" type="text" value={form.full_name} onChange={setField('full_name')} placeholder="Nguyen Van A" required />
                </div>
                <div className="auth-field-grid">
                  <div className="form-group">
                    <label className="label">Phone</label>
                    <input className="input" type="tel" value={form.phone} onChange={setField('phone')} placeholder="+84..." />
                  </div>
                  <div className="form-group">
                    <label className="label">Location</label>
                    <input className="input" type="text" value={form.location} onChange={setField('location')} placeholder="Ho Chi Minh City" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="label">LinkedIn</label>
                  <input className="input" type="url" value={form.linkedin_url} onChange={setField('linkedin_url')} placeholder="https://linkedin.com/in/..." />
                </div>
              </>
            )}

            {tab === 'register' && step.id === 'goals' && (
              <>
                <div className="form-group">
                  <label className="label">Target role</label>
                  <input className="input" type="text" value={form.target_role} onChange={setField('target_role')} placeholder="Backend Engineer" required />
                </div>
                <div className="form-group">
                  <label className="label">Years of experience</label>
                  <input className="input" type="number" min="0" max="40" value={form.years_experience} onChange={setField('years_experience')} placeholder="1" />
                </div>
                <div className="form-group">
                  <label className="label">Short bio</label>
                  <textarea className="input auth-textarea" value={form.bio} onChange={setField('bio')} placeholder="What interviews are you preparing for?" rows={4} />
                </div>
              </>
            )}

            {error && <div className="auth-error">{error}</div>}

            <div className="auth-actions">
              {((tab === 'register' && stepIndex > 0) || tab === 'forgot') && (
                <button
                  type="button"
                  className="btn auth-back-btn"
                  onClick={() => {
                    setError('');
                    if (tab === 'forgot') {
                      switchTab('login');
                    } else {
                      setStepIndex((current) => current - 1);
                    }
                  }}
                >
                  <ArrowLeft size={18} />
                  Back
                </button>
              )}
              <button className="btn btn-secondary btn-full" type="submit" disabled={loading}>
                {loading ? <Loader size={18} className="spin" /> : (
                  <>
                    <span>{tab === 'login' ? 'Sign in' : tab === 'forgot' ? 'Reset password' : stepIndex === REGISTER_STEPS.length - 1 ? 'Create account' : 'Continue'}</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </div>
          </form>

          <p className="auth-switch-copy">
            {tab === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button className="btn-link" onClick={() => switchTab(tab === 'login' ? 'register' : 'login')} type="button">
              {tab === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
