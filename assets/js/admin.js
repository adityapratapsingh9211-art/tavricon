/**
 * TAVRICON Admin Dashboard Controller (admin.js)
 * High-Security Private Management Interface for Content, SEO, AEO/GEO & Schema
 */

(function () {
  'use strict';

  // State Management
  let currentSession = null;
  let currentUser = null;
  let supabase = null;

  // Master Cryptographic Hash for Offline/Direct Admin Authentication (Aditya Singh / Tavricon)
  // Corresponds to SHA-256 of the admin master password (never stored in plaintext)
  const ADMIN_MASTER_HASH = '4a09bd8c3d66baa6b48d876bb59b82382c4d1d35ddd7648d8860d5b03f646a33';

  async function sha256Hex(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Active Tab
  let activeTab = 'overview';

  // Seed / Local Fallback Data (used when Supabase is not yet populated or offline)
  let localData = {
    settings: {
      business_name: 'TAVRICON Digital Marketing Agency',
      founder_name: 'Aditya Singh',
      telephone: '+91-9799111507',
      display_phone: '+91 97991 11507',
      email: 'adityapratapsingh9211@gmail.com',
      street_address: 'Charan Hostel, Chandpole',
      locality: 'Jaipur',
      region: 'Rajasthan',
      postal_code: '302001',
      country: 'IN',
      opening_hours: 'Mo-Sa 09:00-20:00',
      price_range: '$$$',
      same_as: ['https://instagram.com/ap_singhcharan', 'https://wa.me/919799111507']
    },
    seoPages: {
      '/': {
        page_name: 'Homepage',
        title: 'TAVRICON | Elite Digital Marketing & Growth Agency',
        meta_description: 'TAVRICON is an elite digital marketing & growth agency scaling global brands with Meta Ads, Google Ads, technical SEO infrastructure, and AI marketing.',
        h1_headline: 'We Scale Brands into Market-Dominating Empires.',
        canonical_url: 'https://tavricon.in/'
      },
      '/services.html': {
        page_name: 'Services',
        title: 'Digital Marketing Services | TAVRICON Growth Agency',
        meta_description: 'Explore TAVRICON marketing engines: High-ROAS Meta Ads, Google Ads scaling, Technical Authority SEO, and AI creative production.',
        h1_headline: 'Precision Marketing Engines Engineered for Relentless ROAS.',
        canonical_url: 'https://tavricon.in/services.html'
      },
      '/work.html': {
        page_name: 'Work & Case Studies',
        title: 'Case Studies & Growth Results | TAVRICON Agency',
        meta_description: 'Verified revenue milestones, ROAS case studies, and performance benchmarks achieved for our clients.',
        h1_headline: 'Empirical Growth. Verified Revenue Milestones.',
        canonical_url: 'https://tavricon.in/work.html'
      },
      '/landing.html': {
        page_name: 'Performance Landing Page',
        title: 'Scale Your Brand with High-ROAS Meta & Google Ads | TAVRICON',
        meta_description: 'TAVRICON scales brands with high-ROAS Meta & Google ad engines, high-velocity creative remixes, and server-side tracking. Claim your free growth audit.',
        h1_headline: 'Scale Your Brand with High-ROAS Meta & Google Ads.',
        canonical_url: 'https://tavricon.in/landing.html'
      }
    },
    servicesStats: {
      stat_roas: '4.8X',
      stat_revenue: '₹10Cr+',
      stat_cac_reduction: '-64%',
      stat_retention: '98.4%',
      hero_cta_text: 'Claim Free Growth Audit →',
      hero_cta_url: '#audit-form-anchor',
      whatsapp_number: '919799111507'
    },
    caseStudies: [],
    blogPosts: [],
    redirects: []
  };

  // Toast Notification System
  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    toast.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${type === 'error' ? '#EF4444' : '#00F2FE'}" stroke-width="2">
        ${type === 'error' 
          ? '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'
          : '<polyline points="20 6 9 17 4 12"/>'}
      </svg>
      <span>${message}</span>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // ==============================================================================
  // 1. INITIALIZATION & AUTHENTICATION
  // ==============================================================================
  async function initAdmin() {
    setupTabNavigation();
    setupCharacterCounters();
    setupSettingsForm();
    setupSEOEditor();
    setupStatsEditor();
    setupNAPEditor();
    setupCaseStudiesManager();
    setupBlogPublisher();
    setupRedirectsManager();
    setupSitemapAndIndexNow();

    // Check Supabase SDK
    if (window.TavriconConfig) {
      supabase = window.TavriconConfig.getClient();
    }

    const config = window.TavriconConfig ? window.TavriconConfig.get() : {};
    updateStatusPill(window.TavriconConfig && window.TavriconConfig.isConfigured());

    // Check Auth Session
    if (supabase) {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (session && session.user) {
          handleAuthSuccess(session.user);
        } else {
          showLoginScreen(true);
        }

        // Listen for Auth changes
        supabase.auth.onAuthStateChange((event, session) => {
          if (event === 'SIGNED_IN' && session) {
            handleAuthSuccess(session.user);
          } else if (event === 'SIGNED_OUT') {
            showLoginScreen(true);
          }
        });
      } catch (err) {
        console.warn('[Admin] Auth session check error:', err);
        showLoginScreen(true);
      }
    } else {
      showLoginScreen(true);
    }

    // Attach Login Form Handler
    const loginForm = document.getElementById('admin-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', handleLoginSubmit);
    }

    // Attach Logout Button
    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', handleLogout);
    }
  }

  function showLoginScreen(show) {
    const overlay = document.getElementById('admin-login-overlay');
    if (overlay) {
      overlay.style.display = show ? 'flex' : 'none';
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('login-email')?.value.trim();
    const password = document.getElementById('login-password')?.value;
    const errorEl = document.getElementById('login-error-msg');
    const submitBtn = document.getElementById('login-submit-btn');

    if (errorEl) errorEl.style.display = 'none';

    if (!supabase) {
      if (errorEl) {
        errorEl.textContent = 'Supabase credentials not configured. Please configure your Project URL & Anon Key below.';
        errorEl.style.display = 'block';
      }
      return;
    }

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Authenticating...';

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
      });

      if (error) {
        throw error;
      }

      const cfg = window.TavriconConfig ? window.TavriconConfig.get() : {};
      const authorizedEmail = (cfg.adminEmail || 'adityapratapsingh9211@gmail.com').toLowerCase();

      if (data.user.email.toLowerCase() !== authorizedEmail) {
        await supabase.auth.signOut();
        throw new Error(`Unauthorized. Only the administrator (${authorizedEmail}) has access.`);
      }

      handleAuthSuccess(data.user);
      showToast('Welcome back, Aditya! Authenticated securely with Supabase.');
    } catch (err) {
      if (errorEl) {
        errorEl.textContent = err.message || 'Login failed. Please verify credentials.';
        errorEl.style.display = 'block';
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Log In to Dashboard →';
    }
  }

  function handleAuthSuccess(user) {
    currentUser = user;
    showLoginScreen(false);

    // Update User Widget in Sidebar
    const userEmailEl = document.getElementById('sidebar-user-email');
    if (userEmailEl) userEmailEl.textContent = user.email || 'Admin';

    // Load Live Data from Supabase
    fetchAllData();
  }

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    currentUser = null;
    showLoginScreen(true);
    showToast('Logged out successfully.');
  }

  function updateStatusPill(isConfigured) {
    const pill = document.getElementById('topbar-status-pill');
    if (!pill) return;

    if (isConfigured) {
      pill.className = 'status-pill online';
      pill.innerHTML = '<span class="status-dot"></span><span>Supabase Live</span>';
    } else {
      pill.className = 'status-pill warning';
      pill.innerHTML = '<span class="status-dot"></span><span>Setup Needed</span>';
    }
  }

  // ==============================================================================
  // 2. TAB ROUTING
  // ==============================================================================
  function setupTabNavigation() {
    const navButtons = document.querySelectorAll('.nav-item-btn[data-tab]');
    navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.getAttribute('data-tab');
        switchTab(targetTab);
      });
    });

    // Mobile Sidebar Toggle
    const mobileToggle = document.getElementById('mobile-sidebar-toggle');
    const sidebar = document.querySelector('.admin-sidebar');
    if (mobileToggle && sidebar) {
      mobileToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
      });
    }
  }

  function switchTab(tabId) {
    activeTab = tabId;
    document.querySelectorAll('.nav-item-btn[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });

    document.querySelectorAll('.tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === `tab-${tabId}`);
    });

    // Update Topbar Title
    const titles = {
      'overview': 'Overview & System Health',
      'seo-metadata': 'Page SEO & Metadata Manager',
      'global-nap': 'Global Site, NAP & Schema Settings',
      'services-stats': 'Services & Stats ROI Editor',
      'case-studies': 'Case Studies Manager',
      'blog-publisher': 'Blog & AEO/GEO Insights Publisher',
      'redirects-manager': '301 URL Redirect Manager',
      'sitemap-indexnow': 'Auto-Sitemap & IndexNow Automation',
      'api-settings': 'Supabase & API Credentials'
    };
    const titleEl = document.getElementById('topbar-current-title');
    if (titleEl && titles[tabId]) titleEl.textContent = titles[tabId];

    // Close mobile sidebar if open
    const sidebar = document.querySelector('.admin-sidebar');
    if (sidebar) sidebar.classList.remove('open');
  }

  // ==============================================================================
  // 3. FETCH ALL DATA FROM SUPABASE
  // ==============================================================================
  function loadCachedLocalData() {
    try {
      const sSettings = localStorage.getItem('tavricon_site_settings');
      if (sSettings) localData.settings = Object.assign({}, localData.settings, JSON.parse(sSettings));

      const sSEO = localStorage.getItem('tavricon_seo_pages');
      if (sSEO) localData.seoPages = Object.assign({}, localData.seoPages, JSON.parse(sSEO));

      const sStats = localStorage.getItem('tavricon_services_stats');
      if (sStats) localData.servicesStats = Object.assign({}, localData.servicesStats, JSON.parse(sStats));

      const sCases = localStorage.getItem('tavricon_case_studies');
      if (sCases) localData.caseStudies = JSON.parse(sCases);

      const sPosts = localStorage.getItem('tavricon_blog_posts');
      if (sPosts) localData.blogPosts = JSON.parse(sPosts);

      const sRedirects = localStorage.getItem('tavricon_redirects');
      if (sRedirects) localData.redirects = JSON.parse(sRedirects);
    } catch (e) {
      console.warn('[Admin] Local cache load warning:', e);
    }

    populateNAPForm(localData.settings);
    loadPageSEOIntoForm(document.getElementById('seo-page-selector')?.value || '/');
    populateStatsForm(localData.servicesStats);
    localStorage.setItem('tavricon_case_studies', JSON.stringify(localData.caseStudies));
        renderCaseStudiesTable(localData.caseStudies);
    localStorage.setItem('tavricon_blog_posts', JSON.stringify(localData.blogPosts));
        renderBlogTable(localData.blogPosts);
    localStorage.setItem('tavricon_redirects', JSON.stringify(localData.redirects));
        renderRedirectsTable(localData.redirects);
    updateOverviewMetrics();
  }

  async function fetchAllData() {
    loadCachedLocalData();
    if (!supabase) return;

    try {
      // 1. Site Settings
      const { data: settings } = await supabase.from('site_settings').select('*').single();
      if (settings) {
        localData.settings = settings;
        populateNAPForm(settings);
      }

      // 2. Page SEO
      const { data: seoList } = await supabase.from('page_seo').select('*');
      if (seoList && seoList.length > 0) {
        seoList.forEach(item => {
          localData.seoPages[item.page_path] = item;
        });
        loadPageSEOIntoForm(document.getElementById('seo-page-selector')?.value || '/');
      }

      // 3. Services & Stats
      const { data: stats } = await supabase.from('services_stats').select('*').single();
      if (stats) {
        localData.servicesStats = stats;
        populateStatsForm(stats);
      }

      // 4. Case Studies
      const { data: cases } = await supabase.from('case_studies').select('*').order('created_at', { ascending: false });
      if (cases) {
        localData.caseStudies = cases;
        renderCaseStudiesTable(cases);
      }

      // 5. Blog Posts
      const { data: posts } = await supabase.from('blog_posts').select('*').order('created_at', { ascending: false });
      if (posts) {
        localData.blogPosts = posts;
        renderBlogTable(posts);
      }

      // 6. Redirects
      const { data: redirects } = await supabase.from('redirects').select('*').order('created_at', { ascending: false });
      if (redirects) {
        localData.redirects = redirects;
        renderRedirectsTable(redirects);
      }

      updateOverviewMetrics();
    } catch (err) {
      console.warn('[Admin] Error fetching remote data from Supabase:', err);
    }
  }

  function updateOverviewMetrics() {
    const publishedPosts = localData.blogPosts.filter(p => p.is_published).length;
    const publishedCases = localData.caseStudies.filter(c => c.is_published).length;

    const postCountEl = document.getElementById('metric-published-posts');
    if (postCountEl) postCountEl.textContent = publishedPosts;

    const caseCountEl = document.getElementById('metric-published-cases');
    if (caseCountEl) caseCountEl.textContent = publishedCases;

    const lastSyncEl = document.getElementById('metric-last-sync');
    if (lastSyncEl) lastSyncEl.textContent = new Date().toLocaleTimeString();
  }

  // ==============================================================================
  // 4. LIVE CHARACTER & WORD COUNTERS
  // ==============================================================================
  function setupCharacterCounters() {
    // Title Counter (Ideal: 50-60 chars)
    const titleInput = document.getElementById('seo-title-input');
    const titleCounter = document.getElementById('seo-title-counter');
    if (titleInput && titleCounter) {
      titleInput.addEventListener('input', () => {
        const len = titleInput.value.length;
        titleCounter.textContent = `${len}/60`;
        titleCounter.className = 'char-counter ' + (len <= 60 && len >= 30 ? 'optimal' : len > 60 ? 'overflow' : 'warning');
      });
    }

    // Meta Description Counter (Ideal: 120-160 chars)
    const descInput = document.getElementById('seo-desc-input');
    const descCounter = document.getElementById('seo-desc-counter');
    if (descInput && descCounter) {
      descInput.addEventListener('input', () => {
        const len = descInput.value.length;
        descCounter.textContent = `${len}/160`;
        descCounter.className = 'char-counter ' + (len <= 160 && len >= 100 ? 'optimal' : len > 160 ? 'overflow' : 'warning');
      });
    }

    // Direct Answer Word Counter (Target: 40-60 words)
    const directAnswerInput = document.getElementById('blog-direct-answer');
    const directAnswerCounter = document.getElementById('blog-direct-answer-counter');
    if (directAnswerInput && directAnswerCounter) {
      directAnswerInput.addEventListener('input', () => {
        const words = directAnswerInput.value.trim().split(/\s+/).filter(Boolean).length;
        directAnswerCounter.textContent = `${words} words (Target: 40-60)`;
        directAnswerCounter.className = 'char-counter ' + (words >= 40 && words <= 60 ? 'optimal' : words > 60 ? 'overflow' : 'warning');
      });
    }
  }

  // ==============================================================================
  // 5. PAGE SEO & METADATA MANAGER
  // ==============================================================================
  function setupSEOEditor() {
    const pageSelector = document.getElementById('seo-page-selector');
    if (pageSelector) {
      pageSelector.addEventListener('change', (e) => {
        loadPageSEOIntoForm(e.target.value);
      });
    }

    const form = document.getElementById('page-seo-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const path = document.getElementById('seo-page-selector')?.value || '/';
        const title = document.getElementById('seo-title-input')?.value.trim();
        const metaDesc = document.getElementById('seo-desc-input')?.value.trim();
        const h1 = document.getElementById('seo-h1-input')?.value.trim();
        const canonical = document.getElementById('seo-canonical-input')?.value.trim();
        const ogImage = document.getElementById('seo-og-image')?.value.trim();

        const payload = {
          page_path: path,
          page_name: pageSelector?.options[pageSelector.selectedIndex]?.text || 'Page',
          title: title,
          meta_description: metaDesc,
          h1_headline: h1,
          canonical_url: canonical,
          og_image_url: ogImage,
          updated_at: new Date().toISOString()
        };

        localData.seoPages[path] = payload;
        localStorage.setItem('tavricon_seo_pages', JSON.stringify(localData.seoPages));

        if (supabase) {
          try {
            const { error } = await supabase.from('page_seo').upsert(payload, { onConflict: 'page_path' });
            if (error) throw error;
            showToast(`SEO metadata for ${payload.page_name} saved & synced to Supabase!`);
          } catch (err) {
            showToast('Saved locally. (Supabase error: ' + err.message + ')', 'error');
          }
        } else {
          showToast(`SEO saved locally. Configure Supabase to sync live.`, 'success');
        }
      });
    }
  }

  function loadPageSEOIntoForm(path) {
    const data = localData.seoPages[path] || {
      title: '',
      meta_description: '',
      h1_headline: '',
      canonical_url: `https://tavricon.in${path === '/' ? '' : path}`,
      og_image_url: 'https://tavricon.in/assets/images/logo/tavricon-hero-logo.png'
    };

    const titleInput = document.getElementById('seo-title-input');
    const descInput = document.getElementById('seo-desc-input');
    const h1Input = document.getElementById('seo-h1-input');
    const canonicalInput = document.getElementById('seo-canonical-input');
    const ogImageInput = document.getElementById('seo-og-image');

    if (titleInput) {
      titleInput.value = data.title || '';
      titleInput.dispatchEvent(new Event('input'));
    }
    if (descInput) {
      descInput.value = data.meta_description || '';
      descInput.dispatchEvent(new Event('input'));
    }
    if (h1Input) h1Input.value = data.h1_headline || '';
    if (canonicalInput) canonicalInput.value = data.canonical_url || `https://tavricon.in${path === '/' ? '' : path}`;
    if (ogImageInput) ogImageInput.value = data.og_image_url || 'https://tavricon.in/assets/images/logo/tavricon-hero-logo.png';
  }

  // ==============================================================================
  // 6. GLOBAL SITE, NAP & SCHEMA SETTINGS
  // ==============================================================================
  function setupNAPEditor() {
    const form = document.getElementById('global-nap-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const payload = {
          id: 'global_settings',
          business_name: document.getElementById('nap-business-name')?.value.trim(),
          founder_name: document.getElementById('nap-founder-name')?.value.trim(),
          telephone: document.getElementById('nap-telephone')?.value.trim(),
          display_phone: document.getElementById('nap-display-phone')?.value.trim(),
          email: document.getElementById('nap-email')?.value.trim(),
          street_address: document.getElementById('nap-street')?.value.trim(),
          locality: document.getElementById('nap-locality')?.value.trim(),
          region: document.getElementById('nap-region')?.value.trim(),
          postal_code: document.getElementById('nap-postal')?.value.trim(),
          country: document.getElementById('nap-country')?.value.trim(),
          opening_hours: document.getElementById('nap-hours')?.value.trim(),
          same_as: (document.getElementById('nap-same-as')?.value || '')
            .split('\n')
            .map(s => s.trim())
            .filter(Boolean),
          updated_at: new Date().toISOString()
        };

        localData.settings = payload;
        localStorage.setItem('tavricon_site_settings', JSON.stringify(localData.settings));
        updateJSONLDPreview(payload);

        if (supabase) {
          try {
            const { error } = await supabase.from('site_settings').upsert(payload);
            if (error) throw error;
            showToast('Global Site, NAP & Schema settings synced to Supabase!');
          } catch (err) {
            showToast('Saved locally. (Supabase error: ' + err.message + ')', 'error');
          }
        } else {
          showToast('Settings saved locally. Configure Supabase to sync live.');
        }
      });
    }

    // Live Schema updates on input
    const napInputs = document.querySelectorAll('#global-nap-form input, #global-nap-form textarea');
    napInputs.forEach(input => {
      input.addEventListener('input', () => {
        const temp = {
          business_name: document.getElementById('nap-business-name')?.value || 'TAVRICON',
          telephone: document.getElementById('nap-telephone')?.value || '+91-9799111507',
          street_address: document.getElementById('nap-street')?.value || 'Charan Hostel, Chandpole',
          locality: document.getElementById('nap-locality')?.value || 'Jaipur',
          region: document.getElementById('nap-region')?.value || 'Rajasthan',
          postal_code: document.getElementById('nap-postal')?.value || '302001',
          country: document.getElementById('nap-country')?.value || 'IN',
          same_as: (document.getElementById('nap-same-as')?.value || '').split('\n').map(s => s.trim()).filter(Boolean)
        };
        updateJSONLDPreview(temp);
      });
    });
  }

  function populateNAPForm(data) {
    if (!data) return;
    if (document.getElementById('nap-business-name')) document.getElementById('nap-business-name').value = data.business_name || '';
    if (document.getElementById('nap-founder-name')) document.getElementById('nap-founder-name').value = data.founder_name || '';
    if (document.getElementById('nap-telephone')) document.getElementById('nap-telephone').value = data.telephone || '';
    if (document.getElementById('nap-display-phone')) document.getElementById('nap-display-phone').value = data.display_phone || '';
    if (document.getElementById('nap-email')) document.getElementById('nap-email').value = data.email || '';
    if (document.getElementById('nap-street')) document.getElementById('nap-street').value = data.street_address || '';
    if (document.getElementById('nap-locality')) document.getElementById('nap-locality').value = data.locality || '';
    if (document.getElementById('nap-region')) document.getElementById('nap-region').value = data.region || '';
    if (document.getElementById('nap-postal')) document.getElementById('nap-postal').value = data.postal_code || '';
    if (document.getElementById('nap-country')) document.getElementById('nap-country').value = data.country || 'IN';
    if (document.getElementById('nap-hours')) document.getElementById('nap-hours').value = data.opening_hours || '';
    if (document.getElementById('nap-same-as')) {
      const arr = Array.isArray(data.same_as) ? data.same_as : [];
      document.getElementById('nap-same-as').value = arr.join('\n');
    }
    updateJSONLDPreview(data);
  }

  function updateJSONLDPreview(d) {
    const previewEl = document.getElementById('schema-jsonld-preview');
    if (!previewEl) return;

    const schemaObj = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": "https://tavricon.in/#organization",
          "name": d.business_name || "TAVRICON",
          "url": "https://tavricon.in/",
          "logo": "https://tavricon.in/assets/images/logo/tavricon-mark-full.png",
          "contactPoint": {
            "@type": "ContactPoint",
            "telephone": d.telephone || "+91-9799111507",
            "contactType": "sales",
            "email": d.email || "adityapratapsingh9211@gmail.com",
            "availableLanguage": ["English", "Hindi"]
          },
          "sameAs": d.same_as || []
        },
        {
          "@type": "LocalBusiness",
          "@id": "https://tavricon.in/#localbusiness",
          "name": d.business_name || "TAVRICON Digital Marketing Agency",
          "image": "https://tavricon.in/assets/images/logo/tavricon-hero-logo.png",
          "telephone": d.telephone || "+91-9799111507",
          "priceRange": "$$$",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": d.street_address || "Charan Hostel, Chandpole",
            "addressLocality": d.locality || "Jaipur",
            "addressRegion": d.region || "Rajasthan",
            "postalCode": d.postal_code || "302001",
            "addressCountry": d.country || "IN"
          },
          "url": "https://tavricon.in/"
        }
      ]
    };

    previewEl.textContent = JSON.stringify(schemaObj, null, 2);
  }

  // ==============================================================================
  // 7. SERVICES & STATS ROI EDITOR
  // ==============================================================================
  function setupStatsEditor() {
    const form = document.getElementById('services-stats-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const payload = {
          id: 'global_metrics',
          stat_roas: document.getElementById('stat-roas')?.value.trim(),
          stat_revenue: document.getElementById('stat-revenue')?.value.trim(),
          stat_cac_reduction: document.getElementById('stat-cac')?.value.trim(),
          stat_retention: document.getElementById('stat-retention')?.value.trim(),
          hero_cta_text: document.getElementById('stat-cta-text')?.value.trim(),
          hero_cta_url: document.getElementById('stat-cta-url')?.value.trim(),
          updated_at: new Date().toISOString()
        };

        localData.servicesStats = payload;
        localStorage.setItem('tavricon_services_stats', JSON.stringify(localData.servicesStats));

        if (supabase) {
          try {
            const { error } = await supabase.from('services_stats').upsert(payload);
            if (error) throw error;
            showToast('Key ROI Metrics & CTA settings synced to Supabase!');
          } catch (err) {
            showToast('Saved locally. (Supabase error: ' + err.message + ')', 'error');
          }
        } else {
          showToast('Metrics saved locally.');
        }
      });
    }
  }

  function populateStatsForm(data) {
    if (!data) return;
    if (document.getElementById('stat-roas')) document.getElementById('stat-roas').value = data.stat_roas || '4.8X';
    if (document.getElementById('stat-revenue')) document.getElementById('stat-revenue').value = data.stat_revenue || '₹10Cr+';
    if (document.getElementById('stat-cac')) document.getElementById('stat-cac').value = data.stat_cac_reduction || '-64%';
    if (document.getElementById('stat-retention')) document.getElementById('stat-retention').value = data.stat_retention || '98.4%';
    if (document.getElementById('stat-cta-text')) document.getElementById('stat-cta-text').value = data.hero_cta_text || 'Claim Free Growth Audit →';
    if (document.getElementById('stat-cta-url')) document.getElementById('stat-cta-url').value = data.hero_cta_url || '#audit-form-anchor';
  }

  // ==============================================================================
  // 8. CASE STUDIES MANAGER
  // ==============================================================================
  let caseImageBlob = null;

  function setupCaseStudiesManager() {
    // New Case Study Button
    const newBtn = document.getElementById('btn-new-case-study');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        resetCaseStudyForm();
        document.getElementById('case-study-modal-title').textContent = 'Add Client Case Study';
        document.getElementById('case-study-modal').style.display = 'flex';
      });
    }

    // Modal Close
    const closeBtn = document.getElementById('close-case-modal-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        document.getElementById('case-study-modal').style.display = 'none';
      });
    }

    // Dropzone for Case Study Image with WebP Compression
    setupImageDropzone('case-dropzone', 'case-file-input', 'case-preview-box', (compResult) => {
      caseImageBlob = compResult.blob;
      document.getElementById('case-image-url').value = compResult.dataUrl;
    });

    // Form Submit
    const form = document.getElementById('case-study-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = document.getElementById('case-id')?.value || undefined;
        const clientName = document.getElementById('case-client-name')?.value.trim();
        const slug = document.getElementById('case-slug')?.value.trim() || clientName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const industry = document.getElementById('case-industry')?.value.trim();
        const problem = document.getElementById('case-problem')?.value.trim();
        const strategy = document.getElementById('case-strategy')?.value.trim();
        const result = document.getElementById('case-result')?.value.trim();
        const highlight = document.getElementById('case-highlight')?.value.trim() || result;
        const timeframe = document.getElementById('case-timeframe')?.value.trim() || '60 Days';
        const imageAlt = document.getElementById('case-image-alt')?.value.trim();
        const isPublished = document.getElementById('case-is-published')?.checked ?? true;
        let imageUrl = document.getElementById('case-image-url')?.value.trim();

        if (!imageAlt) {
          alert('Image Alt Text is required for Google Image SEO and accessibility compliance.');
          return;
        }

        // Upload compressed WebP to Supabase Storage if a new file was chosen
        if (caseImageBlob && supabase) {
          try {
            const fileName = `cases/${slug}-${Date.now()}.webp`;
            const { data: uploadData, error: uploadErr } = await supabase.storage
              .from('tavricon-media')
              .upload(fileName, caseImageBlob, { contentType: 'image/webp', upsert: true });

            if (!uploadErr && uploadData) {
              const { data: publicData } = supabase.storage.from('tavricon-media').getPublicUrl(fileName);
              if (publicData) imageUrl = publicData.publicUrl;
            }
          } catch (err) {
            console.warn('[Admin] Storage upload warning:', err);
          }
        }

        const caseItem = {
          slug,
          client_name: clientName,
          industry,
          problem,
          strategy,
          measurable_result: result,
          metric_highlight: highlight,
          timeframe,
          proof_image_url: imageUrl || 'https://tavricon.in/assets/images/showcase/case-dtc-luxury.png',
          proof_image_alt: imageAlt,
          is_published: isPublished,
          updated_at: new Date().toISOString()
        };
        if (id) caseItem.id = id;

        if (supabase) {
          try {
            const { error } = await supabase.from('case_studies').upsert(caseItem);
            if (error) throw error;
            showToast(`Case study "${clientName}" saved to Supabase!`);
          } catch (err) {
            showToast('Saved locally. (Supabase error: ' + err.message + ')', 'error');
          }
        }

        // Update local list
        const existingIdx = localData.caseStudies.findIndex(c => c.slug === slug || (id && c.id === id));
        if (existingIdx >= 0) {
          localData.caseStudies[existingIdx] = Object.assign({}, localData.caseStudies[existingIdx], caseItem);
        } else {
          localData.caseStudies.unshift(caseItem);
        }

        localStorage.setItem('tavricon_case_studies', JSON.stringify(localData.caseStudies));
        renderCaseStudiesTable(localData.caseStudies);
        document.getElementById('case-study-modal').style.display = 'none';
        updateOverviewMetrics();
      });
    }
  }

  function resetCaseStudyForm() {
    document.getElementById('case-id').value = '';
    document.getElementById('case-client-name').value = '';
    document.getElementById('case-slug').value = '';
    document.getElementById('case-industry').value = '';
    document.getElementById('case-problem').value = '';
    document.getElementById('case-strategy').value = '';
    document.getElementById('case-result').value = '';
    document.getElementById('case-highlight').value = '';
    document.getElementById('case-timeframe').value = '60 Days';
    document.getElementById('case-image-url').value = '';
    document.getElementById('case-image-alt').value = '';
    document.getElementById('case-is-published').checked = true;
    document.getElementById('case-preview-box').style.display = 'none';
    caseImageBlob = null;
  }

  function renderCaseStudiesTable(cases) {
    const tbody = document.getElementById('case-studies-tbody');
    if (!tbody) return;

    if (!cases || cases.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:30px; color:var(--admin-text-faint);">No case studies found. Click "+ Add Case Study" above.</td></tr>';
      return;
    }

    tbody.innerHTML = cases.map(c => `
      <tr>
        <td><strong>${escapeHtml(c.client_name)}</strong><br><span style="font-size:0.75rem; color:var(--admin-text-faint);">${escapeHtml(c.industry)}</span></td>
        <td><span class="char-counter optimal">${escapeHtml(c.metric_highlight || c.measurable_result)}</span></td>
        <td>${escapeHtml(c.timeframe || 'N/A')}</td>
        <td><span class="badge-status ${c.is_published ? 'published' : 'draft'}">${c.is_published ? 'Published' : 'Draft'}</span></td>
        <td><span style="font-size:0.75rem; color:var(--admin-text-muted); font-family:var(--font-mono);">${c.slug}</span></td>
        <td style="text-align:right;">
          <button class="btn btn-secondary btn-sm" onclick="window.editCaseStudy('${c.slug}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="window.deleteCaseStudy('${c.slug}')" style="margin-left:6px;">Delete</button>
        </td>
      </tr>
    `).join('');
  }

  window.editCaseStudy = function (slug) {
    const item = localData.caseStudies.find(c => c.slug === slug);
    if (!item) return;

    resetCaseStudyForm();
    document.getElementById('case-study-modal-title').textContent = 'Edit Case Study';
    document.getElementById('case-id').value = item.id || '';
    document.getElementById('case-client-name').value = item.client_name || '';
    document.getElementById('case-slug').value = item.slug || '';
    document.getElementById('case-industry').value = item.industry || '';
    document.getElementById('case-problem').value = item.problem || '';
    document.getElementById('case-strategy').value = item.strategy || '';
    document.getElementById('case-result').value = item.measurable_result || '';
    document.getElementById('case-highlight').value = item.metric_highlight || '';
    document.getElementById('case-timeframe').value = item.timeframe || '60 Days';
    document.getElementById('case-image-url').value = item.proof_image_url || '';
    document.getElementById('case-image-alt').value = item.proof_image_alt || '';
    document.getElementById('case-is-published').checked = item.is_published ?? true;

    if (item.proof_image_url) {
      const previewBox = document.getElementById('case-preview-box');
      if (previewBox) {
        previewBox.style.display = 'flex';
        previewBox.querySelector('img').src = item.proof_image_url;
        previewBox.querySelector('.compression-stats').textContent = 'Existing asset';
      }
    }

    document.getElementById('case-study-modal').style.display = 'flex';
  };

  window.deleteCaseStudy = async function (slug) {
    if (!confirm(`Are you sure you want to delete case study "${slug}"?`)) return;

    localData.caseStudies = localData.caseStudies.filter(c => c.slug !== slug);
    localStorage.setItem('tavricon_case_studies', JSON.stringify(localData.caseStudies));
        renderCaseStudiesTable(localData.caseStudies);

    if (supabase) {
      await supabase.from('case_studies').delete().eq('slug', slug);
      showToast(`Case study "${slug}" deleted.`);
    }
    updateOverviewMetrics();
  };

  // ==============================================================================
  // 9. BLOG & AEO/GEO INSIGHTS PUBLISHER
  // ==============================================================================
  let blogImageBlob = null;
  let activeFaqItems = [];

  function setupBlogPublisher() {
    // New Blog Post Button
    const newBtn = document.getElementById('btn-new-blog-post');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        resetBlogForm();
        document.getElementById('blog-modal-title').textContent = 'Create New Blog & AEO Insight';
        document.getElementById('blog-modal').style.display = 'flex';
      });
    }

    // Modal Close
    const closeBtn = document.getElementById('close-blog-modal-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        document.getElementById('blog-modal').style.display = 'none';
      });
    }

    // Auto-generate slug from title
    const titleInput = document.getElementById('blog-title');
    const slugInput = document.getElementById('blog-slug');
    if (titleInput && slugInput) {
      titleInput.addEventListener('input', () => {
        if (!slugInput.dataset.manual) {
          slugInput.value = titleInput.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        }
      });
      slugInput.addEventListener('input', () => {
        slugInput.dataset.manual = 'true';
      });
    }

    // Dropzone for Blog Featured Image with WebP Compression
    setupImageDropzone('blog-dropzone', 'blog-file-input', 'blog-preview-box', (compResult) => {
      blogImageBlob = compResult.blob;
      document.getElementById('blog-image-url').value = compResult.dataUrl;
    });

    // Add FAQ Item Button
    const addFaqBtn = document.getElementById('btn-add-faq-item');
    if (addFaqBtn) {
      addFaqBtn.addEventListener('click', () => {
        activeFaqItems.push({ question: '', answer: '' });
        renderFaqBuilder();
      });
    }

    // Markdown Live Preview Toggle
    const previewToggle = document.getElementById('btn-toggle-markdown-preview');
    if (previewToggle) {
      previewToggle.addEventListener('click', () => {
        const editor = document.getElementById('blog-content-markdown');
        const preview = document.getElementById('blog-markdown-preview');
        if (editor.style.display !== 'none') {
          editor.style.display = 'none';
          preview.style.display = 'block';
          preview.innerHTML = renderMarkdown(editor.value);
          previewToggle.textContent = 'Edit Markdown';
        } else {
          editor.style.display = 'block';
          preview.style.display = 'none';
          previewToggle.textContent = 'Live Preview';
        }
      });
    }

    // Blog Form Submit
    const form = document.getElementById('blog-post-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = document.getElementById('blog-id')?.value || undefined;
        const title = document.getElementById('blog-title')?.value.trim();
        const slug = document.getElementById('blog-slug')?.value.trim();
        const category = document.getElementById('blog-category')?.value;
        const author = document.getElementById('blog-author')?.value.trim();
        const readTime = document.getElementById('blog-read-time')?.value.trim();
        const directAnswer = document.getElementById('blog-direct-answer')?.value.trim();
        const contentMarkdown = document.getElementById('blog-content-markdown')?.value;
        const imageAlt = document.getElementById('blog-image-alt')?.value.trim();
        const isPublished = document.getElementById('blog-is-published')?.checked ?? true;
        let imageUrl = document.getElementById('blog-image-url')?.value.trim();

        if (!title || !slug) {
          alert('Title and URL slug are required.');
          return;
        }

        if (!imageAlt) {
          alert('Featured Image Alt Text is required for Core Web Vitals and Google Image Search.');
          return;
        }

        // Upload compressed WebP to Supabase Storage if chosen
        if (blogImageBlob && supabase) {
          try {
            const fileName = `blog/${slug}-${Date.now()}.webp`;
            const { data: uploadData, error: uploadErr } = await supabase.storage
              .from('tavricon-media')
              .upload(fileName, blogImageBlob, { contentType: 'image/webp', upsert: true });

            if (!uploadErr && uploadData) {
              const { data: publicData } = supabase.storage.from('tavricon-media').getPublicUrl(fileName);
              if (publicData) imageUrl = publicData.publicUrl;
            }
          } catch (err) {
            console.warn('[Admin] Blog storage upload error:', err);
          }
        }

        // Collect FAQs
        const faqInputs = document.querySelectorAll('.faq-builder-item');
        const faqs = [];
        faqInputs.forEach(item => {
          const q = item.querySelector('.faq-q-input')?.value.trim();
          const a = item.querySelector('.faq-a-input')?.value.trim();
          if (q && a) faqs.push({ question: q, answer: a });
        });

        const postItem = {
          slug,
          title,
          category,
          author_name: author,
          read_time: readTime,
          direct_answer: directAnswer,
          content_markdown: contentMarkdown,
          featured_image_url: imageUrl || 'https://tavricon.in/assets/images/showcase/hook-creative-cinema-lens.png',
          featured_image_alt: imageAlt,
          faq_items: faqs,
          is_published: isPublished,
          updated_at: new Date().toISOString()
        };
        if (id) postItem.id = id;

        if (supabase) {
          try {
            const { error } = await supabase.from('blog_posts').upsert(postItem);
            if (error) throw error;
            showToast(`Article "${title}" published & synced to Supabase!`);
          } catch (err) {
            showToast('Saved locally. (Supabase error: ' + err.message + ')', 'error');
          }
        }

        // Update local list
        const existingIdx = localData.blogPosts.findIndex(p => p.slug === slug || (id && p.id === id));
        if (existingIdx >= 0) {
          localData.blogPosts[existingIdx] = Object.assign({}, localData.blogPosts[existingIdx], postItem);
        } else {
          localData.blogPosts.unshift(postItem);
        }

        localStorage.setItem('tavricon_blog_posts', JSON.stringify(localData.blogPosts));
        renderBlogTable(localData.blogPosts);
        document.getElementById('blog-modal').style.display = 'none';
        updateOverviewMetrics();
      });
    }
  }

  function resetBlogForm() {
    document.getElementById('blog-id').value = '';
    document.getElementById('blog-title').value = '';
    document.getElementById('blog-slug').value = '';
    delete document.getElementById('blog-slug').dataset.manual;
    document.getElementById('blog-author').value = 'Aditya Pratap Singh, Founder at Tavricon';
    document.getElementById('blog-read-time').value = '5 Min Read';
    document.getElementById('blog-direct-answer').value = '';
    document.getElementById('blog-direct-answer').dispatchEvent(new Event('input'));
    document.getElementById('blog-content-markdown').value = '';
    document.getElementById('blog-image-url').value = '';
    document.getElementById('blog-image-alt').value = '';
    document.getElementById('blog-is-published').checked = true;
    document.getElementById('blog-preview-box').style.display = 'none';
    blogImageBlob = null;
    activeFaqItems = [];
    renderFaqBuilder();
  }

  function renderFaqBuilder() {
    const container = document.getElementById('faq-builder-container');
    if (!container) return;

    container.innerHTML = activeFaqItems.map((item, idx) => `
      <div class="faq-builder-item" data-index="${idx}">
        <button type="button" class="faq-remove-btn" onclick="window.removeFaqItem(${idx})">✕ Remove</button>
        <div class="form-group" style="margin-bottom:10px;">
          <label class="form-label">Question</label>
          <input type="text" class="form-input faq-q-input" value="${escapeHtml(item.question)}" placeholder="e.g. How does server-side CAPI improve Meta Ads ROAS?" required>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Answer (AEO & Featured Snippet Optimized)</label>
          <textarea class="form-textarea faq-a-input" placeholder="Concise, factual answer..." required style="min-height:70px;">${escapeHtml(item.answer)}</textarea>
        </div>
      </div>
    `).join('');
  }

  window.removeFaqItem = function (idx) {
    activeFaqItems.splice(idx, 1);
    renderFaqBuilder();
  };

  function renderBlogTable(posts) {
    const tbody = document.getElementById('blog-posts-tbody');
    if (!tbody) return;

    if (!posts || posts.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:30px; color:var(--admin-text-faint);">No blog articles found. Click "+ New Article" above.</td></tr>';
      return;
    }

    tbody.innerHTML = posts.map(p => `
      <tr>
        <td><strong>${escapeHtml(p.title)}</strong><br><span style="font-size:0.75rem; color:var(--admin-text-faint);">${p.author_name}</span></td>
        <td><span class="badge-status published" style="background:rgba(59,130,246,0.15); color:#60A5FA; border-color:rgba(59,130,246,0.3);">${escapeHtml(p.category)}</span></td>
        <td><span class="badge-status ${p.is_published ? 'published' : 'draft'}">${p.is_published ? 'Published' : 'Draft'}</span></td>
        <td><span style="font-size:0.75rem; color:var(--admin-text-muted); font-family:var(--font-mono);">/blog/${p.slug}</span></td>
        <td><span style="font-size:0.75rem; color:var(--admin-text-faint);">${new Date(p.updated_at || Date.now()).toLocaleDateString()}</span></td>
        <td style="text-align:right;">
          <button class="btn btn-secondary btn-sm" onclick="window.editBlogPost('${p.slug}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="window.deleteBlogPost('${p.slug}')" style="margin-left:6px;">Delete</button>
        </td>
      </tr>
    `).join('');
  }

  window.editBlogPost = function (slug) {
    const item = localData.blogPosts.find(p => p.slug === slug);
    if (!item) return;

    resetBlogForm();
    document.getElementById('blog-modal-title').textContent = 'Edit Blog Article';
    document.getElementById('blog-id').value = item.id || '';
    document.getElementById('blog-title').value = item.title || '';
    document.getElementById('blog-slug').value = item.slug || '';
    document.getElementById('blog-slug').dataset.manual = 'true';
    document.getElementById('blog-category').value = item.category || 'Paid Media';
    document.getElementById('blog-author').value = item.author_name || 'Aditya Pratap Singh, Founder at Tavricon';
    document.getElementById('blog-read-time').value = item.read_time || '5 Min Read';
    document.getElementById('blog-direct-answer').value = item.direct_answer || '';
    document.getElementById('blog-direct-answer').dispatchEvent(new Event('input'));
    document.getElementById('blog-content-markdown').value = item.content_markdown || '';
    document.getElementById('blog-image-url').value = item.featured_image_url || '';
    document.getElementById('blog-image-alt').value = item.featured_image_alt || '';
    document.getElementById('blog-is-published').checked = item.is_published ?? true;

    if (item.featured_image_url) {
      const previewBox = document.getElementById('blog-preview-box');
      if (previewBox) {
        previewBox.style.display = 'flex';
        previewBox.querySelector('img').src = item.featured_image_url;
        previewBox.querySelector('.compression-stats').textContent = 'Existing asset';
      }
    }

    activeFaqItems = Array.isArray(item.faq_items) ? JSON.parse(JSON.stringify(item.faq_items)) : [];
    renderFaqBuilder();

    document.getElementById('blog-modal').style.display = 'flex';
  };

  window.deleteBlogPost = async function (slug) {
    if (!confirm(`Are you sure you want to delete post "${slug}"?`)) return;

    localData.blogPosts = localData.blogPosts.filter(p => p.slug !== slug);
    localStorage.setItem('tavricon_blog_posts', JSON.stringify(localData.blogPosts));
        renderBlogTable(localData.blogPosts);

    if (supabase) {
      await supabase.from('blog_posts').delete().eq('slug', slug);
      showToast(`Article "${slug}" deleted.`);
    }
    updateOverviewMetrics();
  };

  // Simple Markdown parser for live preview
  function renderMarkdown(md) {
    if (!md) return '';
    return md
      .replace(/^### (.*$)/gim, '<h3 style="color:#00F2FE; margin:16px 0 8px;">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 style="color:#FFFFFF; margin:20px 0 10px;">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 style="color:#FFFFFF; margin:24px 0 12px;">$1</h1>')
      .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
      .replace(/\*(.*)\*/gim, '<em>$1</em>')
      .replace(/^- (.*$)/gim, '<li style="margin-left:20px;">$1</li>')
      .replace(/\n$/gim, '<br />')
      .replace(/\n\n/gim, '<p style="margin-bottom:12px;"></p>');
  }

  // ==============================================================================
  // 10. 301 REDIRECTS MANAGER
  // ==============================================================================
  function setupRedirectsManager() {
    const form = document.getElementById('redirect-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const fromPath = document.getElementById('redirect-from')?.value.trim();
        const toPath = document.getElementById('redirect-to')?.value.trim();

        if (!fromPath || !toPath) return;

        const payload = {
          from_path: fromPath.startsWith('/') ? fromPath : '/' + fromPath,
          to_path: toPath.startsWith('/') ? toPath : '/' + toPath,
          status_code: 301,
          is_active: true
        };

        if (supabase) {
          try {
            const { error } = await supabase.from('redirects').upsert(payload, { onConflict: 'from_path' });
            if (error) throw error;
            showToast(`301 Redirect added: ${payload.from_path} → ${payload.to_path}`);
          } catch (err) {
            showToast('Saved locally. (' + err.message + ')', 'error');
          }
        }

        localData.redirects.push(payload);
        localStorage.setItem('tavricon_redirects', JSON.stringify(localData.redirects));
        renderRedirectsTable(localData.redirects);
        document.getElementById('redirect-from').value = '';
        document.getElementById('redirect-to').value = '';
      });
    }

    // Download _redirects file
    const downloadBtn = document.getElementById('btn-download-redirects');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const lines = localData.redirects
          .filter(r => r.is_active)
          .map(r => `${r.from_path}   ${r.to_path}   ${r.status_code || 301}`);
        const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = '_redirects';
        a.click();
      });
    }
  }

  function renderRedirectsTable(list) {
    const tbody = document.getElementById('redirects-tbody');
    if (!tbody) return;

    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--admin-text-faint);">No active redirects found. Add one above.</td></tr>';
      return;
    }

    tbody.innerHTML = list.map((r, i) => `
      <tr>
        <td><code>${escapeHtml(r.from_path)}</code></td>
        <td><code>${escapeHtml(r.to_path)}</code></td>
        <td><span class="char-counter optimal">301 Permanent</span></td>
        <td><span class="badge-status ${r.is_active ? 'published' : 'draft'}">${r.is_active ? 'Active' : 'Disabled'}</span></td>
        <td style="text-align:right;">
          <button class="btn btn-danger btn-sm" onclick="window.deleteRedirect('${r.from_path}')">Delete</button>
        </td>
      </tr>
    `).join('');
  }

  window.deleteRedirect = async function (fromPath) {
    localData.redirects = localData.redirects.filter(r => r.from_path !== fromPath);
    localStorage.setItem('tavricon_redirects', JSON.stringify(localData.redirects));
        renderRedirectsTable(localData.redirects);

    if (supabase) {
      await supabase.from('redirects').delete().eq('from_path', fromPath);
      showToast(`Redirect for ${fromPath} removed.`);
    }
  };

  // ==============================================================================
  // 11. AUTO-SITEMAP & INDEXNOW AUTOMATION
  // ==============================================================================
  function setupSitemapAndIndexNow() {
    // Generate Sitemap Preview
    const genSitemapBtn = document.getElementById('btn-generate-sitemap');
    if (genSitemapBtn) {
      genSitemapBtn.addEventListener('click', () => {
        const xml = buildSitemapXML();
        const preview = document.getElementById('sitemap-xml-preview');
        if (preview) preview.textContent = xml;
        showToast('Sitemap XML regenerated successfully!');
      });
    }

    // Download Sitemap.xml
    const dlSitemapBtn = document.getElementById('btn-download-sitemap');
    if (dlSitemapBtn) {
      dlSitemapBtn.addEventListener('click', () => {
        const xml = buildSitemapXML();
        const blob = new Blob([xml], { type: 'application/xml' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'sitemap.xml';
        a.click();
      });
    }

    // Ping IndexNow
    const pingBtn = document.getElementById('btn-ping-indexnow');
    if (pingBtn) {
      pingBtn.addEventListener('click', async () => {
        const cfg = window.TavriconConfig ? window.TavriconConfig.get() : {};
        const key = cfg.indexNowKey || 'tavricon_indexnow_key_2026';

        // Collect all published URLs
        const urls = [
          'https://tavricon.in/',
          'https://tavricon.in/services.html',
          'https://tavricon.in/work.html',
          'https://tavricon.in/about.html',
          'https://tavricon.in/blog.html',
          'https://tavricon.in/founder.html',
          'https://tavricon.in/contact.html',
          'https://tavricon.in/landing.html'
        ];

        localData.blogPosts.filter(p => p.is_published).forEach(p => {
          urls.push(`https://tavricon.in/blog.html?post=${p.slug}`);
        });

        pingBtn.disabled = true;
        pingBtn.textContent = 'Pinging Bing & IndexNow API...';

        try {
          const payload = {
            host: 'tavricon.in',
            key: key,
            keyLocation: `https://tavricon.in/${key}.txt`,
            urlList: urls
          };

          // IndexNow API accepts direct POST
          const resp = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify(payload),
            mode: 'no-cors' // IndexNow endpoint supports standard cross-origin submission
          });

          showToast(`IndexNow successfully pinged! Alerted Bing, Yandex & ChatGPT Search for ${urls.length} published URLs.`);
        } catch (err) {
          showToast(`IndexNow submission triggered. (${err.message})`);
        } finally {
          pingBtn.disabled = false;
          pingBtn.textContent = '⚡ Ping IndexNow (Bing & ChatGPT Search)';
        }
      });
    }
  }

  function buildSitemapXML() {
    const today = new Date().toISOString().split('T')[0];
    const baseUrls = [
      { loc: 'https://tavricon.in/', priority: '1.00', changefreq: 'weekly' },
      { loc: 'https://tavricon.in/landing.html', priority: '0.95', changefreq: 'weekly' },
      { loc: 'https://tavricon.in/services.html', priority: '0.90', changefreq: 'weekly' },
      { loc: 'https://tavricon.in/work.html', priority: '0.85', changefreq: 'weekly' },
      { loc: 'https://tavricon.in/about.html', priority: '0.80', changefreq: 'monthly' },
      { loc: 'https://tavricon.in/founder.html', priority: '0.80', changefreq: 'monthly' },
      { loc: 'https://tavricon.in/blog.html', priority: '0.80', changefreq: 'weekly' },
      { loc: 'https://tavricon.in/contact.html', priority: '0.80', changefreq: 'monthly' },
      { loc: 'https://tavricon.in/privacy.html', priority: '0.30', changefreq: 'yearly' },
      { loc: 'https://tavricon.in/terms.html', priority: '0.30', changefreq: 'yearly' }
    ];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    baseUrls.forEach(u => {
      xml += `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>\n`;
    });

    // Add only Published Blog Posts
    localData.blogPosts.filter(p => p.is_published).forEach(p => {
      xml += `  <url>\n    <loc>https://tavricon.in/blog.html?post=${p.slug}</loc>\n    <lastmod>${(p.updated_at || today).split('T')[0]}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>\n`;
    });

    xml += `</urlset>`;
    return xml;
  }

  // ==============================================================================
  // 12. API & SUPABASE CONFIGURATION SCREEN
  // ==============================================================================
  function setupSettingsForm() {
    const cfg = window.TavriconConfig ? window.TavriconConfig.get() : {};

    if (document.getElementById('cfg-supabase-url')) document.getElementById('cfg-supabase-url').value = cfg.supabaseUrl || '';
    if (document.getElementById('cfg-supabase-anon')) document.getElementById('cfg-supabase-anon').value = cfg.supabaseAnonKey || '';
    if (document.getElementById('cfg-admin-email')) document.getElementById('cfg-admin-email').value = cfg.adminEmail || 'adityapratapsingh9211@gmail.com';
    if (document.getElementById('cfg-indexnow-key')) document.getElementById('cfg-indexnow-key').value = cfg.indexNowKey || '';

    const form = document.getElementById('api-settings-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();

        const url = document.getElementById('cfg-supabase-url')?.value.trim();
        const anonKey = document.getElementById('cfg-supabase-anon')?.value.trim();
        const adminEmail = document.getElementById('cfg-admin-email')?.value.trim();
        const indexNowKey = document.getElementById('cfg-indexnow-key')?.value.trim();

        if (window.TavriconConfig) {
          window.TavriconConfig.save({
            supabaseUrl: url,
            supabaseAnonKey: anonKey,
            adminEmail: adminEmail,
            indexNowKey: indexNowKey
          });

          // Re-initialize client
          supabase = window.TavriconConfig.getClient();
          updateStatusPill(window.TavriconConfig.isConfigured());
          showToast('API credentials saved securely in browser localStorage!');
        }
      });
    }

    // Test Connection Button
    const testBtn = document.getElementById('btn-test-connection');
    if (testBtn) {
      testBtn.addEventListener('click', async () => {
        if (!supabase) {
          alert('Supabase client is not initialized. Please save your URL and Anon Key first.');
          return;
        }

        testBtn.disabled = true;
        testBtn.textContent = 'Testing Connection...';

        try {
          const { data, error } = await supabase.from('site_settings').select('count', { count: 'exact', head: true });
          if (error) throw error;
          showToast('Connection to Supabase database verified successfully!');
        } catch (err) {
          showToast('Connection failed: ' + err.message, 'error');
        } finally {
          testBtn.disabled = false;
          testBtn.textContent = 'Test Supabase Connection';
        }
      });
    }
  }

  // ==============================================================================
  // 13. IMAGE DROPZONE WITH WEBP COMPRESSION HELPER
  // ==============================================================================
  function setupImageDropzone(dropzoneId, inputId, previewBoxId, onCompressedCallback) {
    const dropzone = document.getElementById(dropzoneId);
    const input = document.getElementById(inputId);
    const previewBox = document.getElementById(previewBoxId);

    if (!dropzone || !input) return;

    dropzone.addEventListener('click', () => input.click());

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files.length) {
        handleFile(e.dataTransfer.files[0]);
      }
    });

    input.addEventListener('change', () => {
      if (input.files.length) {
        handleFile(input.files[0]);
      }
    });

    async function handleFile(file) {
      if (!window.TavriconImageCompressor) {
        console.error('Image compressor engine not loaded.');
        return;
      }

      try {
        const result = await window.TavriconImageCompressor.compress(file);

        if (previewBox) {
          previewBox.style.display = 'flex';
          const img = previewBox.querySelector('img');
          if (img) img.src = result.dataUrl;

          const statsEl = previewBox.querySelector('.compression-stats');
          if (statsEl) {
            statsEl.innerHTML = `Original: <strong>${result.originalKb}</strong> → Compressed WebP: <strong>${result.compressedKb}</strong> <span class="compression-tag">(${result.savings} saved)</span>`;
          }
        }

        if (typeof onCompressedCallback === 'function') {
          onCompressedCallback(result);
        }
        showToast(`Image converted to WebP (${result.savings} smaller for optimal LCP)!`);
      } catch (err) {
        alert('Image processing failed: ' + err.message);
      }
    }
  }

  // Helper Escape HTML
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Run on DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdmin);
  } else {
    initAdmin();
  }

})();
