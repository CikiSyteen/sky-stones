window.CalendarUI = {
  bindEvents(instance) {
    const $ = (id) => document.getElementById(id);

    const infoModal = $('infoModal');
    const exportModal = instance.exportModal;
    const internationalModal = $('internationalModal');

    instance.prevMonthBtn.addEventListener('click', () => instance.changeMonth(-1));
    instance.nextMonthBtn.addEventListener('click', () => instance.changeMonth(1));
    instance.todayBtn.addEventListener('click', () => instance.goToToday());
    instance.toggleTodayBtn.addEventListener('click', () => instance.toggleTodayElements());
    instance.exportBtn.addEventListener('click', () => CalendarExport.exportAsImage(instance));
    instance.shareBtn.addEventListener('click', () => CalendarExport.shareImage(instance));
    instance.closeModal.addEventListener('click', () => Modal.close(exportModal));

    // ---- 说明弹窗 ----
    const restoreToolbar = () => {
      instance.showTodayElements = true;
      instance.updateButtonVisibility();
    };

    $('infoBtn').addEventListener('click', () => {
      // 无论用关闭按钮、点遮罩还是 Esc 关闭，都在这里统一恢复工具栏
      Modal.open(infoModal, { onClose: restoreToolbar });
      instance.showTodayElements = false;
      instance.updateButtonVisibility();
    });
    $('closeInfoModal').addEventListener('click', () => Modal.close(infoModal));
    infoModal.addEventListener('click', (event) => {
      if (event.target === infoModal) Modal.close(infoModal);
    });

    // ---- 标签页 ----
    // 从 DOM 推导标签与面板，新增标签页无需改 JS
    const tabs = Array.from(infoModal.querySelectorAll('.tab-btn'));
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

    const activateTab = (index) => {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.classList.toggle('border-primary', active);
        tab.classList.toggle('text-primary', active);
        tab.classList.toggle('active', active);
        tab.classList.toggle('border-transparent', !active);
        tab.classList.toggle('text-gray-500', !active);
        tab.setAttribute('aria-selected', String(active));
        tab.setAttribute('tabindex', active ? '0' : '-1');
        panels[i].classList.toggle('hidden', !active);
      });
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(index));
      tab.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const next = event.key === 'ArrowRight'
          ? (index + 1) % tabs.length
          : (index - 1 + tabs.length) % tabs.length;
        activateTab(next);
        tabs[next].focus();
      });
    });
    activateTab(0);

    // ---- 开发者时间面板 ----
    const devModeToggle = $('devModeToggle');
    const devModePanel = $('devModePanel');
    const devDateTime = $('devDateTime');
    const applyDevTime = $('applyDevTime');
    const resetDevTime = $('resetDevTime');

    const resetDev = () => {
      instance.devMode = false;
      instance.timeOffsetMs = 0;
      if (devDateTime) devDateTime.value = '';
      instance.refreshStatus();
    };

    if (devModeToggle) {
      devModeToggle.addEventListener('change', (event) => {
        if (event.target.checked) {
          devModePanel.classList.remove('hidden');
          devDateTime.focus();
        } else {
          devModePanel.classList.add('hidden');
          resetDev();
        }
      });
    }

    applyDevTime.addEventListener('click', () => {
      if (!devDateTime.value) {
        Toast.warn('请选择一个有效的时间');
        return;
      }
      // datetime-local 视为北京时间
      const picked = new Date(devDateTime.value);
      if (Number.isNaN(picked.getTime())) {
        Toast.error('时间格式无法识别');
        return;
      }
      instance.devMode = true;
      instance.timeOffsetMs = picked.getTime() - Date.now();
      instance.refreshStatus();
      Toast.success('已切换到测试时间');
    });

    resetDevTime.addEventListener('click', () => {
      resetDev();
      Toast.success('已恢复真实时间');
    });

    // ---- 移动端详情 ----
    if (instance.mobileDetailModal) {
      instance.closeDetailModal.addEventListener('click', () => instance.closeMobileDetailModal());
      instance.closeDetailBtn.addEventListener('click', () => instance.closeMobileDetailModal());
      instance.mobileDetailModal.addEventListener('click', (event) => {
        if (event.target === instance.mobileDetailModal) instance.closeMobileDetailModal();
      });
      $('modalCopyBtn').addEventListener('click', () => instance.copyModalInfo());
    }

    instance.addTouchEvents();

    // ---- 窗口尺寸变化 ----
    window.addEventListener('resize', () => {
      const wasMobile = instance.isMobile;
      instance.isMobile = window.innerWidth <= 640;
      if (wasMobile !== instance.isMobile) {
        CalendarRenderer.renderCalendar(instance, 'calendarGrid');
        if (instance.mobileDetailModal) Modal.close(instance.mobileDetailModal);
      }
    });

    // 国际服跳转
    const internationalLinkBtn = $('internationalLinkBtn');
    if (internationalLinkBtn && internationalModal) {
      internationalLinkBtn.addEventListener('click', () => Modal.open(internationalModal));
      $('cancelInternational').addEventListener('click', () => Modal.close(internationalModal));
      $('continueToInternational').addEventListener('click', () => {
        window.open('https://sky-shards.pages.dev/zh', '_blank', 'noopener');
        Modal.close(internationalModal);
      });
      internationalModal.addEventListener('click', (event) => {
        if (event.target === internationalModal) Modal.close(internationalModal);
      });
    }
  },

  showMobileDetailModal(instance, date, hasRed, hasBlack) {
    if (!instance.isMobile) return;
    instance.modalTitle.textContent = `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;

    const stoneType = hasRed ? '红石' : '黑石';
    instance.modalStoneType.textContent = stoneType;
    instance.modalStoneType.className = hasRed
      ? 'text-2xl font-bold mb-3 text-primary'
      : 'text-2xl font-bold mb-3 text-blackstone';

    const map = instance.getMap(date.getDate());
    const area = instance.getArea(map, date.getDay());
    instance.modalArea.textContent = `${map}·${area}`;

    instance.modalTimeSlots.innerHTML = '';
    for (const time of instance.getTimeSlots(date)) {
      const li = document.createElement('li');
      li.textContent = time;
      instance.modalTimeSlots.appendChild(li);
    }

    Modal.open(instance.mobileDetailModal);
  },

  closeMobileDetailModal(instance) {
    Modal.close(instance.mobileDetailModal);
  },

  async copyModalInfo(instance) {
    const title = instance.modalTitle.textContent;
    const match = title.match(/(\d+)年(\d+)月(\d+)日/);
    if (!match) return;

    const [, , month, day] = match;
    const type = instance.modalStoneType.textContent;
    const area = instance.modalArea.textContent;
    const timeSlots = Array.from(instance.modalTimeSlots.querySelectorAll('li'))
      .map((li) => li.textContent)
      .join('\n');

    const text = `${month}月${day}日红黑石信息\n----------------------\n类型：${type}\n地点：${area}\n时间：${timeSlots}\n----------------------\nBy ${SITE.name}\n${SITE.url}`;

    try {
      await navigator.clipboard.writeText(text);
      Toast.success('信息已复制到剪贴板！');
    } catch {
      Toast.error('复制失败，请手动复制');
    }
  },
};
