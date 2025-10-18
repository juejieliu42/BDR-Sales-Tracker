import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext.jsx';

function RegisterPage() {
  const navigate = useNavigate();
  const { signUpWithPassword, signInWithPassword, signInWithGoogle, error: authError, setError, isConfigured } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    if (authError) {
      setFormError(authError);
      if (isConfigured) {
        setError(null);
      }
    }
  }, [authError, setError, isConfigured]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    if (!isConfigured) {
      setFormError('Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return;
    }
    setIsSubmitting(true);
    setIsGoogleLoading(false);
    setFormError('');
    setInfoMessage('');
    try {
      const data = await signUpWithPassword({
        email,
        password,
        metadata: { full_name: name },
      });

      if (data?.session) {
        navigate('/app');
        return;
      }

      try {
        await signInWithPassword({ email, password });
        navigate('/app');
      } catch (_err) {
        setInfoMessage('Check your inbox to confirm your email before signing in.');
      }
    } catch (err) {
      if (err?.message) {
        setFormError(err.message);
      } else {
        setFormError('Unable to create account. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError('');
    setInfoMessage('');
    if (!isConfigured) {
      setFormError('Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return;
    }
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setFormError(err?.message ?? 'Google sign-in failed. Please try again.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-white via-slate-50 to-white px-4 py-16 text-slate-900">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-1/3 -top-1/4 h-[30rem] w-[30rem] rounded-full bg-cyan-200/45 blur-3xl" />
        <div className="absolute -right-1/4 bottom-[-25%] h-[34rem] w-[34rem] rounded-full bg-indigo-200/35 blur-[140px]" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
      </div>
      <div className="relative z-10 w-full max-w-lg space-y-8 rounded-3xl border border-slate-200 bg-white/95 p-8 shadow-xl shadow-slate-500/10 backdrop-blur">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-semibold text-slate-900">Create your workspace</h1>
          <p className="text-sm text-slate-600">Spin up your BDR command center in minutes.</p>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700" htmlFor="name">Full name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 shadow-inner shadow-slate-200 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-700" htmlFor="email">Work email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 shadow-inner shadow-slate-200 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 shadow-inner shadow-slate-200 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700" htmlFor="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                minLength={8}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 shadow-inner shadow-slate-200 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>
          {formError ? <p className="text-sm text-rose-500">{formError}</p> : null}
          {infoMessage ? <p className="text-sm text-emerald-500">{infoMessage}</p> : null}
          <button
            type="submit"
            disabled={isSubmitting || !isConfigured}
            className="w-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-500 px-6 py-3 text-sm font-semibold uppercase tracking-widest text-white shadow-lg shadow-sky-500/30 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <div className="space-y-3">
          <div className="flex items-center gap-3 text-xs uppercase tracking-[0.25em] text-slate-400">
            <span className="flex-1 border-t border-slate-200" />
            <span>Or continue with</span>
            <span className="flex-1 border-t border-slate-200" />
          </div>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading || !isConfigured}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-lg shadow-slate-400/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isGoogleLoading ? 'Redirecting...' : 'Continue with Google'}
          </button>
        </div>
        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="text-slate-900 underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
        <p className="text-center text-xs text-slate-400">
          <Link to="/">Back to landing page</Link>
        </p>
      </div>
    </div>
  );

}

export default RegisterPage;
