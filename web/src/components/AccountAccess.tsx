import { useState, type FormEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { currentSession, demoAuth, firebaseConfigured, authMessage } from '../services/auth';
import './account-access.css';

export function AccountAccess({
  name,
  setName,
  signup,
  destination,
  prepare,
}: {
  name: string;
  setName: (value: string) => void;
  signup: boolean;
  destination: string;
  prepare: () => Promise<unknown>;
}) {
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [busy, setBusy] = useState(''),
    [error, setError] = useState(''),
    [note, setNote] = useState('');
  const [invalid, setInvalid] = useState('');
  async function open(mode: 'account' | 'guest' | 'demo') {
    setBusy(mode);
    setError('');
    setInvalid('');
    setNote('');
    try {
      await prepare();
      if (mode === 'demo') await demoAuth.signIn(name);
      else {
        const client = await import('../services/firebaseClient');
        if (mode === 'guest') await client.guestFirebase(name);
        else if (signup) await client.signUpFirebase(name, email, password);
        else await client.signInFirebase(email, password);
      }
      location.hash = destination;
    } catch (reason) {
      if (mode === 'demo')
        setError(
          'The sample workspace could not open. Check your connection and allow browser storage.',
        );
      else setError(authMessage(reason));
      setBusy('');
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing = Array.from(event.currentTarget.querySelectorAll('input')).find(
      (input) => !input.checkValidity(),
    );
    if (missing) {
      setInvalid(missing.name);
      setError(
        missing.name === 'email'
          ? 'Enter a valid email address.'
          : `Use a password with at least ${signup ? 8 : 1} characters.`,
      );
      missing.focus();
      return;
    }
    void open('account');
  }
  return (
    <>
      {firebaseConfigured && (
        <form noValidate onSubmit={submit} className="account-access">
          <label>
            What should we call you? <span>(optional)</span>
            <input
              name="name"
              autoComplete="given-name"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your first name"
            />
          </label>
          <label>
            Email address
            <input
              name="email"
              aria-label="Email address"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              aria-invalid={invalid === 'email' || undefined}
              aria-describedby={invalid === 'email' ? 'account-error' : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                if (invalid === 'email') {
                  setInvalid('');
                  setError('');
                }
              }}
              onBlur={(e) => {
                if (email && !e.target.validity.valid) {
                  setInvalid('email');
                  setError('Enter a valid email address.');
                }
              }}
            />
            {invalid === 'email' && error && (
              <small id="account-error" className="field-error" role="alert">
                {error}
              </small>
            )}
          </label>
          <label>
            Password
            <input
              name="password"
              aria-label="Password"
              type="password"
              autoComplete={signup ? 'new-password' : 'current-password'}
              minLength={signup ? 8 : 1}
              required
              maxLength={128}
              value={password}
              aria-invalid={invalid === 'password' || undefined}
              aria-describedby={invalid === 'password' ? 'account-error' : undefined}
              onChange={(e) => {
                setPassword(e.target.value);
                if (invalid === 'password') {
                  setInvalid('');
                  setError('');
                }
              }}
            />
            {invalid === 'password' && error && (
              <small id="account-error" className="field-error" role="alert">
                {error}
              </small>
            )}
          </label>
          <button className="venue-pill venue-pill--dark" disabled={!!busy}>
            {busy === 'account' ? 'Opening your workspace…' : signup ? 'Create account' : 'Sign in'}
            <ArrowUpRight size={17} />
          </button>
          {!signup && (
            <button
              className="text-button"
              type="button"
              disabled={!!busy}
              onClick={async () => {
                if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                  setInvalid('email');
                  setError('Enter your email address before requesting a password reset.');
                  return;
                }
                setBusy('reset');
                setError('');
                try {
                  const client = await import('../services/firebaseClient');
                  await client.resetFirebasePassword(email);
                  setNote(
                    'If this email has an account, its password reset instructions arrive by email.',
                  );
                } catch (reason) {
                  setError(authMessage(reason));
                } finally {
                  setBusy('');
                }
              }}
            >
              Reset password
            </button>
          )}
        </form>
      )}
      {error && !invalid && (
        <p id="account-error" role="alert">
          {error}
        </p>
      )}
      {note && <p role="status">{note}</p>}
      {firebaseConfigured && (
        <div className="account-alternatives">
          <a
            className="text-button"
            href={`#${signup ? 'signin' : 'signup'}?next=${encodeURIComponent(destination)}`}
          >
            {signup ? 'Already have an account? Sign in' : 'Create an account'}
          </a>
          <button
            className="venue-pill"
            type="button"
            disabled={!!busy}
            onClick={() => void open('guest')}
          >
            {busy === 'guest'
              ? 'Opening your workspace…'
              : currentSession()?.mode === 'firebase'
                ? 'Continue planning'
                : 'Continue as guest'}
            <ArrowUpRight size={17} />
          </button>
          <p>
            A guest brief stays linked to this browser. Create an account to use it on another
            device.
          </p>
        </div>
      )}
      <div className="venue-auth-note">
        <strong>Explore the sample workspace</strong>
        <p>Try the existing sample events, quotations, agreements, and payments.</p>
        {!firebaseConfigured && (
          <label>
            Your name{' '}
            <input
              aria-label="What should we call you? (optional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}
        <button
          className="text-button"
          type="button"
          disabled={!!busy}
          onClick={() => void open('demo')}
        >
          {busy === 'demo' ? 'Opening your workspace…' : 'Continue with demo account'}
        </button>
      </div>
    </>
  );
}
