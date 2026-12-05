// 日历渲染
window.CalendarRenderer = {
  createDayElement(instance, day, isCurrentMonth, isToday, date, forcePcStyle = false) {
    const dayEl = document.createElement('div');
    const dayOfWeek = date.getDay();
    const hasRed = instance.hasRedStone(date);
    const hasBlack = instance.hasBlackStone(date);

    const useMobile = !forcePcStyle && instance.isMobile;

    if (useMobile) {
      dayEl.className = 'mobile-day-cell rounded-md relative';
      if (isCurrentMonth && (hasRed || hasBlack)) dayEl.classList.add('hover:opacity-90');
    } else {
      dayEl.className = 'pc-day-cell rounded-md calendar-day-hover relative';
    }

    if (!isCurrentMonth) {
      dayEl.classList.add('text-gray-400', 'bg-neutral');
    } else if (hasRed) {
      dayEl.classList.add('redstone-bg');
    } else if (hasBlack) {
      dayEl.classList.add('blackstone-bg');
    } else {
      dayEl.classList.add('text-gray-800', 'bg-white');
    }

    const showBadge = instance.showTodayElements && isToday;

    if (useMobile) {
      this.createMobileDayContent(dayEl, day, hasRed, hasBlack, showBadge);
      if (isCurrentMonth && (hasRed || hasBlack)) {
        const map = instance.getMap(day);
        const area = instance.getArea(map, dayOfWeek);
        dayEl.setAttribute('role', 'button');
        dayEl.setAttribute('tabindex', '0');
        dayEl.setAttribute('aria-label',
          `${date.getMonth() + 1}月${day}日，${hasRed ? '红石' : '黑石'}，${map}·${area}，点击查看详情`);
        dayEl.addEventListener('click', () => instance.showMobileDetailModal(date, hasRed, hasBlack));
        dayEl.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            instance.showMobileDetailModal(date, hasRed, hasBlack);
          }
        });
      }
    } else {
      this.createPcDayContent(dayEl, day, date, hasRed, hasBlack, dayOfWeek, instance);
      // 桌面端角标贴右上
      if (showBadge) {
        const todayBadge = document.createElement('div');
        todayBadge.className = 'today-badge';
        todayBadge.textContent = '今日';
        dayEl.appendChild(todayBadge);
      }
    }

    if (showBadge) {
      dayEl.classList.add('is-today');
      dayEl.setAttribute('aria-current', 'date');
    }

    return dayEl;
  },

  createMobileDayContent(dayEl, day, hasRed, hasBlack, showBadge = false) {
    // 日期单独一行，角标叠在这一行里：只盖住数字，不碰下面的红石/黑石标签
    const dateLine = document.createElement('div');
    dateLine.className = 'mobile-date-line';

    const dateNum = document.createElement('div');
    dateNum.className = 'mobile-date-num';
    dateNum.textContent = day;
    dateLine.appendChild(dateNum);

    if (showBadge) {
      const todayBadge = document.createElement('div');
      todayBadge.className = 'today-badge';
      todayBadge.textContent = '今日';
      dateLine.appendChild(todayBadge);
    }

    dayEl.appendChild(dateLine);
    if (hasRed || hasBlack) {
      const typeTag = document.createElement('div');
      typeTag.className = 'mobile-stone-type';
      typeTag.textContent = hasRed ? '红石' : '黑石';
      dayEl.appendChild(typeTag);
    }
  },

  createPcDayContent(dayEl, day, date, hasRed, hasBlack, dayOfWeek, instance) {
    const contentContainer = document.createElement('div');
    contentContainer.className = 'content-container';

    const headerRow = document.createElement('div');
    headerRow.className = 'flex items-center header-row justify-center';

    const dateNum = document.createElement('div');
    dateNum.className = 'text-lg font-semibold date-num';
    dateNum.textContent = day;
    headerRow.appendChild(dateNum);

    if (hasRed || hasBlack) {
      const typeTag = document.createElement('div');
      typeTag.className = 'stone-type';
      typeTag.textContent = hasRed ? '红石' : '黑石';
      headerRow.appendChild(typeTag);
    }
    contentContainer.appendChild(headerRow);

    if (hasRed || hasBlack) {
      const map = instance.getMap(day);
      const area = instance.getArea(map, dayOfWeek);

      const areaEl = document.createElement('div');
      areaEl.className = 'stone-area';
      areaEl.textContent = `${map}·${area}`;
      contentContainer.appendChild(areaEl);

      const timesContainer = document.createElement('div');
      timesContainer.className = 'stone-time';
      for (const time of instance.getTimeSlots(date)) {
        const timeEl = document.createElement('div');
        timeEl.textContent = time;
        timesContainer.appendChild(timeEl);
      }
      contentContainer.appendChild(timesContainer);
    }

    dayEl.appendChild(contentContainer);
  },

  renderCalendar(instance, targetGridId, isExport = false) {
    const year = instance.currentDate.getFullYear();
    const month = instance.currentDate.getMonth();

    if (!isExport) {
      instance.currentMonthEl.textContent = `${year}年${month + 1}月`;
      instance.calendarGrid.innerHTML = '';
    } else {
      instance.exportMonthEl.textContent = `${year}年${month + 1}月`;
      instance.exportCalendarGrid.innerHTML = '';
      // 导出海报标题栏拆成「年 + 月份色块」
      const yearEl = document.getElementById('exportYear');
      const monthNumEl = document.getElementById('exportMonthNum');
      if (yearEl) yearEl.textContent = `${year}年`;
      if (monthNumEl) monthNumEl.textContent = String(month + 1);
    }

    const firstDay = new Date(year, month, 1).getDay();
    const firstDayAdjusted = firstDay === 0 ? 6 : firstDay - 1;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const container = isExport ? instance.exportCalendarGrid : instance.calendarGrid;
    const forcePcStyle = isExport;

    const append = (day, isCurrentMonth, date) => {
      const isToday = instance.isSameDay(date, instance.today);
      container.appendChild(
        this.createDayElement(instance, day, isCurrentMonth, isToday, date, forcePcStyle)
      );
    };

    for (let i = 0; i < firstDayAdjusted; i++) {
      const day = daysInPrevMonth - firstDayAdjusted + i + 1;
      append(day, false, new Date(year, month - 1, day));
    }
    for (let d = 1; d <= daysInMonth; d++) {
      append(d, true, new Date(year, month, d));
    }
    const totalDays = firstDayAdjusted + daysInMonth;
    for (let i = 1; i <= 42 - totalDays; i++) {
      append(i, false, new Date(year, month + 1, i));
    }
  },
};
