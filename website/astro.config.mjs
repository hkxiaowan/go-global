import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { markdownLinks } from './src/lib/markdown.mjs';

const base = process.env.SITE_BASE ?? '/go-global';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://hkxiaowan.github.io',
  base,
  trailingSlash: 'always',
  integrations: [starlight({
    title: '跨境小万',
    components: { Sidebar: './src/components/DocumentSidebar.astro' },
    defaultLocale: 'root',
    locales: { root: { label: '简体中文', lang: 'zh-CN' } },
  })],
  devToolbar: { enabled: false },
  markdown: {
    processor: satteri({ mdastPlugins: [markdownLinks(base)] }),
  },
});
