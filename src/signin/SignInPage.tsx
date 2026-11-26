import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import type { LoginArt } from '../site/fx/login-art.js';
import { Logo } from '../site/Logo';
import { usePageMeta } from '../site/seo';
import { api, signInUrl, UnauthorizedError, type Me } from './api';

/**
 * Sign in / create an account, ported from the Claude Design file `Login.dc.html`. "Get access" opens it at /login.
 *
 * Only Google is wired: it is a full-page navigation to the backend, which runs the OpenID Connect flow, checks
 * the account against its allowlist and returns to /workbench (its only allowed return path), with ?auth=<reason>
 * when it refused. That URL renders this page too and is swapped for /login. GitHub and email + password have
 * no backend yet: the form validates, but nothing is sent anywhere, and the page says so.
 */

type Mode = 'signin' | 'signup';

/** Why the last sign-in did not work, as reported by the backend's redirect (`?auth=...`). */
type AuthProblem = 'denied' | 'failed' | 'error' | 'expired';

const PROBLEM_TEXT: Record<AuthProblem, string> = {
  denied: 'That Google account is not on the invite list. Ask us for access, or sign in with the account we invited.',
  failed: 'Sign-in did not complete (it may have taken too long or been cancelled). Please try again.',
  error: 'Sign-in failed on our side. Please try again in a minute.',
  expired: 'Your session ended. Sign in again to continue.',
};

const isProblem = (v: unknown): v is AuthProblem => v === 'denied' || v === 'failed' || v === 'error' || v === 'expired';

type Auth = { kind: 'checking' } | { kind: 'signedIn'; me: Me } | { kind: 'signedOut' } | { kind: 'unreachable' };

