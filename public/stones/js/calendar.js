document.addEventListener('DOMContentLoaded', () => {
  window.calendarInstance = new SkyStoneCalendar();

  const currentYearElement = document.getElementById('currentYear');
  if (currentYearElement) currentYearElement.textContent = String(nowInCN().getFullYear());

  const aboutVersionElement = document.getElementById('aboutVersion');
  if (aboutVersionElement) aboutVersionElement.textContent = APP_VERSION;

  const versionElement = document.getElementById('appVersion');
  if (versionElement) versionElement.textContent = APP_VERSION;

  // 导出图左下角的仓库署名，跟 SITE.repo 保持同步
  const repoLabel = document.getElementById('exportRepoLabel');
  if (repoLabel) repoLabel.textContent = SITE.repo.replace(/^https?:\/\//, '').replace(/\/$/, '');

  document.title = `${SITE.name} ${APP_VERSION}`;
});
