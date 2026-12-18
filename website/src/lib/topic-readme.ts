import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from '@astrojs/internal-helpers/frontmatter';
import { siteURL } from './publishing.mjs';
import { resolveArticleLastModified, resolveRepoRoot, type FileLastModified } from './git-dates';

export interface TopicInfoCard {
  heading: string;
  html: string;
  notes: string[];
}

export interface TopicReadmeData {
  seoTitle?: string;
  title: string;
  summary: string;
  ctaTitle: string;
  ctaText: string;
  cards: TopicInfoCard[];
  lastModified: FileLastModified;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInlineMarkdown(raw: string, base: string): string {
  const escaped = escapeHtml(raw);
  // [text](url)
  const withLinks = escaped.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, hrefRaw: string) => {
    const href = hrefRaw.trim();
    if (href === '#wechat') {
      return `<a href="#wechat">${label}</a>`;
    }
    if (/^https?:\/\//i.test(href)) {
      return `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    }
    if (href.startsWith('/')) {
      const resolved = siteURL(base, href.replace(/^\/+/, ''));
      return `<a href="${resolved}" style="color: var(--accent-text); text-decoration: underline;">${label}</a>`;
    }
    return label;
  });
  // **bold** and `code`
  return withLinks
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function splitTableRow(raw: string): string[] {
  return raw
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(raw: string): boolean {
  const cells = splitTableRow(raw);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function parseCardBody(lines: string[], base: string): { html: string; notes: string[] } {
  const parts: string[] = [];
  const notes: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    if (line.startsWith('>')) {
      const noteText = line.replace(/^>\s?/, '').trim();
      if (noteText) notes.push(renderInlineMarkdown(noteText, base));
      i++;
      continue;
    }

    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th scope="col">${renderInlineMarkdown(h, base)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${renderInlineMarkdown(c, base)}</td>`).join('')}</tr>`).join('')}</tbody>`;
      parts.push(`<div class="table-scroll"><table class="topic-table">${thead}${tbody}</table></div>`);
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^[-*]\s+/, ''), base)}</li>`);
        i++;
      }
      parts.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, ''), base)}</li>`);
        i++;
      }
      parts.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    parts.push(`<p>${renderInlineMarkdown(line, base)}</p>`);
    i++;
  }

  return { html: parts.join(''), notes };
}

export function readTopicReadme(
  directory: string,
  fallback: { title: string; summary: string },
  base: string,
): TopicReadmeData {
  const relPath = `${directory}/README.md`;
  const fullPath = join(resolveRepoRoot(), relPath);

  if (!existsSync(fullPath)) {
    return {
      title: fallback.title,
      summary: fallback.summary,
      ctaTitle: '不确定该先开哪一家？',
      ctaText: '返回首页对比门槛与费率，或获取开户材料核对清单。',
      cards: [],
      lastModified: resolveArticleLastModified(relPath),
    };
  }

  const raw = readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const { frontmatter } = parseFrontmatter(raw);
  const lastModified = resolveArticleLastModified(relPath, frontmatter.updatedAt);
  const content = raw.replace(/^---[ \t]*\n[\s\S]*?\n---[ \t]*(?:\n|$)/, '');
  const title = typeof frontmatter.title === 'string' && frontmatter.title.trim()
    ? frontmatter.title.trim()
    : fallback.title;
  const summary = typeof frontmatter.summary === 'string' && frontmatter.summary.trim()
    ? frontmatter.summary.trim()
    : fallback.summary;
  const ctaTitle = typeof frontmatter.ctaTitle === 'string' && frontmatter.ctaTitle.trim()
    ? frontmatter.ctaTitle.trim()
    : '不确定该先开哪一家？';
  const ctaText = typeof frontmatter.ctaText === 'string' && frontmatter.ctaText.trim()
    ? frontmatter.ctaText.trim()
    : '返回首页对比门槛与费率，或获取开户材料核对清单。';

  // 按二级标题 ## 拆分为信息卡片
  const cards: TopicInfoCard[] = [];
  const rawLines = content.replace(/\r\n?/g, '\n').split('\n');
  let currentHeading = '';
  let currentLines: string[] = [];

  const flush = () => {
    if (!currentHeading) return;
    const { html, notes } = parseCardBody(currentLines, base);
    if (html || notes.length > 0) {
      cards.push({ heading: currentHeading, html, notes });
    }
    currentHeading = '';
    currentLines = [];
  };

  for (const line of rawLines) {
    const h2 = /^##\s+(.+)$/.exec(line.trim());
    if (h2) {
      flush();
      currentHeading = h2[1].trim();
    } else if (currentHeading) {
      currentLines.push(line);
    }
  }
  flush();

  return {
    title,
    seoTitle: typeof frontmatter.seoTitle === 'string' ? frontmatter.seoTitle.trim() : undefined,
    summary,
    ctaTitle,
    ctaText,
    cards,
    lastModified,
  };
}
