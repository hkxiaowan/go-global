import { existsSync, globSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '@astrojs/internal-helpers/frontmatter';
import { articleSlug, articleURL, isPublic, isRepositoryFile, patterns, repository, siteURL } from './publishing.mjs';

const topicMeta = [
  { slug: 'banking', title: '境外银行开户' },
  { slug: 'brokers', title: '港美股券商账户' },
  { slug: 'transfers', title: '跨境汇款与资金流转' },
  { slug: 'compliance', title: '跨境法律法规基础' },
  { slug: 'tools', title: '出海工具' },
];

function xmlEscape(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractTitle(content, fallback) {
  const m = /^#\s+(.+)$/m.exec(content);
  return m ? m[1].trim() : fallback;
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
          '# Legacy /topics/* fallback to root topic slugs',
          `${siteURL(base, 'topics/*')} ${siteURL(base, ':splat')} 301`,
        ];

        const sitemapEntries = [
          { loc: origin + siteURL(base), lastmod: '' },
          { loc: origin + siteURL(base, 'blog/'), lastmod: '' },
          { loc: origin + siteURL(base, 'guide/'), lastmod: '' },
          ...topicMeta.map((t) => ({ loc: origin + siteURL(base, `${t.slug}/`), lastmod: '' })),
        ];

        const llmsArticles = [];

        const files = globSync(patterns, { cwd: repository }).filter(
          (path) => isPublic(path) && isRepositoryFile(path),
        );

        for (const path of files) {
          const fullPath = join(repository, path);
          const raw = readFileSync(fullPath, 'utf8');
          const { frontmatter, content } = parseFrontmatter(raw);
          if (!isPublic(path, frontmatter)) continue;

          const slug = articleSlug(path, frontmatter);
          const target = articleURL(base, slug);
          const rawDate = frontmatter.updatedAt;
          let lastmod = rawDate instanceof Date
            ? rawDate.toISOString().slice(0, 10)
            : typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDate.trim())
              ? rawDate.trim().slice(0, 10)
              : '';
          if (!lastmod) {
            try {
              lastmod = statSync(fullPath).mtime.toISOString().slice(0, 10);
            } catch {
              lastmod = '';
            }
          }

          if (frontmatter.noindex !== true) {
            sitemapEntries.push({ loc: origin + target, lastmod });
            const title = (typeof frontmatter.title === 'string' && frontmatter.title.trim()) || extractTitle(content, slug);
            const desc = (typeof frontmatter.description === 'string' && frontmatter.description.trim()) || '';
            llmsArticles.push({ title, url: origin + target, desc, lastmod });
          }

          const aliases = Array.isArray(frontmatter.aliases) ? frontmatter.aliases : [];
          for (const rawAlias of aliases) {
            if (typeof rawAlias !== 'string') continue;
            const clean = rawAlias.trim().replace(/^https?:\/\/[^/]+/i, '');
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

        // 自动生成 robots.txt（屏蔽推广短链与草稿预览）
        const robotsTxt = [
          'User-agent: *',
          'Allow: /',
          `Disallow: ${siteURL(base, 'go/')}`,
          `Disallow: ${siteURL(base, 'preview-pages/')}`,
          '',
          `Sitemap: ${origin}${siteURL(base, 'sitemap.xml')}`,
        ].join('\n');
        writeFileSync(join(outDir, 'robots.txt'), `${robotsTxt}\n`, 'utf8');

        // 自动生成 llms.txt（GEO 结构化站点索引）
        let brand = 'xiaowan.hk';
        let tagline = '境外银行卡与合规券商开户指南';
        let description = '';
        let lastVerified = '';
        const settingsPath = join(repository, 'website', 'src', 'data', 'site-settings.json');
        if (existsSync(settingsPath)) {
          try {
            const s = JSON.parse(readFileSync(settingsPath, 'utf8'));
            if (typeof s.brand === 'string' && s.brand.trim()) brand = s.brand.trim();
            if (typeof s.tagline === 'string' && s.tagline.trim()) tagline = s.tagline.trim();
            if (typeof s.description === 'string' && s.description.trim()) description = s.description.trim();
            if (typeof s.lastVerified === 'string' && s.lastVerified.trim()) lastVerified = s.lastVerified.trim();
          } catch {}
        }

        const latestArticleDate = llmsArticles
          .map((item) => item.lastmod)
          .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
          .sort()
          .at(-1) || '';
        const effectiveLastVerified = [lastVerified, latestArticleDate]
          .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
          .sort()
          .at(-1) || lastVerified;

        const llmsLines = [
          `# ${brand} — ${tagline}`,
          '',
          ...(description ? [`> ${description}`, ''] : []),
          ...(effectiveLastVerified ? [`最近全站实测核验：${effectiveLastVerified}`, ''] : []),
          '## 核心入口',
          `- [首页](${origin}${siteURL(base)})`,
          `- [小万专栏](${origin}${siteURL(base, 'blog/')})`,
          `- [图文指南](${origin}${siteURL(base, 'guide/')})`,
          ...topicMeta.map((t) => `- [${t.title}](${origin}${siteURL(base, `${t.slug}/`)} )`.replace(' )', ')')),
          '',
          '## 实测攻略与文章目录',
          ...llmsArticles.map((item) => {
            const suffix = item.desc ? `： ${item.desc}` : '';
            const dateTag = item.lastmod ? `（更新：${item.lastmod}）` : '';
            return `- [${item.title}](${item.url})${dateTag}${suffix}`;
          }),
          '',
          `Sitemap: ${origin}${siteURL(base, 'sitemap.xml')}`,
        ];
        writeFileSync(join(outDir, 'llms.txt'), `${llmsLines.join('\n')}\n`, 'utf8');
      },
    },
  };
}
