import type { articles } from './articles';
import { articleURL, categories } from './publishing.mjs';
import { sidebarLabel } from './sidebar.mjs';

export const bankingOverviewPath = '/topics/banking/';

export function documentSidebar(entries: Awaited<ReturnType<typeof articles>>) {
  return [
    { label: '首页', link: '/' },
    ...categories.flatMap(category => {
      const items = entries
        .filter(article => article.category === category.directory)
        .map(article => ({ label: sidebarLabel(article.entry.id), link: articleURL('/', article.slug) }));

      if (category === categories[0]) {
        items.unshift({ label: category.title, link: bankingOverviewPath });
      }
      return items.length ? [{ label: category.title, items }] : [];
    }),
  ];
}
