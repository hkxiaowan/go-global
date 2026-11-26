import { getCollection, render, type CollectionEntry } from 'astro:content';
import { basename } from 'node:path';
import { articleSlug, articleURL, isPublic } from './publishing.mjs';

export async function articles() {
  const entries = await getCollection('articles', entry => isPublic(entry.id, entry.data));
  const slugs = new Set<string>();
  return Promise.all(entries.sort((a, b) => a.id.localeCompare(b.id, 'zh')).map(async entry => {
    const slug = articleSlug(entry.id, entry.data);
    if (slugs.has(slug)) throw new Error('重复的文章 URL：' + slug);
    slugs.add(slug);
    const rendered = await render(entry);
    return {
      entry,
      slug,
      href: articleURL(import.meta.env.BASE_URL, slug),
      category: entry.id.split('/')[0],
      ...articleTitle(entry, rendered.headings),
    };
  }));
}

function articleTitle(entry: CollectionEntry<'articles'>, headings: Awaited<ReturnType<typeof render>>['headings']) {
  const firstHeading = headings.find(heading => heading.depth === 1);
  const title = typeof entry.data.title === 'string' && entry.data.title.trim()
    ? entry.data.title.trim()
    : firstHeading?.text || basename(entry.id, '.md').replace(/^\d+\s*-\s*/, '');
  return { title, hasTitleHeading: firstHeading?.text === title };
}
