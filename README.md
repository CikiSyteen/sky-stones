# 光遇国服红黑石日历

**中文** · [English](README.en.md)

> 《光·遇》国服红石 / 黑石降落日历 —— 看本月降落时间与地点，带实时倒计时、时间校准和整月图片导出。
> 在线使用：<https://sky-tool.cikio.cn/stones/>

## 摘要

- **纯静态**：无前端框架、无后端接口，Cloudflare Workers + Static Assets 承载
- **按北京时间计算**：不随设备时区变化，出国也不会错位
- **PWA**：可安装到桌面 / 主屏，离线可打开
- **可导出**：整月日历渲染为 PNG，支持下载与系统分享
- **MIT 开源**：代码可自由取用，详见[许可](#许可)

## 目录

- [项目介绍](#项目介绍)
  - [功能](#功能)
  - [目录结构](#目录结构)
  - [本地开发](#本地开发)
  - [部署](#部署)
  - [技术栈](#技术栈)
- [游戏机制](#游戏机制)
- [复用导出模块](#复用导出模块)
- [致谢](#致谢)
- [许可](#许可)

## 项目介绍

给《光·遇》国服玩家用的红黑石（黑暗腐蚀）降落日历。项目始于 2025 年 11 月的原型迭代，2026 年 5 月开源；版本记录见站内「说明 → 更新日志」。

站点同时提供工具集首页（`/`）与日历应用（`/stones/`）。旧域名 `sky-stones.pages.dev` 已整站 301 到新地址。

### 功能

| 功能 | 说明 |
| --- | --- |
| 整月日历 | 红石红色、灰石灰色，一眼看到当月所有降落日 |
| 状态信息条 | 「正在进行 / 即将结束 / 距离下一场还有 X 分钟」，倒计时精确到秒 |
| 降落地点 | 大地图 + 具体小区域（如「暮土·四龙图」） |
| 一键复制 | 复制今日红/黑石信息，直接发群里 |
| 图片导出 | 整月日历渲染为 PNG，可下载或调起系统分享 |
| 时间校准 | 对比 Cloudflare 边缘时间，设备时钟偏差过大时提示 |
| 移动端 | 点日期看详情、左右滑动切月 |
| 离线 | Service Worker 缓存，断网仍可打开 |

### 目录结构

```
public/                  # 静态源文件（构建时原样复制到 dist/）
├── index.html           # 工具集首页
├── 404.html
├── assets/              # 共享样式、图标、logo
└── stones/              # 日历应用，对应线上 /stones/
    ├── index.html
    ├── manifest.webmanifest
    ├── sw.js            # Service Worker（作用域限 /stones/）
    └── js/              # 原生 JS 模块
src/
├── styles/app.css       # Tailwind v4 入口 + 自定义样式
├── worker/index.js      # Worker：静态资源 + 安全响应头
└── vendor/              # 第三方库打包入口
scripts/
├── build.mjs            # 构建：样式、字体图标 sprite、打包
└── icons.mjs            # 从 Lucide 生成内联 SVG sprite
```

### 本地开发

需要 Node.js ≥ 20 与 pnpm。

```bash
pnpm install
pnpm dev      # 构建并启动本地服务（http://127.0.0.1:8787）
pnpm build    # 只构建，产物在 dist/
```

> 页面里的 `<!--@ICONS-->` 会在构建时替换为 SVG sprite，直接打开 `public/` 里的 HTML 不会显示图标。

### 部署

```bash
wrangler login          # 或设置 CLOUDFLARE_API_TOKEN
pnpm deploy             # 构建并部署到 Cloudflare Worker
```

站点以 Worker + Static Assets 承载，绑定自定义域 `sky-tool.cikio.cn`，由 Worker 统一下发 CSP 等安全头。

### 技术栈

| 用途 | 方案 |
| --- | --- |
| 样式 | Tailwind CSS v4，构建期编译为单文件，不使用运行时 CDN |
| 脚本 | 原生 JavaScript，无框架 |
| 图标 | Lucide（ISC）路径，构建期生成内联 SVG sprite |
| 图片导出 | [modern-screenshot](https://github.com/qq15725/modern-screenshot)，本地托管、按需加载 |
| 承载 | Cloudflare Workers + Static Assets |

## 游戏机制

> 数据仅供参考，以游戏内实际掉落为准。

### 红石

| 时间 | 星期 | 场次（北京时间） |
| --- | --- | --- |
| 每月 1–15 日 | 周六、周日 | 见下表 |
| 每月 16 日–月底 | 周五、周日 | 见下表 |

| 星期 | 场次 |
| --- | --- |
| 周五 | 11:08\~12:00、17:08\~18:00、21:08\~22:00（下半月）、23:08\~24:00 |
| 周六 | 10:08\~11:00、14:08\~15:00、19:08\~20:00（上半月）、22:08\~23:00 |
| 周日 | 07:08\~08:00、13:08\~14:00、19:08\~20:00、21:08\~22:00 |

新增场次只增加场次、不改变降落日期：上半月周六 +19:08，下半月周五 +21:08，每周日 +21:08。

### 黑石

| 时间 | 星期 | 场次 |
| --- | --- | --- |
| 每月 1–15 日 | 周二 | 09:08\~10:00、14:08\~15:00、19:08\~20:00 |
| 每月 16 日–月底 | 周三 | 09:08\~10:00、15:08\~16:00、21:08\~22:00 |

**跨月取消**：若某周二与周三分属不同月份，当周黑石不降落；同一月份内的 15/16 分界不算跨月。

### 地点

大地图由「日期数字 mod 5」决定：余 0 = 霞谷，1 = 暮土，2 = 禁阁，3 = 云野，4 = 雨林；具体小区域再由星期几决定。

## 复用导出模块

`public/stones/js/calendarExport.js` 与具体业务解耦，可以直接搬到别的静态项目里。它只做三件事：加载同源截图库、把目标元素截成 PNG、把 dataURL 转成可下载 / 可分享的 Blob。

### 1. 准备截图库

```bash
pnpm add modern-screenshot
```

用 esbuild 打成 IIFE 全局包：

```js
await build({
  entryPoints: ['src/vendor/modern-screenshot.js'], // export * from 'modern-screenshot'
  outfile: 'dist/assets/modern-screenshot.js',
  bundle: true,
  format: 'iife',
  globalName: 'ModernScreenshot',
  minify: true,
});
```

### 2. 放一个离屏容器

容器里的 DOM 就是导出图的内容，**用页面已有的样式即可**——本项目直接复用 PC 视图那套日历，所以导出图与网页天然一致。

```html
<div id="captureClip" aria-hidden="true">
  <div id="screenshotTarget" style="display:none">
    <!-- 希望出现在图片里的内容 -->
  </div>
</div>
```

```css
#captureClip {
  position: absolute;
  top: 0;
  left: 0;
  width: 900px;
  height: 0;
  overflow: hidden; /* 关键：裁掉，用户看不到 */
  pointer-events: none;
  z-index: -1;
}
```

> 容器必须留在文档原点 `(0,0)`。放到 `position: fixed; top: -9999px` 会截出空白图——截图库按视口坐标裁剪。

### 3. 调用

```js
const { dataUrl } = await CalendarExport.capture(
  document.getElementById('screenshotTarget'),
  { width: 900, scale: 2, backgroundColor: '#FFFFFF' }
);
```

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `targetId` | `'screenshotTarget'` | 被截图的元素 id |
| `width` | `900` | 逻辑宽度（px），2 倍导出即 1800px 宽 |
| `scale` | `2` | 像素倍率 |
| `backgroundColor` | `'#FFFFFF'` | 图片底色 |
| `vendorPath` | `'./vendor/modern-screenshot.js'` | 截图库地址，必须同源 |
| `fileName` | `null` | `(instance) => string`，自定义文件名 |

默认值改 `EXPORT_CONFIG`（`js/config.js`），单次调用用第二个参数覆盖。

分享与下载是可选的下一步：`dataUrlToBlob(dataUrl)` 拿到 Blob 后交给 `navigator.share({ files })`，不支持时用 `<a download>` 兜底。**不要用 `fetch(dataURL)` 取 Blob**——CSP 的 `connect-src 'self'` 会把它拦掉。

## 致谢

- 部分样式设计参考博主 **@柠檬味的2546**
- 图标：[Lucide](https://lucide.dev/)（ISC License）；GitHub 标记为官方 Octicons 路径
- 图标矢量重建：由项目参考图自动描摹生成（见 `public/assets/logo-mark.svg`）

## 许可

代码以 [MIT License](LICENSE) 开源。

> ⚠️ 例外：`public/stones/favicon-180x180.png` 取自游戏《光·遇》内素材，版权归原版权方所有，不受 MIT 协议覆盖。
