import { realpathSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repository = fileURLToPath(new URL('../../../', import.meta.url));

export const RESERVED_SLUG_PREFIXES = new Set([
  'blog',
  'preview-pages',
  'topics',
  'guide',
  'home',
  'go',
  'articles',
  '_astro',
  'brand',
  'api',
  'assets',
  '404',
  'sitemap.xml',
  'robots.txt',
  'favicon.ico',
  'favicon.svg',
]);

export function isRepositoryFile(path) {
  const fullPath = join(repository, path);
  try {
    return relative(realpathSync(repository), realpathSync(fullPath)) === path
      && statSync(fullPath).isFile();
  } catch {
    return false;
  }
}

export const blogDirectory = '07- 小万专栏';
export const pageDirectory = '05- 独立页面';
export function previewablePage(path, data) {
  return (path.startsWith(pageDirectory + '/') || path.startsWith(blogDirectory + '/')) && data?.draft === true && isPublic(path, {...data, draft: false});
}
export const categories = [
  { directory: '01- 境外银行开户', title: '境外银行账户' },
  { directory: '02- 港美股券商账户', title: '美股投资账户' },
  { directory: '03- 跨境法律法规基础', title: '跨境法律法规' },
  { directory: '04- 跨境汇款', title: '跨境汇款' },
  { directory: '06- 出海工具', title: '出海工具' },
  { directory: pageDirectory, title: '独立页面' },
  { directory: blogDirectory, title: '小万专栏' },
];

export const patterns = categories.map(({ directory }) => directory + '/**/*.md');

export function isPublic(path, data = {}, { image = false } = {}) {
  const segments = path.split('/');
  if ([pageDirectory, blogDirectory].includes(segments[0]) && !image && (segments.length !== 3 || segments[2] !== 'index.md')) return false;
  return categories.some(({ directory }) => directory === segments[0])
    && !segments.slice(1).some(segment => /^(?:[._]|(?:readme|agents|changelog|drafts?|private|internal|archive|admin|templates?|notes?)(?:$|[. _-])|(?:内部|草稿|管理|归档|私密|待发布|模板|笔记))/i.test(segment))
    && (image || !segments.slice(1).some(segment => /^(images?|assets)$/i.test(segment)))
    && data.draft !== true && data.private !== true && data.publish !== false
    && !/^(draft|private|internal|archived)$/i.test(String(data.status ?? ''));
}

export function articleSlug(path, data = {}) {
  const rawSlug = typeof data.slug === 'string' && data.slug.trim()
    ? data.slug.trim().replace(/^\/+|\/+$/g, '')
    : path.replace(/\.md$/i, '');
  const segments = rawSlug.split('/');
  if (
    typeof rawSlug !== 'string' ||
    !segments.every(
      segment => segment && segment !== '.' && segment !== '..' && !/[#?%\\\x00-\x1f]/.test(segment),
    )
  ) {
    throw new Error('Invalid article slug for ' + path);
  }
  if (path.startsWith(blogDirectory + '/')) {
    if (!/^blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawSlug)) throw new Error('Invalid blog slug: ' + path);
    return rawSlug;
  }
  if (RESERVED_SLUG_PREFIXES.has(segments[0].toLowerCase())) {
    throw new Error(`Reserved root path "${segments[0]}" cannot be used as slug for ${path}`);
  }
  return rawSlug;
}

export function siteURL(base, path = '') {
  return base.replace(/\/$/, '') + '/' + path;
}

export function articleURL(base, slug) {
  return siteURL(base, slug.split('/').map(encodeURIComponent).join('/') + '/');
}
