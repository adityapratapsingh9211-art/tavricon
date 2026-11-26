-- ==============================================================================
-- TAVRICON SECURE SUPABASE DATABASE & RLS SCHEMA
-- Project: TAVRICON Digital Marketing Agency (https://tavricon.in)
-- Security: Strict Row-Level Security (RLS) restricting write operations
--           strictly to the authorized admin email address.
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. HELPER FUNCTION TO VALIDATE ADMIN ACCESS
-- Replace 'adityapratapsingh9211@gmail.com' with your actual admin email if different.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    auth.role() = 'authenticated' AND
    auth.jwt() ->> 'email' = 'adityapratapsingh9211@gmail.com'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 3. GLOBAL SITE, NAP & SCHEMA SETTINGS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'global_settings',
  business_name TEXT NOT NULL DEFAULT 'TAVRICON',
  founder_name TEXT NOT NULL DEFAULT 'Aditya Singh',
  founder_title TEXT NOT NULL DEFAULT 'Founder & Growth Strategist',
  founder_url TEXT NOT NULL DEFAULT 'https://tavricon.in/founder.html',
  telephone TEXT NOT NULL DEFAULT '+91-9799111507',
  display_phone TEXT NOT NULL DEFAULT '+91 97991 11507',
  email TEXT NOT NULL DEFAULT 'adityapratapsingh9211@gmail.com',
  street_address TEXT NOT NULL DEFAULT 'Charan Hostel, Chandpole',
  locality TEXT NOT NULL DEFAULT 'Jaipur',
  region TEXT NOT NULL DEFAULT 'Rajasthan',
  postal_code TEXT NOT NULL DEFAULT '302001',
  country TEXT NOT NULL DEFAULT 'IN',
  price_range TEXT NOT NULL DEFAULT '$$$',
  opening_hours TEXT NOT NULL DEFAULT 'Mo-Sa 09:00-20:00',
  same_as JSONB NOT NULL DEFAULT '["https://instagram.com/ap_singhcharan", "https://wa.me/919799111507"]'::jsonb,
  logo_url TEXT NOT NULL DEFAULT 'https://tavricon.in/assets/images/logo/tavricon-mark-full.png',
  hero_image_url TEXT NOT NULL DEFAULT 'https://tavricon.in/assets/images/logo/tavricon-hero-logo.png',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS for site_settings
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read site_settings"
  ON public.site_settings FOR SELECT
  USING (true);

CREATE POLICY "Admin write site_settings"
  ON public.site_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 4. PAGE SEO & METADATA TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.page_seo (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  page_path TEXT UNIQUE NOT NULL, -- e.g. '/', '/services.html', '/work.html', '/about.html'
  page_name TEXT NOT NULL,
  title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  h1_headline TEXT NOT NULL,
  canonical_url TEXT NOT NULL,
  og_image_url TEXT DEFAULT 'https://tavricon.in/assets/images/logo/tavricon-hero-logo.png',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.page_seo ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read page_seo"
  ON public.page_seo FOR SELECT
  USING (true);

CREATE POLICY "Admin write page_seo"
  ON public.page_seo FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 5. SERVICES & KEY STATS / ROI METRICS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.services_stats (
  id TEXT PRIMARY KEY DEFAULT 'global_metrics',
  stat_roas TEXT NOT NULL DEFAULT '4.8X',
  stat_revenue TEXT NOT NULL DEFAULT '₹10Cr+',
  stat_cac_reduction TEXT NOT NULL DEFAULT '-64%',
  stat_retention TEXT NOT NULL DEFAULT '98.4%',
  hero_cta_text TEXT NOT NULL DEFAULT 'Claim Free Growth Audit →',
  hero_cta_url TEXT NOT NULL DEFAULT '#audit-form-anchor',
  whatsapp_number TEXT NOT NULL DEFAULT '919799111507',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.services_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read services_stats"
  ON public.services_stats FOR SELECT
  USING (true);

CREATE POLICY "Admin write services_stats"
  ON public.services_stats FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 6. CASE STUDIES TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.case_studies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  client_name TEXT NOT NULL,
  industry TEXT NOT NULL,
  problem TEXT NOT NULL,
  strategy TEXT NOT NULL,
  measurable_result TEXT NOT NULL, -- e.g. "5.6X ROAS & +612% Revenue Lift"
  metric_highlight TEXT NOT NULL DEFAULT '5.6X ROAS',
  timeframe TEXT NOT NULL DEFAULT '60 Days',
  proof_image_url TEXT,
  proof_image_alt TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT true,
  display_order INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_case_studies_slug ON public.case_studies(slug);
CREATE INDEX IF NOT EXISTS idx_case_studies_published ON public.case_studies(is_published);

ALTER TABLE public.case_studies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read published case_studies"
  ON public.case_studies FOR SELECT
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admin write case_studies"
  ON public.case_studies FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 7. BLOG & AEO/GEO INSIGHTS PUBLISHER TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Paid Media', -- 'Paid Media', 'Authority SEO', 'AI & Automations', 'Founder Notes'
  author_name TEXT NOT NULL DEFAULT 'Aditya Pratap Singh, Founder at Tavricon',
  read_time TEXT NOT NULL DEFAULT '5 Min Read',
  direct_answer TEXT NOT NULL, -- 40-60 words optimized for Google SGE, Perplexity & AI Search citations
  content_markdown TEXT NOT NULL,
  featured_image_url TEXT,
  featured_image_alt TEXT NOT NULL,
  faq_items JSONB DEFAULT '[]'::jsonb, -- Array of { question: string, answer: string }
  is_published BOOLEAN NOT NULL DEFAULT true,
  published_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON public.blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published ON public.blog_posts(is_published);

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read published blog_posts"
  ON public.blog_posts FOR SELECT
  USING (is_published = true OR public.is_admin());

CREATE POLICY "Admin write blog_posts"
  ON public.blog_posts FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 8. 301 REDIRECTS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.redirects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_path TEXT UNIQUE NOT NULL, -- e.g. '/blog/old-slug'
  to_path TEXT NOT NULL,           -- e.g. '/blog/new-slug'
  status_code INT NOT NULL DEFAULT 301,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.redirects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active redirects"
  ON public.redirects FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admin write redirects"
  ON public.redirects FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 9. SUPABASE STORAGE BUCKET CONFIGURATION (tavricon-media)
-- ==============================================================================
-- Insert the public media storage bucket if not already present
INSERT INTO storage.buckets (id, name, public)
VALUES ('tavricon-media', 'tavricon-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage Policies: Public can read, only admin can upload/update/delete
CREATE POLICY "Public read tavricon-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'tavricon-media');

CREATE POLICY "Admin upload tavricon-media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'tavricon-media' AND public.is_admin());

CREATE POLICY "Admin update tavricon-media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'tavricon-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'tavricon-media' AND public.is_admin());

CREATE POLICY "Admin delete tavricon-media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'tavricon-media' AND public.is_admin());

-- ==============================================================================
-- 10. INITIAL SEED DATA FOR SEAMLESS INSTANT HYDRATION
-- ==============================================================================

-- Site Settings
INSERT INTO public.site_settings (id, business_name, founder_name, telephone, display_phone, email, street_address, locality, region, postal_code, country)
VALUES (
  'global_settings',
  'TAVRICON Digital Marketing Agency',
  'Aditya Singh',
  '+91-9799111507',
  '+91 97991 11507',
  'adityapratapsingh9211@gmail.com',
  'Charan Hostel, Chandpole',
  'Jaipur',
  'Rajasthan',
  '302001',
  'IN'
) ON CONFLICT (id) DO NOTHING;

-- Initial Page SEO
INSERT INTO public.page_seo (page_path, page_name, title, meta_description, h1_headline, canonical_url)
VALUES
(
  '/',
  'Homepage',
  'TAVRICON | Elite Digital Marketing & Growth Agency',
  'TAVRICON is an elite digital marketing & growth agency scaling global brands with Meta Ads, Google Ads, technical SEO infrastructure, and AI marketing.',
  'We Scale Brands into Market-Dominating Empires.',
  'https://tavricon.in/'
),
(
  '/services.html',
  'Services',
  'Digital Marketing Services | TAVRICON Growth Agency',
  'Explore TAVRICON marketing engines: High-ROAS Meta Ads, Google Ads scaling, Technical Authority SEO, and AI creative production.',
  'Precision Marketing Engines Engineered for Relentless ROAS.',
  'https://tavricon.in/services.html'
),
(
  '/work.html',
  'Case Studies & Work',
  'Case Studies & Growth Results | TAVRICON Agency',
  'Verified revenue milestones, ROAS case studies, and performance benchmarks achieved for our clients.',
  'Empirical Growth. Verified Revenue Milestones.',
  'https://tavricon.in/work.html'
),
(
  '/landing.html',
  'Performance Landing Page',
  'Scale Your Brand with High-ROAS Meta & Google Ads | TAVRICON',
  'TAVRICON scales brands with high-ROAS Meta & Google ad engines, high-velocity creative remixes, and server-side tracking. Claim your free growth audit.',
  'Scale Your Brand with High-ROAS Meta & Google Ads.',
  'https://tavricon.in/landing.html'
)
ON CONFLICT (page_path) DO NOTHING;

-- Initial Services & Stats
INSERT INTO public.services_stats (id, stat_roas, stat_revenue, stat_cac_reduction, stat_retention)
VALUES ('global_metrics', '4.8X', '₹10Cr+', '-64%', '98.4%')
ON CONFLICT (id) DO NOTHING;

-- Initial Seed Case Studies
INSERT INTO public.case_studies (slug, client_name, industry, problem, strategy, measurable_result, metric_highlight, timeframe, proof_image_url, proof_image_alt, is_published, display_order)
VALUES
(
  'dtc-luxury-apparel',
  'Aura Haute Couture',
  'D2C Luxury Apparel & Fashion',
  'Plateaued at ₹4.8L/mo with rising Meta CAC and ad creative fatigue.',
  'Engineered dynamic creative testing protocol (18 hook variations) with Advantage+ catalog ads and Conversions API (CAPI).',
  'Scaled from ₹4.8L to ₹34.2L/month with 5.6X sustained ROAS in 60 days.',
  '5.6X ROAS',
  '60 Days',
  'https://tavricon.in/assets/images/showcase/case-dtc-luxury.png',
  'Aura Haute Couture 5.6X ROAS Meta campaign dashboard graph',
  true,
  1
),
(
  'b2b-saas-enterprise',
  'Quantix Analytics',
  'B2B SaaS & Cloud Software',
  'High cost per lead (₹8,200 CPL) with un-qualified sales demo requests.',
  'Deployed intent-driven Google Search campaigns combined with Meta executive retargeting authority funnels.',
  'Reduced CPL by 64% and generated 140+ qualified enterprise sales demos (₹85L+ pipeline).',
  '-64% Lead Cost',
  '45 Days',
  'https://tavricon.in/assets/images/showcase/case-b2b-analytics.png',
  'Quantix B2B Analytics pipeline growth and CAC reduction metrics',
  true,
  2
),
(
  'premium-health-supplements',
  'VedaVitalis Nutrition',
  'Premium Health & Wellness',
  'Single-channel Meta dependency and low repeat customer lifetime value (LTV).',
  'Synchronized Google Performance Max with Meta lookalikes and implemented post-purchase retention email sequences.',
  'Scaled monthly revenue from ₹12L to ₹48L with 4.2X blended ROAS.',
  '4.2X Blended ROAS',
  '90 Days',
  'https://tavricon.in/assets/images/showcase/case-retail-package.png',
  'VedaVitalis omnichannel eCommerce revenue scaling chart',
  true,
  3
)
ON CONFLICT (slug) DO NOTHING;

-- Initial Seed Blog Post
INSERT INTO public.blog_posts (slug, title, category, author_name, read_time, direct_answer, content_markdown, featured_image_url, featured_image_alt, faq_items, is_published)
VALUES
(
  'meta-ads-creative-engineering-2025',
  'How Creative Engineering Replaced Manual Interest Targeting on Meta',
  'Paid Media',
  'Aditya Pratap Singh, Founder at Tavricon',
  '7 Min Read',
  'Creative engineering is the systematic methodology of testing structured visual hooks, messaging angles, and customer psychology on Meta Ads. In modern algorithmic auctions, ad creative serves as the primary targeting mechanism, allowing machine learning algorithms to locate high-intent buyers more efficiently than legacy manual interest targeting.',
  '# How Creative Engineering Replaced Manual Interest Targeting on Meta

The Meta advertising landscape has fundamentally changed. In earlier years, performance marketers spent endless hours tweaking manual demographic interest audiences, micro-targeting lookalikes, and tinkering with bidding hacks. Today, Meta''s Andromeda and Advantage+ algorithms are vastly superior to manual targeting—provided you feed them the right variable: **Creative**.

## 1. Creative Is The New Targeting

When running Meta campaigns today, your creative angle *is* your targeting. If your video hook addresses parents of toddlers with sleep troubles, the algorithm immediately identifies users exhibiting high engagement with toddler sleep solutions.

At TAVRICON, our framework utilizes Dynamic Creative Testing (DCT) batches of:
- 3 visual hooks (First 3 seconds)
- 2 core messaging bodies (Problem agitation)
- 2 headline variants (Social proof & risk reversal)

We isolate the winning combinations with statistical significance before pouring scale budget into them. Coupling this with server-side Conversion API (CAPI) tracking ensures zero signal loss in post-iOS 14 auctions.

## 2. Server-Side Data Feeds Algorithm Precision

Relying solely on browser-based pixel tracking loses up to 30% of purchasing signals due to ad blockers, cookie restrictions, and iOS privacy features. With Conversions API (CAPI), purchase events are sent directly from the server to Meta, training the algorithm to bid aggressively on your highest-LTV buyers.

By treating creative as an empirical science, brands can insulate themselves against sudden CPM spikes and achieve repeatable 3X to 5X ROAS.',
  'https://tavricon.in/assets/images/showcase/hook-creative-cinema-lens.png',
  'Meta Ads Creative Testing Framework and Cinema Lens Visual',
  '[
    {
      "question": "What is creative engineering in Meta Ads?",
      "answer": "Creative engineering is the strategic production and systematic testing of visual hooks, messaging variants, and psychological angles to guide algorithm bidding, rather than manually micromanaging audience interest groups."
    },
    {
      "question": "How does server-side CAPI improve Meta Ads ROAS?",
      "answer": "Meta Conversions API (CAPI) transmits purchase events directly from the server to Meta with 100% signal integrity, bypassing browser ad-blockers and giving the auction algorithm exact conversion data to target profitable buyers."
    }
  ]'::jsonb,
  true
)
ON CONFLICT (slug) DO NOTHING;

-- Done!
