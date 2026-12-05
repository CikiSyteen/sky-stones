document.addEventListener('DOMContentLoaded', () => {
  window.calendarInstance = new SkyStoneCalendar();

  const currentYearElement = document.getElementById('currentYear');
  if (currentYearElement) currentYearElement.textContent = String(nowInCN().getFullYear());

  const aboutVersionElement = document.getElementById('aboutVersion');
  if (aboutVersionElement) aboutVersionElement.textContent = APP_VERSION;

  const versionElement = document.getElementById('appVersion');
  if (versionElement) versionElement.textContent = APP_VERSION;

  document.title = `${SITE.name} ${APP_VERSION}`;
});
