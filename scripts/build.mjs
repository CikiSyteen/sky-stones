import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { collectIconNames, buildSymbol } from './icons.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const dist = join(root, 'dist');
const lucideDir = join(root, 'node_modules', 'lucide-static', 'icons');

const time = () => new Date().toTimeString().slice(0, 8);
const log = (msg) => console.log(`[${time()}] ${msg}`);

async function tailwindBin() {
  const pkgPath = join(root, 'node_modules', '@tailwindcss', 'cli', 'package.json');
  if (!existsSync(pkgPath)) throw new Error('未安装 @tailwindcss/cli，请先执行 pnpm install');
  const pkg = JSON.parse(await readFile(pkgPath, 'utf8'));
  const bin = typeof pkg.bin === 'string' ? pkg.bin : Object.values(pkg.bin)[0];
  return join(dirname(pkgPath), bin);
}

async function walk(dir, out = []) {
  for (const name of await readdir(dir)) {
    const full = join(dir, name);
    const info = await stat(full);
    if (info.isDirectory()) await walk(full, out);
    else out.push(full);
  }
  return out;
}

async function main() {
  log('清理 dist/');
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  log('复制 public/ -> dist/');
  await cp(pub, dist, { recursive: true });

  // 把版本号注入前端与 Service Worker，保证两者永远一致
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  log(`注入版本号 v${pkg.version}`);
  for (const file of await walk(dist)) {
    if (!/\.(js|json|html|webmanifest|css)$/.test(file)) continue;
    const text = await readFile(file, 'utf8');
    if (!text.includes('__BUILD_VERSION__')) continue;
    await writeFile(file, text.split('__BUILD_VERSION__').join(pkg.version), 'utf8');
  }

  log('编译 Tailwind 样式');
  try {
    execFileSync(process.execPath, [
      await tailwindBin(),
      '--input', join(root, 'src', 'styles', 'app.css'),
      '--output', join(dist, 'assets', 'app.css'),
      '--minify',
    ], { stdio: 'pipe', cwd: root });
  } catch (error) {
    if (error.stdout) console.error(String(error.stdout));
    if (error.stderr) console.error(String(error.stderr));
    throw error;
  }

  await writeFile(join(dist, 'version.json'), JSON.stringify({ version: `v${pkg.version}` }) + '\n', 'utf8');

  log('打包 modern-screenshot');
  await mkdir(join(dist, 'stones', 'vendor'), { recursive: true });
  await build({
    entryPoints: [join(root, 'src', 'vendor', 'modern-screenshot.js')],
    outfile: join(dist, 'stones', 'vendor', 'modern-screenshot.js'),
    bundle: true,
    format: 'iife',
    globalName: 'ModernScreenshot',
    minify: true,
    target: ['es2020'],
    legalComments: 'none',
  });

  log('生成 SVG 图标 sprite');
  const names = await collectIconNames(pub);
  const symbols = [];
  const missing = [];
  for (const name of names) {
    const sym = await buildSymbol(name, lucideDir);
    if (sym) symbols.push(sym);
    else missing.push(name);
  }
  if (missing.length) console.warn('  ⚠ 缺少图标:', missing.join(', '));
  const sprite = `<svg id="icon-sprite" aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute;overflow:hidden">${symbols.join('')}</svg>`;

  // 注入到每个页面
  let injected = 0;
  for (const file of await walk(dist)) {
    if (!file.endsWith('.html')) continue;
    const html = await readFile(file, 'utf8');
    if (!html.includes('<!--@ICONS-->')) continue;
    await writeFile(file, html.replace('<!--@ICONS-->', sprite), 'utf8');
    injected += 1;
  }
  log(`图标 ${symbols.length} 个，已注入 ${injected} 个页面`);

  const size = (await walk(dist)).length;
  log(`构建完成：${size} 个文件 -> dist/`);
}

main().catch((e) => {
  console.error('构建失败:', e);
  process.exit(1);
});
