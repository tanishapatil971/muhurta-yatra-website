const fs = require('fs');
const path = require('path');
const express = require('express');
const router = express.Router();
const { supabaseAdmin, isSupabaseConfigured } = require('../config/supabase');

const SITE_URL = 'https://www.muhurtayatra.com';
const DEFAULT_IMAGE = `${SITE_URL}/logo.jpg`;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATIC_PUBLIC_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/about', priority: '0.8', changefreq: 'monthly' },
  { path: '/places', priority: '0.9', changefreq: 'weekly' },
  { path: '/places/forts', priority: '0.8', changefreq: 'weekly' },
  { path: '/places/hills', priority: '0.8', changefreq: 'weekly' },
  { path: '/places/beaches', priority: '0.8', changefreq: 'weekly' },
  { path: '/places/pilgrim', priority: '0.8', changefreq: 'weekly' },
  { path: '/faqs', priority: '0.7', changefreq: 'monthly' },
];

const NOINDEX_PREFIXES = [
  '/admin',
  '/login',
  '/forgot-password',
  '/reset-password',
  '/privacy-policy',
  '/cancellation-policy',
];

let cachedHtml = null;

function getIndexHtmlTemplate() {
  if (cachedHtml) return cachedHtml;
  const distPath = path.resolve(__dirname, '../../landing-page/dist/index.html');
  if (fs.existsSync(distPath)) {
    cachedHtml = fs.readFileSync(distPath, 'utf8');
    return cachedHtml;
  }
  return null;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function injectMetaIntoHtml(template, meta) {
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const robots = meta.noIndex ? 'noindex, nofollow' : 'index, follow';
  const canonical = escapeHtml(meta.canonical || `${SITE_URL}${meta.path || '/'}`);
  const image = escapeHtml(meta.image || DEFAULT_IMAGE);
  const type = escapeHtml(meta.type || 'website');

  const headTags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta name="robots" content="${robots}" />`,
    meta.noIndex ? '' : `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    meta.structuredData
      ? `<script id="seo-structured-data" type="application/ld+json">${JSON.stringify(meta.structuredData).replace(/</g, '\\u003c')}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  // Replace existing title/meta/canonical block inside <head>
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="(description|robots|twitter:[^"]+)"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:[^"]+"[^>]*>/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>/gi, '');

  return html.replace('</head>', `    ${headTags}\n  </head>`);
}

async function resolveRouteMeta(reqPath) {
  const cleanPath = reqPath === '/' ? '/' : reqPath.replace(/\/+$/, '');

  if (NOINDEX_PREFIXES.some((prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`))) {
    return {
      title: 'Muhurta Yatra',
      description: 'Muhurta Yatra administration and policy page.',
      path: cleanPath,
      noIndex: true,
    };
  }

  if (cleanPath === '/') {
    return {
      title: 'Muhurta Yatra | Handcrafted Journeys Across India',
      description: 'Handcrafted journeys across India – fort treks, hill stations, beaches, and spiritual yatras curated by Muhurta Yatra.',
      path: '/',
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'TravelAgency',
        name: 'Muhurta Yatra',
        url: SITE_URL,
        email: 'muhurtayatra@gmail.com',
        telephone: '+919326610388',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Mumbai',
          addressRegion: 'Maharashtra',
          addressCountry: 'IN',
        },
        sameAs: ['https://www.instagram.com/muhurtayatra'],
      },
    };
  }

  if (cleanPath === '/about') {
    return {
      title: 'About Us | Muhurta Yatra',
      description: 'Meet Prajakta Patil and learn how Muhurta Yatra crafts personalized, auspicious journeys across India.',
      path: '/about',
    };
  }

  if (cleanPath === '/places') {
    return {
      title: 'Explore Destinations | Muhurta Yatra',
      description: 'Explore forts, hill stations, beaches, and pilgrim sites across Maharashtra and India with Muhurta Yatra.',
      path: '/places',
    };
  }

  if (cleanPath.startsWith('/places/')) {
    const cat = cleanPath.slice('/places/'.length);
    const titles = {
      forts: 'Fort Treks',
      hills: 'Hill Stations',
      beaches: 'Beaches',
      pilgrim: 'Pilgrim Sites',
    };
    const label = titles[cat];
    if (label) {
      return {
        title: `${label} | Muhurta Yatra`,
        description: `Explore ${label} destinations across Maharashtra and India with Muhurta Yatra.`,
        path: cleanPath,
      };
    }
  }

  if (cleanPath === '/faqs') {
    return {
      title: 'Frequently Asked Questions | Muhurta Yatra',
      description: 'Answers to common questions about booking, customization, group trips, and traveling with Muhurta Yatra.',
      path: '/faqs',
    };
  }

  if (cleanPath === '/plan') {
    return {
      title: 'Smart Yatra Planner | Muhurta Yatra',
      description: 'Plan a personalized yatra itinerary with Muhurta Yatra.',
      path: '/plan',
    };
  }

  if (cleanPath.startsWith('/tours/')) {
    const slugOrId = decodeURIComponent(cleanPath.slice('/tours/'.length));
    if (isSupabaseConfigured() && slugOrId) {
      let query = supabaseAdmin.from('packages').select('*').eq('status', 'Active');
      query = UUID_REGEX.test(slugOrId) ? query.eq('id', slugOrId) : query.eq('slug', slugOrId);
      const { data: tour } = await query.maybeSingle();

      if (tour) {
        const primaryImage =
          (Array.isArray(tour.images) && tour.images[0]) || tour.image || DEFAULT_IMAGE;
        const desc = tour.description
          ? String(tour.description).slice(0, 155)
          : `Explore ${tour.destination} with Muhurta Yatra.`;
        const canonical = `${SITE_URL}/tours/${tour.slug || tour.id}`;

        return {
          title: `${tour.destination} | Muhurta Yatra`,
          description: desc,
          path: `/tours/${tour.slug || tour.id}`,
          canonical,
          image: primaryImage.startsWith('http') ? primaryImage : DEFAULT_IMAGE,
          structuredData: {
            '@context': 'https://schema.org',
            '@type': 'TouristTrip',
            name: tour.destination,
            description: tour.description || undefined,
            image: primaryImage.startsWith('http') ? primaryImage : undefined,
            url: canonical,
            provider: {
              '@type': 'TravelAgency',
              name: 'Muhurta Yatra',
              url: SITE_URL,
            },
            ...(Number(tour.price) > 0
              ? {
                  offers: {
                    '@type': 'Offer',
                    price: Number(tour.price),
                    priceCurrency: 'INR',
                  },
                }
              : {}),
          },
        };
      }
    }

    return {
      title: 'Tour Not Found | Muhurta Yatra',
      description: 'This tour is not available.',
      path: cleanPath,
      noIndex: true,
    };
  }

  return {
    title: 'Page Not Found | Muhurta Yatra',
    description: 'The page you are looking for could not be found.',
    path: cleanPath,
    noIndex: true,
  };
}

