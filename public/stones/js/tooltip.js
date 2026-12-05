// 轻量提示气泡：由 [data-tooltip] 触发，替代内联 onclick
(function () {
  let tooltipEl = null;
  let hideTimer = null;

  function ensureTooltip() {
    if (tooltipEl) return tooltipEl;
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'statusTooltip';
    tooltipEl.className = 'fixed bg-black/80 text-white text-xs px-2 py-1 rounded pointer-events-none z-50 max-w-[240px]';
    tooltipEl.setAttribute('role', 'tooltip');
    tooltipEl.style.display = 'none';
    document.body.appendChild(tooltipEl);
    return tooltipEl;
  }

  function show(trigger) {
    const text = trigger.getAttribute('data-tooltip');
    if (!text) return;
    const el = ensureTooltip();
    el.textContent = text;
    el.style.display = 'block';

    const rect = trigger.getBoundingClientRect();
    const width = el.offsetWidth;
    const height = el.offsetHeight;

    let left = rect.left + rect.width / 2 - width / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

    let top = rect.top - height - 8;
    if (top < 8) top = rect.bottom + 8;

    el.style.left = `${left}px`;
    el.style.top = `${top}px`;

    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { el.style.display = 'none'; }, 3000);
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-tooltip]');
    if (trigger) {
      event.preventDefault();
      show(trigger);
    }
  });

  // 键盘用户：聚焦后也能看到提示
  document.addEventListener('focusin', (event) => {
    const trigger = event.target.closest && event.target.closest('[data-tooltip]');
    if (trigger) show(trigger);
  });
})();
