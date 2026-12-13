import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '@astrojs/internal-helpers/frontmatter';
import { articleSlug, articleURL, isPublic, isRepositoryFile, patterns, repository, siteURL } from './publishing.mjs';

const topicSlugs = ['banking', 'brokers', 'transfers', 'compliance', 'tools'];

function xmlEscape(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function cloudflareRedirects(base, siteOrigin = 'https://xiaowan.hk') {
  return {
    name: 'site-seo-and-redirects',
    hooks: {
      'astro:build:done'({ dir }) {
        const outDir = fileURLToPath(dir);
        const origin = siteOrigin.replace(/\/+$/, '');
        const redirectLines = [
          '# Cloudflare Pages redirects (auto-generated at build time)',
          '# Legacy /articles/* fallback to root slugs',
          `${siteURL(base, 'articles/*')} ${siteURL(base, ':splat')} 301`,
        ];

        const sitemapEntries = [
          { loc: origin + siteURL(base), lastmod: '' },
          { loc: origin + siteURL(base, 'blog/'), lastmod: '' },
          { loc: origin + siteURL(base, 'guide/'), lastmod: '' },
          ...topicSlugs.map((slug) => ({ loc: origin + siteURL(base, `topics/${slug}/`), lastmod: '' })),
        ];

        const files = globSync(patterns, { cwd: repository }).filter(
          (path) => isPublic(path) && isRepositoryFile(path),
        );

        for (const path of files) {
          const { frontmatter } = parseFrontmatter(readFileSync(join(repository, path), 'utf8'));
          if (!isPublic(path, frontmatter)) continue;

          const slug = articleSlug(path, frontmatter);
          const target = articleURL(base, slug);
          const rawDate = frontmatter.updatedAt;
          const lastmod = rawDate instanceof Date
            ? rawDate.toISOString().slice(0, 10)
            : typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDate.trim())
              ? rawDate.trim().slice(0, 10)
              : '';
          sitemapEntries.push({ loc: origin + target, lastmod });

          const aliases = Array.isArray(frontmatter.aliases) ? frontmatter.aliases : [];
          for (const raw of aliases) {
            if (typeof raw !== 'string') continue;
            const clean = raw.trim().replace(/^https?:\/\/[^/]+/i, '');
            if (!clean) continue;
            const withSlash = clean.startsWith('/') ? clean : `/${clean}`;
            const normalized = withSlash.replace(/\/+$/, '') || '/';
            if (normalized === '/') continue;
            redirectLines.push(`${normalized} ${target} 301`);
            redirectLines.push(`${normalized}/ ${target} 301`);
          }
        }

        // 推广短链池 (/go/<slug> -> 302)
        const shortLinksPath = join(repository, 'website', 'src', 'data', 'short-links.json');
        if (existsSync(shortLinksPath)) {
          try {
            const links = JSON.parse(readFileSync(shortLinksPath, 'utf8'));
            if (Array.isArray(links) && links.length > 0) {
              redirectLines.push('', '# Managed outbound short links (/go/<slug>)');
              for (const item of links) {
                if (!item || typeof item.slug !== 'string' || typeof item.targetUrl !== 'string') continue;
                const cleanSlug = item.slug.trim().replace(/^\/+|\/+$/g, '');
                const targetUrl = item.targetUrl.trim();
                if (!cleanSlug || !/^https?:\/\//i.test(targetUrl)) continue;
                redirectLines.push(`${siteURL(base, `go/${cleanSlug}`)} ${targetUrl} 302`);
                redirectLines.push(`${siteURL(base, `go/${cleanSlug}/`)} ${targetUrl} 302`);
              }
            }
          } catch {
            // JSON 异常时不阻塞构建
          }
        }

        writeFileSync(join(outDir, '_redirects'), `${redirectLines.join('\n')}\n`, 'utf8');

        // 自动生成 sitemap.xml
        const sitemapXml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...sitemapEntries.map((entry) =>
            entry.lastmod
              ? `  <url><loc>${xmlEscape(entry.loc)}</loc><lastmod>${xmlEscape(entry.lastmod)}</lastmod></url>`
              : `  <url><loc>${xmlEscape(entry.loc)}</loc></url>`,
          ),
          '</urlset>',
        ].join('\n');
        writeFileSync(join(outDir, 'sitemap.xml'), `${sitemapXml}\n`, 'utf8');

        // 自动生成 robots.txt
        const robotsTxt = [
          'User-agent: *',
          'Allow: /',
          `Sitemap: ${origin}${siteURL(base, 'sitemap.xml')}`,
        ].join('\n');
        writeFileSync(join(outDir, 'robots.txt'), `${robotsTxt}\n`, 'utf8');
      },
    },
  };
}