// Dynamic sitemap.xml including only Active tours
router.get('/sitemap.xml', async (req, res) => {
  try {
    const urls = STATIC_PUBLIC_ROUTES.map(
      (r) =>
        `  <url>\n    <loc>${escapeXml(`${SITE_URL}${r.path}`)}</loc>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
    );

    if (isSupabaseConfigured()) {
      const { data: activeTours } = await supabaseAdmin
        .from('packages')
        .select('id, slug, updated_at')
        .eq('status', 'Active')
        .order('updated_at', { ascending: false });

      for (const tour of activeTours || []) {
        const loc = `${SITE_URL}/tours/${tour.slug || tour.id}`;
        const lastmod = tour.updated_at ? new Date(tour.updated_at).toISOString().split('T')[0] : '';
        urls.push(
          `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
        );
      }
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
    res.header('Content-Type', 'application/xml');
    res.status(200).send(xml);
  } catch {
    res.status(500).send('Unable to generate sitemap.');
  }
});

// Server-side meta injection for all page routes (for Google & WhatsApp previews)
router.use(async (req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();

  const template = getIndexHtmlTemplate();
  if (!template) {
    return res.status(404).send('Frontend build not found.');
  }

  try {
    const meta = await resolveRouteMeta(req.path);
    const html = injectMetaIntoHtml(template, meta);
    res.header('Content-Type', 'text/html; charset=utf-8');
    res.status(200).send(html);
  } catch {
    res.header('Content-Type', 'text/html; charset=utf-8');
    res.status(200).send(template);
  }
});

module.exports = router;
