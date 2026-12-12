import { globSync, readFileSync } from 'node:fs';
import { dirname, basename, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '@astrojs/internal-helpers/frontmatter';
import { articleSlug, articleURL, categories, previewablePage, isPublic, isRepositoryFile, patterns, repository, siteURL } from './publishing.mjs';

// Hold this email screenshot until a public version has been reviewed.
const withheldImages = new Set([
  '02- 港美股券商账户/05- 新加坡-盈立证券 uSMART-SG/images/08.png',
]);
const vaultProjectPrefix = '01-项目库/06- go-global/';
const imagePattern = /\.(avif|gif|jpe?g|png|webp)$/i;
const external = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

function decode(value) {
  try { return decodeURIComponent(value); }
  catch { return value; }
}

function findTarget(target, source, choices, wiki) {
  const targetPath = decode(target);
  if (targetPath.startsWith(vaultProjectPrefix)) {
    const projectPath = targetPath.slice(vaultProjectPrefix.length);
    return choices.includes(projectPath) ? projectPath : undefined;
  }
  const local = posix.normalize(posix.join(dirname(source), targetPath));
  if (!targetPath.startsWith('/') && choices.includes(local)) return local;
  if (wiki && choices.includes(targetPath)) return targetPath;
  if (targetPath.includes('/')) return undefined;
  const matches = choices.filter(path => basename(path) === targetPath);
  return matches.length === 1 ? matches[0] : undefined;
}

function isImage(path) {
  return !withheldImages.has(path) && imagePattern.test(path)
    && isPublic(path, {}, { image: true }) && isRepositoryFile(path);
}

export function markdownLinks(base) {
  return ({ fileURL, data }) => {
    if (!fileURL) return;
    const source = relative(repository, fileURLToPath(fileURL));
    if ((source !== 'README.md' && !isPublic(source, data.astro.frontmatter) && !(process.env.NODE_ENV === 'development' && previewablePage(source, data.astro.frontmatter))) || !isRepositoryFile(source)) {
      return { name: 'exclude-private-content', before(root, ctx) { ctx.setField(root, 'children', []); } };
    }
    let articles;
    const paths = () => (articles ??= new Map(globSync(patterns, { cwd: repository })
      .filter(path => isPublic(path) && isRepositoryFile(path))
      .map(path => [path, parseFrontmatter(readFileSync(posix.join(repository, path), 'utf8')).frontmatter])
      .filter(([path, frontmatter]) => isPublic(path, frontmatter))
      .map(([path, frontmatter]) => [path, articleSlug(path, frontmatter)])));

    function link(target, wiki = false) {
      if (external.test(target)) return /^(https?:|mailto:|tel:|\/\/)/i.test(target) ? target : undefined;
      if (target.startsWith('#')) return target;
      if (!wiki && target.startsWith('/')) {
        return siteURL(base, target.replace(/^\/+/, ''));
      }
      const parts = /^([^?#]*)(.*)$/.exec(target);
      const [, path, suffix] = parts;
      if (!wiki && !/\.md$/i.test(decode(path))) return undefined;
      const note = /\.md$/i.test(decode(path)) ? path : path + '.md';
      const resolved = findTarget(note, source, [...paths().keys()], wiki);
      if (!resolved) return undefined;
      const fragment = wiki && suffix.startsWith('#') ? '#' + encodeURIComponent(decode(suffix.slice(1))) : suffix;
      return articleURL(base, paths().get(resolved)) + fragment;
    }

    function image(target, wiki = false) {
      if (/^(https?:|\/\/)/i.test(target)) return target;
      if (target.startsWith('/') || external.test(target)) return undefined;
      const path = decode(target);
      const directory = dirname(source);
      const candidates = path.startsWith(vaultProjectPrefix)
        ? [path.slice(vaultProjectPrefix.length)]
        : [posix.normalize(posix.join(directory, path))];
      if (!path.includes('/')) candidates.push(posix.join(directory, 'images', path), posix.join(directory, 'image', path));
      const direct = candidates.find(isImage);
      if (direct) return posix.relative(directory, direct);
      if (!wiki) return undefined;
      const choices = globSync(categories.map(({ directory }) => directory + '/**/*'), { cwd: repository })
        .filter(isImage);
      const found = findTarget(target, source, choices, true);
      return found && posix.relative(dirname(source), found);
    }

    let removedLeadingH1 = false;
    return {
      name: 'publish-markdown-links',
      heading(node, ctx) {
        if (!removedLeadingH1 && node.depth === 1) {
          removedLeadingH1 = true;
          ctx.removeNode(node);
        }
      },
      html(node, ctx) {
        // Preserve imported WordPress anchors and line breaks.
        if (!/^(?:<a name="[^"<>]*">(?:<\/a>)?|<\/a>|<br\s*\/?>)$/i.test(node.value.trim())) {
          ctx.removeNode(node);
        }
      },
      link(node, ctx) {
        const url = link(node.url);
        if (url) ctx.setField(node, 'url', url);
        else {
          if (/\.md(?:[?#]|$)/i.test(decode(node.url))) {
            console.warn('[content] 文章链接无法解析：' + source + ' → ' + node.url);
          }
          ctx.replaceNode(node, { type: 'text', value: ctx.textContent(node) });
        }
      },
      image(node, ctx) {
        const url = image(node.url);
        if (url) ctx.setField(node, 'url', url);
        else {
          console.warn('[content] 图片无法发布：' + source + ' → ' + node.url);
          ctx.replaceNode(node, { type: 'text', value: node.alt || '图片暂不可用' });
        }
      },
      definition(node, ctx) {
        ctx.setField(node, 'url', link(node.url) ?? image(node.url) ?? '#');
      },
      text(node, ctx) {
        if (ctx.parent(node)?.type === 'link') return;
        const tokens = [...node.value.matchAll(/(!?)\[\[([^\[\]\n]+)\]\]/g)];
        if (!tokens.length) return;
        const replacements = [];
        let offset = 0;
        for (const match of tokens) {
          if (match.index > offset) replacements.push({ type: 'text', value: node.value.slice(offset, match.index) });
          const [, embed, reference] = match;
          const [target, alias] = reference.split('|');
          const label = alias && !/^\d+(x\d+)?$/.test(alias) ? alias : basename(target);
          const url = embed ? image(target, true) : link(target, true);
          if (!url) {
            console.warn('[content] 双链无法解析：' + source + ' → ' + target);
            replacements.push({ type: 'text', value: label });
          } else if (embed) {
            replacements.push({ type: 'image', url, alt: label });
          } else {
            replacements.push({ type: 'link', url, children: [{ type: 'text', value: label }] });
          }
          offset = match.index + match[0].length;
        }
        if (offset < node.value.length) replacements.push({ type: 'text', value: node.value.slice(offset) });
        ctx.replaceNode(node, replacements);
      },
    };
  };
}
