import { realpathSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repository = fileURLToPath(new URL('../../../', import.meta.url));

export function isRepositoryFile(path) {
  const fullPath = join(repository, path);
  try {
    return relative(realpathSync(repository), realpathSync(fullPath)) === path
      && statSync(fullPath).isFile();
  } catch {
    return false;
  }
}

export const categories = [
  { directory: '01- 境外银行开户', title: '境外银行账户' },
  { directory: '02- 港美股券商账户', title: '美股投资账户' },
  { directory: '03- 跨境法律法规基础', title: '跨境法律法规' },
  { directory: '04- 跨境汇款', title: '跨境汇款' },
];

export const patterns = categories.map(({ directory }) => directory + '/**/*.md');

export function isPublic(path, data = {}, { image = false } = {}) {
  const segments = path.split('/');
  return categories.some(({ directory }) => directory === segments[0])
    && !segments.slice(1).some(segment => /^(?:[._]|(?:readme|agents|changelog|drafts?|private|internal|archive|admin|templates?|notes?)(?:$|[. _-])|(?:内部|草稿|管理|归档|私密|待发布|模板|笔记))/i.test(segment))
    && (image || !segments.slice(1).some(segment => /^(images?|assets)$/i.test(segment)))
    && data.draft !== true && data.private !== true && data.publish !== false
    && !/^(draft|private|internal|archived)$/i.test(String(data.status ?? ''));
}

export function articleSlug(path, data = {}) {
  const slug = data.slug ?? path.replace(/\.md$/i, '');
  if (typeof slug !== 'string' || !slug.split('/').every(
    segment => segment && segment !== '.' && segment !== '..' && !/[#?%\\\x00-\x1f]/.test(segment)
  )) throw new Error('Invalid article slug for ' + path);
  return slug;
}

export function siteURL(base, path = '') {
  return base.replace(/\/$/, '') + '/' + path;
}

export function articleURL(base, slug) {
  return siteURL(base, 'articles/' + slug.split('/').map(encodeURIComponent).join('/') + '/');
}
