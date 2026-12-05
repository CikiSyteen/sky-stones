// 弹窗通用行为：滚动锁定、aria-hidden、Esc 关闭、焦点还原与焦点环
window.Modal = {
  stack: [],

  open(el, options = {}) {
    if (!el) return;
    const { onClose } = options;
    const previouslyFocused = document.activeElement;

    el.classList.remove('hidden');
    if (el.classList.contains('detail-modal')) el.classList.add('show');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    this.stack.push({ el, previouslyFocused, onClose });

    // 焦点移入弹窗内第一个可聚焦元素
    const focusable = this.getFocusable(el);
    if (focusable.length) focusable[0].focus();
    else {
      el.setAttribute('tabindex', '-1');
      el.focus();
    }
  },

  close(el) {
    if (!el) return;
    el.classList.add('hidden');
    if (el.classList.contains('detail-modal')) el.classList.remove('show');
    el.setAttribute('aria-hidden', 'true');

    const idx = this.stack.findIndex((item) => item.el === el);
    const entry = idx >= 0 ? this.stack.splice(idx, 1)[0] : null;
    if (!this.stack.length) document.body.classList.remove('modal-open');

    if (entry) {
      if (entry.previouslyFocused && entry.previouslyFocused.focus) entry.previouslyFocused.focus();
      if (entry.onClose) entry.onClose();
    }
  },

  isOpen(el) {
    return this.stack.some((item) => item.el === el);
  },

  getFocusable(el) {
    return Array.from(
      el.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
      )
    ).filter((node) => node.offsetParent !== null || node === document.activeElement);
  },

  // 弹窗内 Tab 键循环
  trapFocus(event) {
    if (event.key !== 'Tab') return;
    const top = this.stack[this.stack.length - 1];
    if (!top) return;
    const focusable = this.getFocusable(top.el);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  },

  closeAll() {
    for (const item of [...this.stack].reverse()) this.close(item.el);
  },

  init() {
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        const top = this.stack[this.stack.length - 1];
        if (top) {
          event.preventDefault();
          this.close(top.el);
        }
        return;
      }
      this.trapFocus(event);
    });
  },
};

Modal.init();
