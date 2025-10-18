import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';

import { initSupabaseClient } from '../lib/supabaseClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [{ client: supabase, error: initError }] = useState(() => initSupabaseClient());
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState(initError ? initError.message : null);

  useEffect(() => {
    const accessToken = session?.access_token ?? null;
    if (accessToken) {
      axios.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
    } else {
      delete axios.defaults.headers.common.Authorization;
    }
  }, [session]);

  // Create axios interceptor to ensure auth header is always set
  useEffect(() => {
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        const accessToken = session?.access_token;
        if (accessToken && !config.headers.Authorization) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
    };
  }, [session]);

  useEffect(() => {
    if (!supabase) {
      setInitializing(false);
      return;
    }

    let isMounted = true;

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!isMounted) {
        return;
      }
      if (sessionError) {
        console.error('Failed to restore Supabase session', sessionError);
        setSession(null);
        setUser(null);
        setError('Session expired. Please sign in again.');
      } else {
        setSession(data.session ?? null);
        setUser(data.session?.user ?? null);
        setError(null);
      }
      setInitializing(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      setInitializing(false);
      if (newSession) {
        setError(null);
      }
    });

    return () => {
      isMounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [supabase]);

  const ensureClient = () => {
    if (supabase) {
      return supabase;
    }
    const fallbackMessage = initError?.message ?? 'Supabase authentication is not configured.';
    const err = new Error(fallbackMessage);
    setError(fallbackMessage);
    throw err;
  };

  const signInWithPassword = async ({ email, password }) => {
    const client = ensureClient();
    setError(null);
    const { data, error: signInError } = await client.auth.signInWithPassword({ email, password });
    if (signInError) {
      console.error('Supabase email sign-in failed', signInError);
      setError(signInError.message);
      throw signInError;
    }
    return data;
  };

  const signUpWithPassword = async ({ email, password, metadata }) => {
    const client = ensureClient();
    setError(null);
    const { data, error: signUpError } = await client.auth.signUp({
      email,
      password,
      options: { data: metadata ?? {} },
    });
    if (signUpError) {
      console.error('Supabase sign-up failed', signUpError);
      setError(signUpError.message);
      throw signUpError;
    }
    return data;
  };

  const signInWithGoogle = async () => {
    const client = ensureClient();
    setError(null);
    const { error: oauthError } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/app`,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });
    if (oauthError) {
      console.error('Supabase Google sign-in failed', oauthError);
      setError(oauthError.message);
      throw oauthError;
    }
  };

  const signOut = async () => {
    const client = ensureClient();
    setError(null);
    const { error: signOutError } = await client.auth.signOut({ scope: 'global' });
    if (signOutError) {
      console.error('Supabase sign-out failed', signOutError);
      setError(signOutError.message);
      throw signOutError;
    }
  };

  const value = useMemo(
    () => ({
      session,
      user,
      token: session?.access_token ?? null,
      signInWithPassword,
      signUpWithPassword,
      signInWithGoogle,
      signOut,
      initializing,
      error,
      setError,
      isConfigured: Boolean(supabase),
    }),
    [session, user, initializing, error, supabase]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
