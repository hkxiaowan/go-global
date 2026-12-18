import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { repository } from './publishing.mjs';

export function resolveRepoRoot(): string {
  if (existsSync(join(repository, '01- 境外银行开户'))) return repository;
  const cwd = process.cwd();
  if (existsSync(join(cwd, '01- 境外银行开户'))) return cwd;
  const parent = resolve(cwd, '..');
  if (existsSync(join(parent, '01- 境外银行开户'))) return parent;
  return repository;
}

export interface FileLastModified {
  date: string;
  iso: string;
  isStale: boolean;
}

const SIX_MONTHS_MS = 180 * 24 * 60 * 60 * 1000;
const cache = new Map<string, FileLastModified>();

export function normalizeUpdatedAt(raw?: unknown): string {
  if (raw instanceof Date && Number.isFinite(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }
  if (typeof raw === 'string') {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw.trim());
    if (match) return match[1];
  }
  return '';
}

export function resolveArticleLastModified(repoRelPath: string, updatedAt?: unknown): FileLastModified {
  const explicit = normalizeUpdatedAt(updatedAt);
  if (explicit) {
    const parsedMs = Date.parse(`${explicit}T00:00:00.000Z`);
    const safeIso = Number.isFinite(parsedMs) ? new Date(parsedMs).toISOString() : new Date().toISOString();
    const isStale = Number.isFinite(parsedMs) ? Date.now() - parsedMs > SIX_MONTHS_MS : false;
    return { date: explicit, iso: safeIso, isStale };
  }
  return getFileLastModified(repoRelPath);
}

/**
 * 读取仓库内文件最近一次 Git 提交时间；若文件尚未提交，回退到文件系统修改时间。
 */
export function getFileLastModified(repoRelPath: string): FileLastModified {
  const cached = cache.get(repoRelPath);
  if (cached) return cached;

  const repoRoot = resolveRepoRoot();
  let iso = '';
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', repoRelPath], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (out) iso = out;
  } catch {
    // 忽略 git 不可用，回退到文件 mtime
  }

  if (!iso) {
    const fullPath = join(repoRoot, repoRelPath);
    if (existsSync(fullPath)) {
      iso = statSync(fullPath).mtime.toISOString();
    } else {
      iso = new Date().toISOString();
    }
  }

  const parsedMs = Date.parse(iso);
  const safeIso = Number.isFinite(parsedMs) ? new Date(parsedMs).toISOString() : new Date().toISOString();
  const date = safeIso.slice(0, 10);
  const isStale = Number.isFinite(parsedMs) ? Date.now() - parsedMs > SIX_MONTHS_MS : false;

  const result: FileLastModified = { date, iso: safeIso, isStale };
  cache.set(repoRelPath, result);
  return result;
}
