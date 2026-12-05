class SkyStoneCalendar {
  constructor() {
    this.timeOffsetMs = 0;
    this.devMode = false;

    this.today = todayInCN();
    this.currentDate = new Date(this.today.getFullYear(), this.today.getMonth(), 1);
    this.isMobile = window.innerWidth <= 640;

    this.stoneConfig = STONE_CONFIG;
    this.calendarGrid = document.getElementById('calendarGrid');
    this.exportCalendarGrid = document.getElementById('exportCalendarGrid');
    this.currentMonthEl = document.getElementById('currentMonth');
    this.exportMonthEl = document.getElementById('exportMonth');
    this.prevMonthBtn = document.getElementById('prevMonth');
    this.nextMonthBtn = document.getElementById('nextMonth');
    this.todayBtn = document.getElementById('todayBtn');
    this.toggleTodayBtn = document.getElementById('toggleTodayBtn');
    this.exportBtn = document.getElementById('exportBtn');
    this.exportModal = document.getElementById('exportModal');
    this.exportedImage = document.getElementById('exportedImage');
    this.downloadBtn = document.getElementById('downloadBtn');
    this.closeModal = document.getElementById('closeModal');
    this.shareBtn = document.getElementById('shareBtn');
    this.mobileDetailModal = document.getElementById('mobileDetailModal');
    this.closeDetailModal = document.getElementById('closeDetailModal');
    this.closeDetailBtn = document.getElementById('closeDetailBtn');
    this.modalTitle = document.getElementById('modalTitle');
    this.modalStoneType = document.getElementById('modalStoneType');
    this.modalArea = document.getElementById('modalArea');
    this.modalTimeSlots = document.getElementById('modalTimeSlots');
    // 导出用的离屏 PC 样式日历容器
    this.screenshotTarget = document.getElementById('screenshotTarget');
    this.achievementEgg = document.getElementById('achievementEgg');
    this.eggTriggered = false;
    this.showTodayElements = true;

    this.statusBar = new StatusBarManager(
      this.stoneConfig,
      (day) => this.getMap(day),
      (map, dow) => this.getArea(map, dow),
      (date) => this.getTimeSlots(date)
    );

    this.updateButtonVisibility();
    CalendarUI.bindEvents(this);

    const copyBtn = document.getElementById('copyBtn');
    if (copyBtn) copyBtn.addEventListener('click', () => this.copyTodayInfo());

    this.renderCalendar();
    this.renderExportCalendar();
    this.refreshStatus();

    this.statusUpdateInterval = null;
    this.startStatusScheduler();
    setTimeout(() => checkTimeOffset(), 100);
  }

  /** 当前时刻（北京时间；开发者模式下带偏移） */
  get now() {
    return nowInCN(this.devMode ? this.timeOffsetMs : 0);
  }

  startStatusScheduler() {
    if (this.statusUpdateInterval) clearInterval(this.statusUpdateInterval);
    this.refreshStatus();
    this.statusUpdateInterval = setInterval(() => this.refreshStatus(), 500);
  }

  refreshStatus() {
    const now = this.now;

    // 页面长时间开着跨过零点时，自动刷新"今日"标记
    const todayNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!this.isSameDay(todayNow, this.today)) {
      this.today = todayNow;
      this.renderCalendar();
      this.renderExportCalendar();
    }

    this.statusBar.update(now, this.hasRedStone(todayNow), this.hasBlackStone(todayNow));
  }

  changeMonth(step) {
    this.calendarGrid.classList.add('calendar-exit');
    setTimeout(() => {
      this.currentDate.setMonth(this.currentDate.getMonth() + step);
      this.checkEggTrigger();
      this.renderCalendar();
      this.renderExportCalendar();
      setTimeout(() => this.calendarGrid.classList.remove('calendar-exit'), 50);
    }, 300);
  }

  checkEggTrigger() {
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    if (year === 2019 && month === 5 && !this.eggTriggered) {
      this.triggerAchievementEgg();
      this.eggTriggered = true;
    }
  }

  triggerAchievementEgg() {
    if (!this.achievementEgg) return;
    this.achievementEgg.classList.add('show');
    setTimeout(() => {
      this.achievementEgg.classList.remove('show');
      setTimeout(() => { this.eggTriggered = false; }, 1000);
    }, 5000);
  }

  toggleTodayElements() {
    this.showTodayElements = !this.showTodayElements;
    this.updateButtonVisibility();
    this.renderCalendar();
  }

  updateButtonVisibility() {
    const copyBtn = document.getElementById('copyBtn');
    const infoBtn = document.getElementById('infoBtn');
    const exportBtnIcon = document.getElementById('exportBtn');
    const show = this.showTodayElements;

    if (this.todayBtn) this.todayBtn.style.display = show ? '' : 'none';
    if (exportBtnIcon) exportBtnIcon.style.display = show ? 'flex' : 'none';
    if (copyBtn) copyBtn.style.display = show ? 'flex' : 'none';
    if (infoBtn) infoBtn.style.display = show ? 'flex' : 'none';

    if (this.toggleTodayBtn) {
      // 注意：图标 id 必须写成字面量，构建期才能扫描进 sprite
      this.toggleTodayBtn.innerHTML = show
        ? '<svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>'
        : '<svg class="icon" aria-hidden="true"><use href="#i-eye-off"/></svg>';
      this.toggleTodayBtn.setAttribute('aria-pressed', String(!show));
      this.toggleTodayBtn.setAttribute('aria-label', show ? '隐藏工具栏与今日标记' : '显示工具栏与今日标记');
    }
  }

  goToToday() {
    this.calendarGrid.classList.add('calendar-exit');
    setTimeout(() => {
      const now = this.now;
      this.currentDate = new Date(now.getFullYear(), now.getMonth(), 1);
      this.renderCalendar();
      this.renderExportCalendar();
      setTimeout(() => this.calendarGrid.classList.remove('calendar-exit'), 50);
    }, 300);
  }

  renderCalendar() { CalendarRenderer.renderCalendar(this, 'calendarGrid', false); }
  renderExportCalendar() { CalendarRenderer.renderCalendar(this, 'exportCalendarGrid', true); }

  addTouchEvents() {
    let startX = 0;
    let startY = 0;
    let touchMoved = false;
    const calendarEl = this.calendarGrid.parentElement;

    calendarEl.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      touchMoved = false;
    }, { passive: true });

    calendarEl.addEventListener('touchmove', (e) => {
      if (!startX) return;
      const diffX = e.touches[0].clientX - startX;
      const diffY = e.touches[0].clientY - startY;
      // 只有水平滑动明显大于垂直滑动时，才认为是切换月份意图
      if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 15) {
        if (e.cancelable) e.preventDefault();
        touchMoved = true;
      }
    }, { passive: false });

    calendarEl.addEventListener('touchend', (e) => {
      if (!startX || !touchMoved) {
        startX = 0;
        startY = 0;
        return;
      }
      const diffX = e.changedTouches[0].clientX - startX;
      if (diffX > 50) this.changeMonth(-1);
      else if (diffX < -50) this.changeMonth(1);
      startX = 0;
      startY = 0;
    });
  }

  buildTodayInfoText() {
    const now = this.now;
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const hasRed = this.hasRedStone(now);
    const type = hasRed ? '红石' : '黑石';
    const dayOfWeek = now.getDay();
    const map = this.getMap(day);
    const area = this.getArea(map, dayOfWeek);
    const time = this.getTimeSlots(now).join('\n');
    return `${month}月${day}日红黑石信息\n----------------------\n类型：${type}\n地点：${map}·${area}\n时间：${time}\n----------------------\nBy ${SITE.name}\n${SITE.url}`;
  }

  async copyTodayInfo() {
    const now = this.now;
    if (!this.hasRedStone(now) && !this.hasBlackStone(now)) {
      Toast.warn('今日无红黑石');
      return;
    }
    try {
      await navigator.clipboard.writeText(this.buildTodayInfoText());
      Toast.success('今日信息已复制到剪贴板！');
    } catch {
      Toast.error('复制失败，请手动复制');
    }
  }

  // ---------- 数据方法 ----------
  hasRedStone(date) {
    const day = date.getDate();
    const dayOfWeek = date.getDay();
    const cfg = this.stoneConfig;
    if (day <= cfg.halfMonthBoundary) return cfg.redStoneDays.firstHalf.includes(dayOfWeek);
    return cfg.redStoneDays.secondHalf.includes(dayOfWeek);
  }

  hasBlackStone(date) {
    const day = date.getDate();
    const dayOfWeek = date.getDay();
    const cfg = this.stoneConfig;
    if (this.isCrossMonthHalf(date)) return false;
    if (day <= cfg.halfMonthBoundary) return cfg.blackStoneDays.firstHalf.includes(dayOfWeek);
    return cfg.blackStoneDays.secondHalf.includes(dayOfWeek);
  }

  /**
   * 仅在"跨月"时取消：周二与周三分属不同月份（如 12月31日周二 / 1月1日周三）。
   * 同一月份内的 15/16 分界（如 15号周二、16号周三）各自独立成立，不取消。
   */
  isCrossMonthHalf(date) {
    const day = date.getDate();
    const dayOfWeek = date.getDay();
    const month = date.getMonth();
    const year = date.getFullYear();
    if (dayOfWeek === 2) {
      const wednesday = new Date(year, month, day + 1);
      return wednesday.getMonth() !== month;
    }
    if (dayOfWeek === 3) {
      const tuesday = new Date(year, month, day - 1);
      return tuesday.getMonth() !== month;
    }
    return false;
  }

  /**
   * 取某天的全部场次。
   * 新规则里场次数与日期有关（上半月周六 / 下半月周五 / 每周日各多一场），
   * 因此必须传日期而不是星期几；返回按时间先后排序。
   */
  getTimeSlots(date) {
    const dayOfWeek = typeof date === 'number' ? date : date.getDay();
    const base = this.stoneConfig.timeSlots[dayOfWeek] || [];
    if (typeof date === 'number') return [...base];

    const extras = this.stoneConfig.extraSlots
      .filter((extra) => extra.match(date))
      .map((extra) => extra.slot);

    return [...base, ...extras].sort((a, b) => slotStartMinutes(a) - slotStartMinutes(b));
  }
  getMap(day) { return this.stoneConfig.maps[day % 5]; }
  getArea(map, dayOfWeek) { return this.stoneConfig.areas[map][dayOfWeek] || ''; }

  isSameDay(date1, date2) {
    return date1.getFullYear() === date2.getFullYear()
      && date1.getMonth() === date2.getMonth()
      && date1.getDate() === date2.getDate();
  }

  showMobileDetailModal(date, hasRed, hasBlack) { CalendarUI.showMobileDetailModal(this, date, hasRed, hasBlack); }
  closeMobileDetailModal() { CalendarUI.closeMobileDetailModal(this); }
  copyModalInfo() { CalendarUI.copyModalInfo(this); }
}
