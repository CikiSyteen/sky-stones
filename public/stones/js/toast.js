// 统一的轻提示，替代散落的 alert()
window.Toast = {
  show(message, type = 'success', duration = 2000) {
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), duration);
  },
  success(message) { this.show(message, 'success'); },
  warn(message) { this.show(message, 'warn'); },
  error(message) { this.show(message, 'error'); },
};
