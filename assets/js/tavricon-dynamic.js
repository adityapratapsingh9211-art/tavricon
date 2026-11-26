/**
 * TAVRICON Dynamic SEO & Content Hydration Engine (tavricon-dynamic.js)
 * Seamlessly hydrates SEO meta tags (<title>, description, H1, canonical),
 * LocalBusiness schema, and dynamic content while preserving zero-CLS static fallbacks.
 */

(function () {
  'use strict';

  function applyDynamicSEO() {
    try {
      // 1. Check for 301 Client-Side Redirects
      const rawRedirects = localStorage.getItem('tavricon_redirects');
      if (rawRedirects) {
        const redirects = JSON.parse(rawRedirects);
        const currentPath = window.location.pathname.toLowerCase().replace(/\/index\.html$/, '/') || '/';
        const match = redirects.find(r => r.from_path.toLowerCase() === currentPath || r.from_path.toLowerCase() === window.location.pathname.toLowerCase());
        if (match && match.to_path && match.to_path !== currentPath) {
          window.location.replace(match.to_path);
          return;
        }
      }

      // 2. Normalize Current Path
      let path = window.location.pathname;
      if (path === '' || path === '/index.html') {
        path = '/';
      }

      // 3. Check for Cached Page SEO Metadata
      const rawSEO = localStorage.getItem('tavricon_seo_pages');
      if (rawSEO) {
        const seoMap = JSON.parse(rawSEO);
        const pageData = seoMap[path] || seoMap[path.replace(/^\//, '')] || (path === '/' ? seoMap['/'] : null);

        if (pageData) {
          // Dynamic Title
          if (pageData.title && pageData.title.trim()) {
            document.title = pageData.title.trim();
          }

          // Dynamic Meta Description
          if (pageData.meta_description && pageData.meta_description.trim()) {
            let metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc) {
              metaDesc.setAttribute('content', pageData.meta_description.trim());
            } else {
              metaDesc = document.createElement('meta');
              metaDesc.name = 'description';
              metaDesc.content = pageData.meta_description.trim();
              document.head.appendChild(metaDesc);
            }

            // Open Graph & Twitter Descriptions
            const ogDesc = document.querySelector('meta[property="og:description"]');
            if (ogDesc) ogDesc.setAttribute('content', pageData.meta_description.trim());
            const twDesc = document.querySelector('meta[name="twitter:description"]');
            if (twDesc) twDesc.setAttribute('content', pageData.meta_description.trim());
          }

          // Dynamic Open Graph & Twitter Titles
          if (pageData.title && pageData.title.trim()) {
            const ogTitle = document.querySelector('meta[property="og:title"]');
            if (ogTitle) ogTitle.setAttribute('content', pageData.title.trim());
            const twTitle = document.querySelector('meta[name="twitter:title"]');
            if (twTitle) twTitle.setAttribute('content', pageData.title.trim());
          }

          // Dynamic Canonical
          if (pageData.canonical_url && pageData.canonical_url.trim()) {
            let canonical = document.querySelector('link[rel="canonical"]');
            if (canonical) {
              canonical.setAttribute('href', pageData.canonical_url.trim());
            }
          }

          // Dynamic H1 Headline
          if (pageData.h1_headline && pageData.h1_headline.trim()) {
            const h1 = document.querySelector('h1');
            if (h1) {
              h1.textContent = pageData.h1_headline.trim();
            }
          }
        }
      }

      // 4. Dynamic LocalBusiness Schema Injection (Homepage only)
      if (path === '/') {
        const rawSettings = localStorage.getItem('tavricon_site_settings');
        if (rawSettings) {
          const settings = JSON.parse(rawSettings);
          let schemaScript = document.getElementById('dynamic-localbusiness-schema');
          if (!schemaScript) {
            schemaScript = document.createElement('script');
            schemaScript.id = 'dynamic-localbusiness-schema';
            schemaScript.type = 'application/ld+json';
            document.head.appendChild(schemaScript);
          }

          const schema = {
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            "name": settings.business_name || "TAVRICON Digital Marketing Agency",
            "url": "https://tavricon.in/",
            "telephone": settings.telephone || "+91-9799111507",
            "email": settings.email || "adityapratapsingh9211@gmail.com",
            "founder": {
              "@type": "Person",
              "name": settings.founder_name || "Aditya Singh"
            },
            "address": {
              "@type": "PostalAddress",
              "streetAddress": settings.street_address || "Charan Hostel, Chandpole",
              "addressLocality": settings.locality || "Jaipur",
              "addressRegion": settings.region || "Rajasthan",
              "postalCode": settings.postal_code || "302001",
              "addressCountry": settings.country || "IN"
            },
            "openingHours": settings.opening_hours || "Mo-Sa 09:00-20:00",
            "sameAs": settings.same_as || ["https://instagram.com/ap_singhcharan", "https://wa.me/919799111507"]
          };
          schemaScript.textContent = JSON.stringify(schema, null, 2);
        }
      }
    } catch (e) {
      console.warn('[TAVRICON Dynamic] Hydration fallback maintained:', e);
    }
  }

  // Execute immediately before render finishes
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyDynamicSEO);
  } else {
    applyDynamicSEO();
  }
})();
