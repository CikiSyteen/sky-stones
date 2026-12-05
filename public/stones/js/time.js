// 北京时间工具
// 关键点：日历、倒计时、"今日" 全部按北京时间计算，
// 这样用户在国外或设备时区不是 +08:00 时也不会错位。

const CN_PARTS_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: CN_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/**
 * 返回一个 Date，其本地字段（getFullYear/getMonth/getDate/getDay/...）等于当前北京时间。
 * @param {number} extraMs 额外偏移毫秒，用于开发者模式模拟时间
 */
function nowInCN(extraMs = 0) {
  const target = new Date(Date.now() + extraMs);
  const parts = {};
  for (const { type, value } of CN_PARTS_FORMATTER.formatToParts(target)) {
    parts[type] = value;
  }
  return new Date(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second)
  );
}

/** 今天的北京日期（零点） */
function todayInCN(extraMs = 0) {
  const d = nowInCN(extraMs);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** "2026-12-06" 形式的北京日期键，用于缓存与导出命名 */
function cnDateKey(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