const NOT_YET = {
  email: { signin: 'Email sign-in isn’t available yet. Continue with Google for now.', signup: 'Creating an account with email isn’t available yet. Sign up with Google for now.' },
  github: 'GitHub sign-in isn’t available yet. Continue with Google for now.',
  forgot: 'Password reset comes with email sign-in, which isn’t available yet.',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The art panel is hidden below 881px (only the logo bar stays), so the animation is only built above it. */
const WIDE = '(min-width: 881px)';

export default function SignInPage() {
  usePageMeta('/login');
  const location = useLocation();
  const navigate = useNavigate();

  // The backend reports a refused sign-in as ?auth=<reason>: read it once, then show the page as a clean /login.
  const [problem] = useState<AuthProblem | null>(() => {
    const v = new URLSearchParams(location.search).get('auth');
    return isProblem(v) ? v : null;
  });
  useEffect(() => {
    if (location.pathname !== '/login' || location.search) navigate('/login', { replace: true });
  }, [location.pathname, location.search, navigate]);

  const [auth, setAuth] = useState<Auth>({ kind: 'checking' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    api.me()
      .then((me) => { if (alive) setAuth({ kind: 'signedIn', me }); })
      .catch((e) => { if (alive) setAuth(e instanceof UnauthorizedError ? { kind: 'signedOut' } : { kind: 'unreachable' }); });
    return () => { alive = false; };
  }, [attempt]);

  const signOut = async () => {
    try {
      await api.logout();
    } catch {
      /* the session is gone either way once the cookie is cleared or has expired */
    }
    setAuth({ kind: 'signedOut' });
  };

  // ---- the illustration (design: login-art.js), only while the art panel is on screen
  const artRef = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(() => matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    if (!wide) return;
    let alive = true;
    let art: LoginArt | null = null;
    import('../site/fx/login-art.js').then((m) => {
      if (alive && artRef.current) art = m.drawLoginArt(artRef.current, { paper: '#efeee9' });
    }).catch((e) => console.error(e));
    return () => { alive = false; art?.destroy(); };
  }, [wide]);

  // ---- the form (front end only for now)
  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(false);
  const [note, setNote] = useState('');
  const up = mode === 'signup';

  const errors = () => {
    const e: { name?: string; email?: string; password?: string } = {};
    const em = email.trim();
    if (up && !name.trim()) e.name = 'Enter your name.';
    if (!em) e.email = 'Enter your email.';
    else if (!EMAIL_RE.test(em)) e.email = 'Enter a valid email address.';
    if (!password) e.password = up ? 'Choose a password.' : 'Enter your password.';
    else if (up && password.length < 8) e.password = 'Use at least 8 characters.';
    return e;
  };
  const err = tried ? errors() : {};

  const pick = (m: Mode) => { setMode(m); setTried(false); setNote(''); setShow(false); };
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    setTried(true);
    setNote(Object.keys(errors()).length ? '' : NOT_YET.email[mode]);
  };
  const edit = (set: (v: string) => void) => (ev: { target: { value: string } }) => { set(ev.target.value); setNote(''); };

  return (
    <div className="vx-login">
      <aside className="vx-art">
        <Link to="/" aria-label="Vallix Labs home" style={{ display: 'flex', width: 'max-content' }}>
          <Logo width={109} height={42} />
        </Link>
        <div className="vx-art-body">
          <h2><span style={{ color: '#2e5c36' }}>Tabular models.</span> For your problem. From your data. At <span style={{ color: '#2e5c36' }}>our speed.</span></h2>
          <div ref={artRef} className="vx-art-canvas" />
        </div>
        <div className="vx-art-foot">vallixlabs.com · Originated from P² Lab, IIT Roorkee</div>
      </aside>

      <main className="vx-login-main">
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <Link to="/" className="vx-login-back">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M14 8H3M7 4L3 8l4 4" /></svg>
            <span>Back to website</span>
          </Link>
        </div>

        <div className="vx-login-center">
          <div className="vx-login-card">
            {auth.kind === 'signedIn' ? (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <span className="vx-login-label" style={{ color: '#2e5c36' }}>Signed in</span>
                  <h1 className="vx-login-title" style={{ overflowWrap: 'anywhere' }}>{auth.me.name || auth.me.email}</h1>
                  <p className="vx-login-sub" style={{ overflowWrap: 'anywhere' }}>{auth.me.email}</p>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <Link to="/" className="vx-login-submit" style={{ flex: '1 1 150px', marginTop: 0 }}>
                    <span>Back to website</span>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" /></svg>
                  </Link>
                  <button type="button" onClick={signOut} className="vx-login-oauth" style={{ flex: '1 1 150px', height: 50 }}>Sign out</button>
                </div>
              </>
            ) : (
              <>
                <div role="group" aria-label="Sign in or create an account" className="vx-login-tabs">
                  {([['signin', 'Sign in'], ['signup', 'Create account']] as const).map(([k, label]) => (
                    <button key={k} type="button" className="vx-login-tab" aria-pressed={mode === k} onClick={() => pick(k)}>{label}</button>
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <h1 className="vx-login-title">{up ? 'Create your account.' : 'Welcome back.'}</h1>
                  <p className="vx-login-sub">{up ? 'Start building models from your own tables.' : 'Sign in to your Vallix Labs account.'}</p>
                </div>

                {auth.kind === 'unreachable' ? (
                  <div role="alert" className="vx-login-note" data-tone="error">
                    Our sign-in service isn’t answering. It may be restarting; please try again in a minute.{' '}
                    <button type="button" className="vx-login-textbtn" onClick={() => { setAuth({ kind: 'checking' }); setAttempt((n) => n + 1); }}>Try again</button>
                  </div>
                ) : problem && (
                  <div role="alert" className="vx-login-note" data-tone="error">{PROBLEM_TEXT[problem]}</div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <a href={signInUrl()} className="vx-login-oauth">
                    <GoogleMark />
                    <span>{up ? 'Sign up with Google' : 'Continue with Google'}</span>
                  </a>
                  <button type="button" className="vx-login-oauth" onClick={() => setNote(NOT_YET.github)}>
                    <GitHubMark />
                    <span>{up ? 'Sign up with GitHub' : 'Continue with GitHub'}</span>
                  </button>
                </div>

                <div aria-hidden="true" className="vx-login-or">
                  <span />
                  <span>or with email</span>
                  <span />
                </div>

                <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18, margin: 0 }}>
                  {up && (
                    <div className="vx-login-field">
                      <label htmlFor="vx-name" className="vx-login-label">Name</label>
                      <input id="vx-name" className="vx-input" type="text" autoComplete="name" placeholder="Your full name" value={name} onChange={edit(setName)} aria-invalid={!!err.name} aria-describedby={err.name ? 'vx-name-err' : undefined} />
                      {err.name && <div id="vx-name-err" className="vx-login-err">{err.name}</div>}
                    </div>
                  )}

                  <div className="vx-login-field">
                    <label htmlFor="vx-email" className="vx-login-label">Email</label>
                    <input id="vx-email" className="vx-input" type="text" inputMode="email" autoComplete="email" spellCheck={false} autoCapitalize="none" placeholder="you@company.com" value={email} onChange={edit(setEmail)} aria-invalid={!!err.email} aria-describedby={err.email ? 'vx-email-err' : undefined} />
                    {err.email && <div id="vx-email-err" className="vx-login-err">{err.email}</div>}
                  </div>

                  <div className="vx-login-field">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                      <label htmlFor="vx-password" className="vx-login-label">Password</label>
                      {!up && <button type="button" className="vx-login-textbtn" onClick={() => setNote(NOT_YET.forgot)}>Forgot password?</button>}
                    </div>
                    <div style={{ position: 'relative' }}>
                      <input id="vx-password" className="vx-input" type={show ? 'text' : 'password'} autoComplete={up ? 'new-password' : 'current-password'} placeholder={up ? 'At least 8 characters' : 'Your password'} value={password} onChange={edit(setPassword)} aria-invalid={!!err.password} aria-describedby={err.password ? 'vx-password-err' : undefined} style={{ paddingRight: 72 }} />
                      <button type="button" className="vx-login-pwtoggle" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
                    </div>
                    {err.password && <div id="vx-password-err" className="vx-login-err">{err.password}</div>}
                  </div>

                  <button type="submit" className="vx-login-submit">
                    <span>{up ? 'Create account' : 'Sign in'}</span>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" /></svg>
                  </button>
                </form>

                <div role="status" aria-live="polite">
                  {note && <div className="vx-login-note">{note}</div>}
                </div>

                <p className="vx-login-fine">We receive your name, email address and profile picture from Google and use them only to identify you.</p>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

/** Google's "G" in its standard colours (Google's branding rules for sign-in buttons do not allow a recoloured "G"). */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** GitHub's mark, in ink. */
function GitHubMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
