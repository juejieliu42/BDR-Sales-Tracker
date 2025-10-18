import { createClient } from '@supabase/supabase-js';

import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../config.js';

let client = null;
let initError = null;

export function initSupabaseClient() {
  if (client || initError) {
    return { client, error: initError };
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    initError = new Error(
      'Supabase environment variables are missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
    return { client: null, error: initError };
  }

  client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return { client, error: null };
}

export function getSupabaseClient() {
  if (!client && !initError) {
    initSupabaseClient();
  }
  return client;
}

export function getSupabaseInitError() {
  if (!client && !initError) {
    initSupabaseClient();
  }
  return initError;
}
