import { defineConfig } from 'vite';
import { PRICE_ALL, PRICE_ONE } from './src/prices';

// WhatsApp and other apps need full web addresses for the sharing picture. Vercel gives the address of the site
// while it builds; anywhere else, build with SITE_URL=https://example.com
const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env;
const site = (SITE_URL || (vercel ? `https://${vercel}` : '')).replace(/\/+$/, '');

export default defineConfig({
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rollupOptions: { output: { manualChunks: { three: ['three'], motion: ['gsap', 'lenis'] } } },
  },
  plugins: [{
    name: 'full-addresses',
    transformIndexHtml: (html) => (site ? {
      html: html.replace('content="/share.jpg"', `content="${site}/share.jpg"`),
      tags: [
        { tag: 'meta', attrs: { property: 'og:url', content: `${site}/` }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'canonical', href: `${site}/` }, injectTo: 'head' },
        // so that search engines can show what this is and what it costs
        { tag: 'script', attrs: { type: 'application/ld+json' }, injectTo: 'head', children: JSON.stringify({
          '@context': 'https://schema.org', '@type': 'Product', name: 'Chuvar Malayalam poster fonts', image: `${site}/share.jpg`, url: `${site}/`,
          description: 'Twenty-six Malayalam and English fonts drawn for posters, and one font of festival ornaments.', brand: { '@type': 'Brand', name: 'Chuvar' },
          offers: { '@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: PRICE_ONE, highPrice: PRICE_ALL, offerCount: 28 },
        }) },
      ],
    } : html),
  }, {
    // the 3D wall is loaded separately, so the browser would only find out about it late
    name: 'early-wall',
    transformIndexHtml: {
      order: 'post',
      handler: (_, { bundle }) => Object.values(bundle ?? {})
        .filter((f) => f.type === 'chunk' && ['Wall', 'three'].includes(f.name))
        .map((f) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, fetchpriority: 'low', href: `/${f.fileName}` }, injectTo: 'head' as const })),
    },
  }],
});
