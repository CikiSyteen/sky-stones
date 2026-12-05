/**
 * 图片导出模块
 *
 * 与具体业务解耦，任何项目都可以这样用：
 *   const { dataUrl } = await CalendarExport.capture(document.getElementById('myNode'), {
 *     width: 800, scale: 2, backgroundColor: '#fff',
 *   });
 * 只依赖一个同源的截图库（默认 ./vendor/modern-screenshot.js），
 * 该库由项目构建时打包，见 scripts/build.mjs。
 */
window.CalendarExport = {
  config: (typeof EXPORT_CONFIG !== 'undefined' ? EXPORT_CONFIG : {}),
  libPromise: null,
  libResolvedPath: null,

  /** 合并默认配置 / 全局配置 / 单次覆盖 */
  resolveConfig(overrides) {
    const base = {
      targetId: 'screenshotTarget',
      width: 800,
      scale: 2,
      backgroundColor: '#FAFAFA',
      vendorPath: './vendor/modern-screenshot.js',
      fileName: null,
    };
    return Object.assign({}, base, this.config || {}, overrides || {});
  },

  /** 懒加载截图库，同一路径只加载一次 */
  loadLib(vendorPath) {
    const src = vendorPath || './vendor/modern-screenshot.js';
    if (window.ModernScreenshot) return Promise.resolve(window.ModernScreenshot);
    if (this.libPromise && this.libResolvedPath === src) return this.libPromise;

    this.libResolvedPath = src;
    this.libPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => (window.ModernScreenshot
        ? resolve(window.ModernScreenshot)
        : reject(new Error('截图库未正确加载')));
      script.onerror = () => reject(new Error('截图库加载失败: ' + src));
      document.head.appendChild(script);
    });
    return this.libPromise;
  },

  /**
   * 把元素临时显示在文档原点供截图。
   * 必须留在 (0,0)：截图库按视口坐标裁剪，放到视口外会截出空白。
   * 外层容器是零高度 + overflow:hidden，所以用户看不到它。
   */
  showOffscreen(target, cfg) {
    target.style.cssText = [
      'display:block',
      'position:absolute',
      'top:0',
      'left:0',
      'width:' + cfg.width + 'px',
      'max-width:' + cfg.width + 'px',
      'margin:0',
      'padding:0',
      'z-index:-1',
      'background:' + cfg.backgroundColor,
    ].join(';');
  },

  /**
   * 通用截图：传入任意元素，返回 { dataUrl, width, height, scale }
   */
  async capture(target, overrides) {
    const cfg = this.resolveConfig(overrides);
    if (!target) throw new Error('capture 需要传入要截图的元素');

    const lib = await this.loadLib(cfg.vendorPath);
    if (document.fonts && document.fonts.ready) await document.fonts.ready;

    const previousStyle = target.getAttribute('style');
    this.showOffscreen(target, cfg);

    try {
      // 等一帧，让布局与字体稳定
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 80)));

      const rect = target.getBoundingClientRect();
      const height = Math.ceil(Math.max(rect.height, target.scrollHeight));

      const dataUrl = await lib.domToPng(target, {
        scale: cfg.scale,
        width: cfg.width,
        height,
        backgroundColor: cfg.backgroundColor,
      });

      return { dataUrl, width: cfg.width, height, scale: cfg.scale };
    } finally {
      if (previousStyle === null) target.removeAttribute('style');
      else target.setAttribute('style', previousStyle);
    }
  },

  buildFileName(instance) {
    const cfg = this.resolveConfig();
    if (typeof cfg.fileName === 'function') return cfg.fileName(instance);
    return 'calendar.png';
  },

  /**
   * dataURL 直接解成 Blob。
   * 不能用 fetch(dataURL)：会被 CSP 的 connect-src 'self' 拦下。
   */
  dataUrlToBlob(dataUrl) {
    const parts = String(dataUrl).split(',');
    const meta = parts[0] || '';
    const base64 = parts[1] || '';
    const mimeMatch = /data:([^;]+)/.exec(meta);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  },

  // ---------- 以下为本站页面的对接逻辑 ----------

  async exportAsImage(instance) {
    if (instance.mobileDetailModal) Modal.close(instance.mobileDetailModal);

    const button = instance.exportBtn;
    const originalHtml = button ? button.innerHTML : '';
    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
    }

    const target = instance.screenshotTarget
      || document.getElementById(this.resolveConfig().targetId);

    try {
      if (!target) throw new Error('找不到导出容器');

      // 先按当前月份重渲染（PC 样式），再交给 capture()
      if (typeof instance.renderExportCalendar === 'function') instance.renderExportCalendar();

      const { dataUrl } = await this.capture(target);

      instance.exportedImage.src = dataUrl;
      instance.downloadBtn.href = dataUrl;
      instance.downloadBtn.download = this.buildFileName(instance);
      Modal.open(instance.exportModal);

      if (instance.isMobile) this.setupMobileViewer(instance, dataUrl);
    } catch (error) {
      console.error(error);
      Toast.error('导出失败，请稍后重试');
    } finally {
      if (button) {
        button.disabled = false;
        button.removeAttribute('aria-busy');
        button.innerHTML = originalHtml;
      }
    }
  },

  /** 移动端全屏查看，避免 window.open(dataURI) 白屏 */
  setupMobileViewer(instance, dataUrl) {
    instance.exportedImage.style.maxWidth = '100%';
    instance.exportedImage.style.height = 'auto';
    instance.exportedImage.style.cursor = 'zoom-in';

    if (!instance._exportImgViewer) {
      const overlay = document.createElement('div');
      overlay.className = 'fixed inset-0 bg-black/90 hidden items-center justify-center z-[60] cursor-zoom-out';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', '查看导出图片');

      const bigImg = document.createElement('img');
      bigImg.className = 'max-w-full max-h-full object-contain';
      bigImg.alt = '导出图片大图';
      overlay.appendChild(bigImg);
      overlay.addEventListener('click', () => Modal.close(overlay));
      document.body.appendChild(overlay);

      instance._exportImgViewer = { overlay, bigImg };
    }

    const { overlay, bigImg } = instance._exportImgViewer;
    bigImg.src = dataUrl;
    bigImg.alt = this.buildFileName(instance).replace(/\.png$/i, '');
    instance.exportedImage.onclick = () => Modal.open(overlay);
  },

  /** 不支持分享时的兜底：直接下载 */
  fallbackDownload(instance) {
    if (instance.downloadBtn && instance.downloadBtn.href) instance.downloadBtn.click();
  },

  async shareImage(instance) {
    const src = instance.exportedImage.src;
    if (!src || !src.startsWith('data:')) return;

    const fileName = this.buildFileName(instance);

    if (!navigator.share) {
      Toast.warn('当前浏览器不支持分享，已改为下载图片');
      this.fallbackDownload(instance);
      return;
    }

    try {
      const blob = this.dataUrlToBlob(src);
      const file = new File([blob], fileName, { type: 'image/png' });

      if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) {
        Toast.warn('当前浏览器不支持分享图片，已改为下载');
        this.fallbackDownload(instance);
        return;
      }

      await navigator.share({
        title: SITE.name,
        text: fileName.replace(/\.png$/i, ''),
        files: [file],
      });
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      console.error('分享失败:', error);
      Toast.error('系统分享不可用，已改为下载图片');
      this.fallbackDownload(instance);
    }
  },
};
