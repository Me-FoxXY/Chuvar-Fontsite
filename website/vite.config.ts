import { defineConfig } from 'vite';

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
      ],
    } : html),
  }],
});
