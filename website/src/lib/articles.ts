import { getCollection, render, type CollectionEntry } from 'astro:content';
import { basename } from 'node:path';
import { resolveArticleLastModified } from './git-dates';
import { articleSlug, articleURL, isPublic, pageDirectory, previewablePage } from './publishing.mjs';

export async function articles(includePages = false, preview = false) {
  const entries = await getCollection('articles', entry =>
    (includePages || !entry.id.startsWith(pageDirectory + '/')) &&
    (isPublic(entry.id, entry.data) || (preview && import.meta.env.DEV && previewablePage(entry.id, entry.data)))
  );
  const slugs = new Set<string>();
  const sorted = [...entries].sort((a, b) => {
    const orderA = typeof a.data.order === 'number' ? a.data.order : 999;
    const orderB = typeof b.data.order === 'number' ? b.data.order : 999;
    if (orderA !== orderB) return orderA - orderB;
    return a.id.localeCompare(b.id, 'zh');
  });

  return Promise.all(sorted.map(async entry => {
    const slug = articleSlug(entry.id, entry.data);
    if (slugs.has(slug)) throw new Error('重复的文章 URL：' + slug);
    slugs.add(slug);
    const rendered = await render(entry);
    const lastModified = resolveArticleLastModified(entry.id, entry.data.updatedAt);
    return {
      entry,
      slug,
      href: articleURL(import.meta.env.BASE_URL, slug),
      category: entry.id.split('/')[0],
      lastModified,
      ...articleTitle(entry, rendered.headings),
    };
  }));
}

function extractBodyH1(body?: string): string | undefined {
  if (!body) return undefined;
  const match = /^#[ \t]+(.+?)[ \t]*#*[ \t]*$/m.exec(body);
  return match?.[1]?.trim();
}

function articleTitle(entry: CollectionEntry<'articles'>, headings: Awaited<ReturnType<typeof render>>['headings']) {
  const firstHeading = headings.find(heading => heading.depth === 1)?.text || extractBodyH1(entry.body);
  const title = typeof entry.data.title === 'string' && entry.data.title.trim()
    ? entry.data.title.trim()
    : firstHeading || basename(entry.id, '.md').replace(/^\d+\s*-\s*/, '');
  return { title, hasTitleHeading: firstHeading === title };
}
