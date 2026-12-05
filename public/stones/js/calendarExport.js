// 图片导出：本地懒加载 modern-screenshot，离屏克隆整月日历后渲染为 PNG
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

  buildExportMarkup(instance) {
    const year = instance.currentDate.getFullYear();
    const month = instance.currentDate.getMonth();
    const monthName = `${year}年${month + 1}月`;

    const title = `<div style="text-align:center;margin-bottom:20px">
      <div style="font-size:28px;font-weight:bold;color:#D05D5A;margin:0 0 8px 0">光遇国服红黑石日历</div>
      <div style="font-size:20px;font-weight:600;color:#333">${monthName}</div>
    </div>`;

    const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    const weekRow = `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:8px">
      ${weekdays.map((name) => `<div style="text-align:center;padding:6px 0;font-weight:500;${['周五', '周六', '周日'].includes(name) ? 'color:#D05D5A' : 'color:#4B5563'}">${name}</div>`).join('')}
    </div>`;

    const cell = (day, kind, details) => {
      const bg = kind === 'red'
        ? 'background:#D05D5A;color:#fff'
        : kind === 'black'
          ? 'background:#6B6B6B;color:#fff'
          : kind === 'muted'
            ? 'background:#F3F4F6;color:#9CA3AF'
            : 'background:#fff;border:1px solid #E5E7EB;color:#1F2937';
      const tag = kind === 'red' || kind === 'black'
        ? `<span style="font-size:11px;background:rgba(255,255,255,.25);padding:2px 6px;border-radius:12px">${kind === 'red' ? '红石' : '黑石'}</span>`
        : '';
      return `<div class="export-cell" style="${bg}">
        <div style="font-size:18px;font-weight:bold;display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap">
          <span>${day}</span>${tag}
        </div>
        ${details}
      </div>`;
    };

    const detailsFor = (date, labels) => {
      const map = instance.getMap(labels.day);
      const area = instance.getArea(map, date.getDay());
      const slots = instance.getTimeSlots(date);
      return `<div style="font-size:12px;margin-top:6px;line-height:1.4">${map}·${area}<br>${slots.join('<br>')}</div>`;
    };

    const firstDay = new Date(year, month, 1).getDay();
    const firstDayAdjusted = firstDay === 0 ? 6 : firstDay - 1;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    let cells = '';

    for (let i = 0; i < firstDayAdjusted; i++) {
      const day = daysInPrevMonth - firstDayAdjusted + i + 1;
      const date = new Date(year, month - 1, day);
      const hasStone = instance.hasRedStone(date) || instance.hasBlackStone(date);
      cells += cell(day, 'muted', hasStone ? detailsFor(date, { day }) : '');
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const hasRed = instance.hasRedStone(date);
      const hasBlack = instance.hasBlackStone(date);
      const kind = hasRed ? 'red' : hasBlack ? 'black' : 'plain';
      cells += cell(d, kind, hasRed || hasBlack ? detailsFor(date, { day: d }) : '');
    }

    const nextMonthDays = 42 - (firstDayAdjusted + daysInMonth);
    for (let i = 1; i <= nextMonthDays; i++) {
      const date = new Date(year, month + 1, i);
      const hasStone = instance.hasRedStone(date) || instance.hasBlackStone(date);
      cells += cell(i, 'muted', hasStone ? detailsFor(date, { day: i }) : '');
    }

    return title + weekRow + `<div class="export-grid">${cells}</div>`;
  },

  async exportAsImage(instance) {
    if (instance.mobileDetailModal) Modal.close(instance.mobileDetailModal);

    const originalHtml = instance.exportBtn.innerHTML;
    instance.exportBtn.disabled = true;
    instance.exportBtn.setAttribute('aria-busy', 'true');

    let cloneContainer = null;
    try {
      const lib = await this.loadLib();
      if (document.fonts && document.fonts.ready) await document.fonts.ready;

      cloneContainer = document.createElement('div');
      cloneContainer.className = 'export-canvas';
      cloneContainer.setAttribute('aria-hidden', 'true');
      cloneContainer.innerHTML = this.buildExportMarkup(instance);
      document.body.appendChild(cloneContainer);

      // 等一帧确保布局完成
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 60)));

      const height = cloneContainer.offsetHeight;
      const dataUrl = await lib.domToPng(cloneContainer, {
        scale: 2,
        width: 800,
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
      if (cloneContainer) cloneContainer.remove();
      instance.exportBtn.disabled = false;
      instance.exportBtn.removeAttribute('aria-busy');
      instance.exportBtn.innerHTML = originalHtml;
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
