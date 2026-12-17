import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { markdownLinks } from './src/lib/markdown.mjs';
import { cloudflareRedirects } from './src/lib/redirects.mjs';

const base = process.env.SITE_BASE ?? '/go-global';
const site = process.env.SITE_URL ?? 'https://xiaowan.hk';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  integrations: [cloudflareRedirects(base, site)],
  devToolbar: { enabled: false },
  image: {
    layout: 'constrained',
    responsiveStyles: true,
  },
  markdown: {
    processor: satteri({ mdastPlugins: [markdownLinks(base)] }),
  },
});
