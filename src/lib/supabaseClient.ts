import { createClient, SupabaseClient } from '@supabase/supabase-js';

const CONFIG_STORAGE_KEY = 'nynsbake_supabase_config_v1';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'local' | 'none';
}

function readLocalConfig(): { url: string; anonKey: string } | null {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { url?: unknown; anonKey?: unknown };
    if (
      typeof parsed.url === 'string' &&
      parsed.url.trim() &&
      typeof parsed.anonKey === 'string' &&
      parsed.anonKey.trim()
    ) {
      return {
        url: parsed.url.trim().replace(/\/+$/, ''),
        anonKey: parsed.anonKey.trim(),
      };
    }
  } catch {
    // ignore invalid JSON
  }
  return null;
}

export function getEnvSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (url && anonKey) {
    return { url: url.replace(/\/+$/, ''), anonKey };
  }
  return null;
}

export function getSupabaseConfig(): SupabaseConfig {
  const local = readLocalConfig();
  if (local) {
    return { ...local, source: 'local' };
  }
  const env = getEnvSupabaseConfig();
  if (env) {
    return { ...env, source: 'env' };
  }
  return { url: '', anonKey: '', source: 'none' };
}

export function isValidSupabaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

let cachedKey = '';
let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.url || !cfg.anonKey || !isValidSupabaseUrl(cfg.url)) {
    cachedKey = '';
    cachedClient = null;
    return null;
  }
  const cacheSignature = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedKey === cacheSignature) {
    return cachedClient;
  }
  cachedKey = cacheSignature;
  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  return cachedClient;
}

export function saveLocalSupabaseConfig(url: string, anonKey: string): void {
  const cleaned = {
    url: url.trim().replace(/\/+$/, ''),
    anonKey: anonKey.trim(),
  };
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(cleaned));
  cachedKey = '';
  cachedClient = null;
}

export function clearLocalSupabaseConfig(): void {
  localStorage.removeItem(CONFIG_STORAGE_KEY);
  cachedKey = '';
  cachedClient = null;
}
