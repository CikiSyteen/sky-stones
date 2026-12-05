// Service Worker 注册（作用域限定在当前目录 /stones/）
(function () {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((error) => {
      console.warn('Service Worker 注册失败:', error);
    });
  });
})();
