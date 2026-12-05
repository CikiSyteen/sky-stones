// Service Worker 注册（作用域限定在 /stones/）+ 新版本提示
(function () {
  let dismissed = false;

  function hasUpdateBar() {
    return !!document.getElementById('updateBar');
  }

  function showUpdateBar(version) {
    if (hasUpdateBar() || dismissed) return;

    const bar = document.createElement('div');
    bar.id = 'updateBar';
    bar.setAttribute('role', 'status');
    bar.className = 'fixed left-1/2 -translate-x-1/2 bottom-24 md:bottom-6 z-[70] flex items-center gap-3 rounded-full bg-primary text-white pl-4 pr-2 py-2 text-sm shadow-lg';

    const text = document.createElement('span');
    text.textContent = version ? `发现新版本 ${version}` : '发现新版本';

    const reloadBtn = document.createElement('button');
    reloadBtn.type = 'button';
    reloadBtn.textContent = '刷新';
    reloadBtn.className = 'rounded-full bg-white/20 hover:bg-white/30 px-3 py-1 font-medium transition';
    reloadBtn.addEventListener('click', () => window.location.reload());

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', '关闭更新提示');
    closeBtn.className = 'rounded-full p-1 text-white/80 hover:text-white transition';
    closeBtn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-x"/></svg>';
    closeBtn.addEventListener('click', () => {
      dismissed = true;
      bar.remove();
    });

    bar.append(text, reloadBtn, closeBtn);
    document.body.appendChild(bar);
  }

  /** 对比服务端最新版本号与当前运行版本 */
  async function checkVersion() {
    try {
      const response = await fetch('./version.json', { cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      if (data && data.version && typeof APP_VERSION !== 'undefined' && data.version !== APP_VERSION) {
        showUpdateBar(data.version);
      }
    } catch {
      /* 离线或本地开发时忽略 */
    }
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).then((registration) => {
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            // 已有旧版本在控制页面时才提示，首次安装不提示
            if (worker.state === 'installed' && navigator.serviceWorker.controller) checkVersion();
          });
        });
      }).catch((error) => {
        console.warn('Service Worker 注册失败:', error);
      });
    });
  }

  window.addEventListener('load', checkVersion);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkVersion();
  });
})();
