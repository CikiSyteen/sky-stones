/* Service Worker：作用域限定在 /stones/
 * 策略：
 *  - 导航请求      -> 网络优先，失败回落缓存的 index.html
 *  - 静态资源      -> 先给缓存，同时后台更新（stale-while-revalidate）
 *  - /cdn-cgi/*    -> 不拦截（时间校准需要实时值）
 */
const VERSION = 'v__BUILD_VERSION__';
const CACHE_NAME = `sky-stones-${VERSION}`;

const scope = self.registration.scope;
const url = (path) => new URL(path, scope).href;

const SHELL = [
  '',
  'index.html',
  'manifest.webmanifest',
  '../assets/app.css',
  '../assets/favicon.svg',
  'js/config.js',
  'js/time.js',
  'js/toast.js',
  'js/modal.js',
  'js/tooltip.js',
  'js/timeCheck.js',
  'js/statusBar.js',
  'js/calendarRender.js',
  'js/calendarExport.js',
  'js/calendarUI.js',
  'js/calendarCore.js',
  'js/calendar.js',
  'js/boot.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
].map(url);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // 单个资源 404 不应让整次安装失败
    await Promise.all(SHELL.map(async (resource) => {
      try {
        await cache.add(new Request(resource, { cache: 'reload' }));
      } catch {
        /* 忽略单个资源失败 */
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.map((name) => {
      if (name !== CACHE_NAME && name.startsWith('sky-stones-')) return caches.delete(name);
      return undefined;
    }));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;
  if (requestUrl.pathname.startsWith('/cdn-cgi/')) return;
  // 版本探测必须拿实时值，不能走缓存
  if (requestUrl.pathname.endsWith('/version.json')) return;

  // 页面导航：网络优先
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const cache = await caches.open(CACHE_NAME);
        cache.put(url('index.html'), response.clone());
        return response;
      } catch {
        const cached = await caches.match(url('index.html'));
        return cached || new Response('离线状态下暂时无法打开页面', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })());
    return;
  }

  // 其余静态资源：缓存优先 + 后台更新
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);

    const network = fetch(request).then((response) => {
      if (response && response.ok && response.type === 'basic') {
        cache.put(request, response.clone());
      }
      return response;
    }).catch(() => null);

    return cached || (await network) || new Response('', { status: 504 });
  })());
});
