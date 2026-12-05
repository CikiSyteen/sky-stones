// 红黑石日历 ── 数据与站点配置
// 构建时注入 package.json 的版本号，避免前端版本与 SW 缓存版本各写一份
const APP_VERSION = 'v__BUILD_VERSION__';

const SITE = {
  name: '光遇国服红黑石日历',
  // 用于复制文本里的出处标记
  url: 'https://sky-tool.cikio.cn/stones/',
  repo: 'https://github.com/CikiSyteen/sky-stones',
};

// 所有时间判断都按北京时间，避免用户设备时区不同导致错位
const CN_TIMEZONE = 'Asia/Shanghai';

/**
 * 图片导出配置 —— 其它项目接入时改这里即可
 * （也可以调用时用 CalendarExport.capture(el, { ... }) 逐个覆盖）
 */
const EXPORT_CONFIG = {
  targetId: 'screenshotTarget', // 被截图的离屏容器 id
  width: 800,                   // 导出图逻辑宽度（px）
  scale: 2,                     // 像素倍率，2 => 1600px 宽
  backgroundColor: '#FAFAFA',
  vendorPath: './vendor/modern-screenshot.js',
  // 返回导出文件名；不配置则用默认规则
  fileName: (instance) => {
    if (!instance || !instance.currentDate) return 'calendar.png';
    const year = instance.currentDate.getFullYear();
    const month = instance.currentDate.getMonth() + 1;
    return `${year}年${month}月${SITE.name}.png`;
  },
};

const STONE_CONFIG = {
  // 各星期的常规场次（北京时间）
  timeSlots: {
    2: ['09:08~10:00', '14:08~15:00', '19:08~20:00'], // 周二 黑石
    3: ['09:08~10:00', '15:08~16:00', '21:08~22:00'], // 周三 黑石
    5: ['11:08~12:00', '17:08~18:00', '23:08~24:00'], // 周五 红石
    6: ['10:08~11:00', '14:08~15:00', '22:08~23:00'], // 周六 红石
    0: ['07:08~08:00', '13:08~14:00', '19:08~20:00'], // 周日 红石
  },
  // 新增场次：只增加场次数，红石/黑石的日期规则不变
  extraSlots: [
    {
      slot: '19:08~20:00',
      note: '上半月周六新增',
      match: (date) => date.getDay() === 6 && date.getDate() <= 15,
    },
    {
      slot: '21:08~22:00',
      note: '下半月周五新增',
      match: (date) => date.getDay() === 5 && date.getDate() >= 16,
    },
    {
      slot: '21:08~22:00',
      note: '每周日新增',
      match: (date) => date.getDay() === 0,
    },
  ],
  maps: ['霞谷', '暮土', '禁阁', '云野', '雨林'],
  areas: {
    霞谷: { 2: '滑冰场', 3: '滑冰场', 5: '圆梦村', 6: '圆梦村', 0: '雪隐峰' },
    暮土: { 2: '边陲荒漠', 3: '远古战场', 5: '黑水港湾', 6: '巨兽荒原', 0: '失落方舟' },
    禁阁: { 2: '星光沙漠', 3: '星光沙漠', 5: '商船星球', 6: '商船星球', 0: '商船星球' },
    云野: { 2: '蝴蝶平原', 3: '仙乡', 5: '云顶浮石', 6: '幽光山洞', 0: '圣岛' },
    雨林: { 2: '荧光森林', 3: '密林遗迹', 5: '大树屋', 6: '雨林神殿', 0: '秘密花园' },
  },
  redStoneDays: { firstHalf: [6, 0], secondHalf: [5, 0] },
  blackStoneDays: { firstHalf: [2], secondHalf: [3] },
  halfMonthBoundary: 15,
};

/** 取时段起点分钟数，用于排序 */
function slotStartMinutes(slot) {
  const [h, m] = slot.split('~')[0].split(':').map(Number);
  return h * 60 + m;
}
