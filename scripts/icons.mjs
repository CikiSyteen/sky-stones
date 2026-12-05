import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// Lucide 不提供品牌图标，GitHub 标记单独内置（Octicons 官方 16px 路径）
const EXTRA = {
  github: {
    viewBox: '0 0 16 16',
    fill: 'currentColor',
    inner:
      '<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>',
  },
};

async function walk(dir, out = []) {
  for (const name of await readdir(dir)) {
    const full = join(dir, name);
    const info = await stat(full);
    if (info.isDirectory()) await walk(full, out);
    else out.push(full);
  }
  return out;
}

/** 从源码里扫描实际用到的 #i-<name> 图标，避免手工维护清单导致漂移 */
export async function collectIconNames(publicDir) {
  const files = (await walk(publicDir)).filter((f) => /\.(html|js)$/.test(f));
  const names = new Set();
  for (const f of files) {
    const text = await readFile(f, 'utf8');
    for (const m of text.matchAll(/#i-([a-z0-9-]+)/g)) names.add(m[1]);
  }
  return [...names].sort();
}

export async function buildSymbol(name, lucideDir) {
  if (EXTRA[name]) {
    const e = EXTRA[name];
    return `<symbol id="i-${name}" viewBox="${e.viewBox}" fill="${e.fill}" stroke="none">${e.inner}</symbol>`;
  }
  const file = join(lucideDir, `${name}.svg`);
  if (!existsSync(file)) return null;
  const svg = await readFile(file, 'utf8');
  const open = svg.match(/<svg([^>]*)>/);
  if (!open) return null;
  const attrs = open[1];
  const pick = (key) => {
    const m = attrs.match(new RegExp(`${key}="([^"]*)"`));
    return m ? m[1] : null;
  };
  const viewBox = pick('viewBox') || '0 0 24 24';
  const inner = svg.replace(/<svg[^>]*>/, '').replace(/<\/svg>/, '').trim();
  const passthrough = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']
    .map((k) => {
      const v = pick(k);
      return v ? `${k}="${v}"` : '';
    })
    .filter(Boolean)
    .join(' ');
  return `<symbol id="i-${name}" viewBox="${viewBox}" ${passthrough}>${inner}</symbol>`;
}
