// 图片导出：直接截取页面里那套 PC 样式日历（#screenshotTarget），
// 保证导出图与网页 PC 视图完全一致（同 DOM、同样式、同格子间距与文字样式）。
window.CalendarExport = {
  libPromise: null,

  loadLib() {
    if (window.ModernScreenshot) return Promise.resolve(window.ModernScreenshot);
    if (!this.libPromise) {
      this.libPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = './vendor/modern-screenshot.js';
        script.async = true;
        script.onload = () => (window.ModernScreenshot ? resolve(window.ModernScreenshot) : reject(new Error('截图库未正确加载')));
        script.onerror = () => reject(new Error('截图库加载失败'));
        document.head.appendChild(script);
      });
    }
    return this.libPromise;
  },

  /**
   * 临时显示离屏日历供截图。
   * 必须留在文档原点 (0,0)：截图库按视口坐标裁剪，放到 -10000px 会截出空白。
   * z-index:-1 让它被 body 背景盖住，用户看不到闪烁。
   */
  showOffscreen(target) {
    target.style.cssText = [
      'display:block',
      'position:absolute',
      'top:0',
      'left:0',
      'width:800px',
      'max-width:800px',
      'margin:0',
      'padding:0',
      'z-index:-1',
      'background:#FAFAFA',
    ].join(';');
  },

  async exportAsImage(instance) {
    if (instance.mobileDetailModal) Modal.close(instance.mobileDetailModal);

    const button = instance.exportBtn;
    const originalHtml = button.innerHTML;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');

    const target = instance.screenshotTarget;
    if (!target) {
      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.innerHTML = originalHtml;
      Toast.error('导出失败：找不到导出容器');
      return;
    }
    const previousStyle = target.getAttribute('style');

    try {
      const lib = await this.loadLib();
      if (document.fonts && document.fonts.ready) await document.fonts.ready;

      // 先按当前月份重渲染（PC 样式），再显示出来测量高度
      instance.renderExportCalendar();
      this.showOffscreen(target);
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 80)));

      const width = 800;
      // scrollHeight 更大时说明有内容溢出，按较大的算，避免底部被裁掉
      const rect = target.getBoundingClientRect();
      const height = Math.ceil(Math.max(rect.height, target.scrollHeight));

      const dataUrl = await lib.domToPng(target, {
        scale: 2,
        width,
        height,
        backgroundColor: '#FAFAFA',
      });

      const year = instance.currentDate.getFullYear();
      const month = instance.currentDate.getMonth() + 1;

      instance.exportedImage.src = dataUrl;
      instance.downloadBtn.href = dataUrl;
      instance.downloadBtn.download = `${year}年${month}月光遇红黑石日历.png`;
      Modal.open(instance.exportModal);

      if (instance.isMobile) this.setupMobileViewer(instance, dataUrl, year, month);
    } catch (error) {
      console.error(error);
      Toast.error('导出失败，请稍后重试');
    } finally {
      if (previousStyle === null) target.removeAttribute('style');
      else target.setAttribute('style', previousStyle);

      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.innerHTML = originalHtml;
    }
  },

  /** 移动端把 dataURL 放进全屏查看层，避免 window.open(dataURI) 白屏 */
  setupMobileViewer(instance, dataUrl, year, month) {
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
    bigImg.alt = `${year}年${month}月红黑石日历`;
    instance.exportedImage.onclick = () => Modal.open(overlay);
  },

  async shareImage(instance) {
    const src = instance.exportedImage.src;
    if (!src) return;

    if (!navigator.share || !navigator.canShare) {
      Toast.warn('当前浏览器不支持分享，请下载图片后手动分享');
      return;
    }

    try {
      const blob = await (await fetch(src)).blob();
      const year = instance.currentDate.getFullYear();
      const month = instance.currentDate.getMonth() + 1;
      const file = new File([blob], `${year}年${month}月光遇红黑石日历.png`, { type: 'image/png' });
      if (!navigator.canShare({ files: [file] })) {
        Toast.warn('当前浏览器不支持分享图片，请手动下载');
        return;
      }
      await navigator.share({ title: '光遇红黑石日历', text: `${year}年${month}月光遇红黑石日历`, files: [file] });
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      Toast.error('分享失败，请下载图片后手动分享');
    }
  },
};
