import type { articles } from './articles';
import { topics } from './topics';
import { blogDirectory, siteURL } from './publishing.mjs';

export const blogHref = siteURL(import.meta.env.BASE_URL, 'blog/');
export type Entries = Awaited<ReturnType<typeof articles>>;
export type Post = ReturnType<typeof columns>[number];

export function columns(entries: Entries) {
  return entries.filter(a => a.category === blogDirectory).map(article => {
    const { column, summary, description, updatedAt, columnCover, order } = article.entry.data;
    const topic = topics.find(t => t.slug === column?.topic);
    if (!column || !topic) throw new Error('请检查专栏分类：' + article.entry.id);
    const body = article.entry.body || '';
    const updated = updatedAt instanceof Date ? updatedAt.toISOString().slice(0,10) : updatedAt;
    return {
      ...article, column, topic, cover: columnCover, date: column.published,
      updated: updated || article.lastModified.date, rank: order ?? Infinity,
      summary: summary || description || column.takeaway || body.replace(/!\[[^\]]*\]\([^)]+\)/g, '').replace(/[#>*_`]/g, '').trim().slice(0, 100),
      minutes: Math.max(1, Math.ceil(body.replace(/!?\[([^\]]*)\]\([^)]+\)/g, '$1').replace(/\s/g, '').length / 350)),
    };
  }).sort((a,b) => b.date.localeCompare(a.date) || b.lastModified.iso.localeCompare(a.lastModified.iso));
}

export function featured(posts: Post[]) {
  const pinned = posts.filter(p => p.column.featured).sort((a,b) => a.rank - b.rank);
  return [...pinned, ...posts.filter(p => !p.column.featured)].slice(0,4);
}
