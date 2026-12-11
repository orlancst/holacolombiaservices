import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
}

export const AUTH_STORAGE_KEY = 'hola-colombia-auth';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        autoRefreshToken: true,
        persistSession: true,
        // The site only uses email + password, so tokens in the URL are never
        // legitimate. Ignoring them stops a crafted link from planting a session.
        detectSessionInUrl: false,
        storage: window.localStorage,
        storageKey: AUTH_STORAGE_KEY,
    }
});
