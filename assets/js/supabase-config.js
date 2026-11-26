/**
 * TAVRICON Supabase & API Configuration Module
 * 
 * Instructions:
 * You can paste your Supabase Project URL and Public Anon Key below,
 * OR enter them directly inside the Admin Dashboard Settings UI at /admin
 * (where they are saved securely in your browser's localStorage).
 */

(function (window) {
  'use strict';

  // 1. DEFAULT PLACEHOLDERS / HARDCODED FALLBACKS
  // Replace these with your actual Supabase credentials, or enter them in the /admin UI.
  const DEFAULT_CONFIG = {
    // e.g. "https://xyzcompany.supabase.co"
    supabaseUrl: 'https://your-project-id.supabase.co',
    // e.g. "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    supabaseAnonKey: 'your-supabase-public-anon-key',
    // The single authorized admin email for RLS write permissions
    adminEmail: 'adityapratapsingh9211@gmail.com',
    // IndexNow API Key (32-character hex key generated at bing.com/indexnow)
    indexNowKey: 'tavricon_indexnow_key_2026',
    // Storage bucket name
    storageBucket: 'tavricon-media'
  };

  // 2. RETRIEVE ACTIVE CONFIG (localStorage overrides defaults)
  function getConfig() {
    try {
      const stored = localStorage.getItem('tavricon_admin_config');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          supabaseUrl: parsed.supabaseUrl || DEFAULT_CONFIG.supabaseUrl,
          supabaseAnonKey: parsed.supabaseAnonKey || DEFAULT_CONFIG.supabaseAnonKey,
          adminEmail: parsed.adminEmail || DEFAULT_CONFIG.adminEmail,
          indexNowKey: parsed.indexNowKey || DEFAULT_CONFIG.indexNowKey,
          storageBucket: parsed.storageBucket || DEFAULT_CONFIG.storageBucket
        };
      }
    } catch (e) {
      console.warn('[TAVRICON] Unable to read localStorage config:', e);
    }
    return Object.assign({}, DEFAULT_CONFIG);
  }

  // 3. SAVE CONFIG (from /admin settings screen)
  function saveConfig(newConfig) {
    const current = getConfig();
    const updated = Object.assign({}, current, newConfig);
    try {
      localStorage.setItem('tavricon_admin_config', JSON.stringify(updated));
      return true;
    } catch (e) {
      console.error('[TAVRICON] Failed to save config to localStorage:', e);
      return false;
    }
  }

  // 4. CHECK IF SUPABASE IS CONFIGURED
  function isConfigured() {
    const cfg = getConfig();
    return (
      cfg.supabaseUrl &&
      cfg.supabaseAnonKey &&
      !cfg.supabaseUrl.includes('your-project-id') &&
      !cfg.supabaseAnonKey.includes('your-supabase-public-anon-key')
    );
  }

  // 5. GET SUPABASE CLIENT INSTANCE
  let supabaseInstance = null;
  function getClient() {
    if (supabaseInstance) return supabaseInstance;

    // Do NOT initialize or make network requests if unconfigured/placeholder
    if (!isConfigured()) {
      return null;
    }

    const cfg = getConfig();
    if (typeof window.supabase !== 'undefined' && typeof window.supabase.createClient === 'function') {
      try {
        supabaseInstance = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        });
        return supabaseInstance;
      } catch (err) {
        console.error('[TAVRICON] Error initializing Supabase client:', err);
        return null;
      }
    } else {
      console.warn('[TAVRICON] Supabase JS SDK not yet loaded in window.');
      return null;
    }
  }

  // EXPORT TO GLOBAL SCOPE
  window.TavriconConfig = {
    get: getConfig,
    save: saveConfig,
    isConfigured: isConfigured,
    getClient: getClient,
    defaults: DEFAULT_CONFIG
  };

})(window);
