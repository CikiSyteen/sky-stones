// 设备时间校准：只依赖同源的 Cloudflare /cdn-cgi/trace，不再请求第三方接口
async function fetchServerTime() {
  try {
    const response = await fetch('/cdn-cgi/trace', { cache: 'no-store' });
    if (!response.ok) return null;
    const text = await response.text();
    const match = /^ts=(\d+)$/m.exec(text);
    if (!match) return null;
    return Number(match[1]) * 1000;
  } catch {
    // 本地开发没有 /cdn-cgi/trace，静默跳过
    return null;
  }
}

async function checkTimeOffset() {
  const serverTime = await fetchServerTime();
  if (!serverTime) return;

  const diffSeconds = Math.abs(Date.now() - serverTime) / 1000;
  const diffMinutes = Math.max(1, Math.round(diffSeconds / 60));

  const statusBox = document.getElementById('statusInfoBox');
  if (!statusBox) return;

  let warning = document.getElementById('timeWarning');
  const ensure = (className) => {
    if (!warning) {
      warning = document.createElement('div');
      warning.id = 'timeWarning';
      statusBox.appendChild(warning);
    }
    warning.className = className;
    return warning;
  };

  if (diffSeconds > 300) {
    ensure('text-xs text-red-600 mt-2 font-medium').textContent =
      `设备时间偏差较大（约 ${diffMinutes} 分钟），请校准后再使用`;
  } else if (diffSeconds > 30) {
    ensure('text-xs text-yellow-600 mt-2 font-medium').textContent =
      `设备时间可能有轻微偏差（约 ${diffMinutes} 分钟）`;
  } else if (warning) {
    warning.remove();
  }
}
