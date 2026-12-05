# 光遇国服红黑石日历

在线使用：**<https://sky-tool.cikio.cn/stones/>**
（旧地址 `sky-stones.pages.dev` 已 301 跳转至此）

《光·遇》国服玩家用的**红石 / 黑石降落日历**：看本月的降落时间、地图与具体地点，带实时倒计时、时间校准和整月图片导出。

纯静态站点，无前端框架、无第三方 CDN、无后端依赖，可安装为 PWA 离线使用。

---

## 功能

- **整月日历**：红石红色、黑石灰色，一眼看到当月所有降落日
- **状态信息条**：实时显示「正在进行 / 即将结束 / 距离下一场还有 X 分钟」，倒计时精确到秒
- **降落地点**：大地图 + 具体小区域（如「暮土·四龙图」）
- **一键复制**：复制今日信息，方便发群里
- **导出图片**：把整月日历渲染成 PNG，可下载或调用系统分享
- **时间校准**：对比 Cloudflare 边缘时间，设备时钟偏差过大时主动提示
- **按北京时间计算**：不随设备时区变化，出国也不会错位
- **PWA**：可添加到主屏幕，离线可打开
- **移动端适配**：手机上点日期弹出详情、左右滑动切月

---

## 数据规则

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

> 2026 年新增场次（只增加场次，不改变红石/黑石的日期规则）：
> 上半月周六 +19:08\~20:00；下半月周五 +21:08\~22:00；每周日 +21:08\~22:00。

### 黑石

| 时间 | 星期 | 场次 |
| --- | --- | --- |
| 每月 1–15 日 | 周二 | 09:08\~10:00、14:08\~15:00、19:08\~20:00 |
| 每月 16 日–月底 | 周三 | 09:08\~10:00、15:08\~16:00、21:08\~22:00 |

**跨月取消规则**：若某周二与周三分属不同月份（跨月末/月初），当周黑石不降落；同一月份内的 15/16 分界不算跨月。

### 地点

大地图由「日期数字 mod 5」决定：余 0 = 霞谷，1 = 暮土，2 = 禁阁，3 = 云野，4 = 雨林；具体小区域再由星期几决定，详见站内「说明 → 游戏机制」。

> 数据仅供参考，以游戏内实际掉落为准。

---

## 旧域名

`sky-stones.pages.dev` 保留域名、不再放应用，改为整站 **301** 跳转到 `https://sky-tool.cikio.cn/stones/`。
实现方式是仓库根的 `_redirects`——旧的 Cloudflare Pages 项目以 Git 直连、发布目录为仓库根，因此构建时自动生效；新站的 Worker 只用 `dist/`，不会受影响。

## 目录结构

```
public/                  # 静态源文件（构建时原样复制）
├── index.html           # 工具集首页
├── 404.html             # 未找到页面
├── assets/              # 共享样式与图标（构建产物落在这里）
└── stones/              # 日历应用，对应线上 /stones/
    ├── index.html
    ├── manifest.webmanifest
    ├── sw.js            # Service Worker（作用域限 /stones/）
    ├── js/              # 原生 JS 模块
    ├── icons/           # PWA 图标
    └── vendor/          # 打包后的第三方库（构建生成）
src/
├── styles/app.css       # Tailwind v4 入口 + 自定义样式
├── worker/index.js      # Cloudflare Worker：静态资源 + 安全头
└── vendor/              # 第三方库打包入口
scripts/
├── build.mjs            # 构建：样式、图标、脚本
└── icons.mjs            # 从 Lucide 生成内联 SVG sprite
dist/                    # 构建产物（已 gitignore）
```

---

## 本地开发

需要 Node.js ≥ 20 与 pnpm。

```bash
pnpm install
pnpm dev          # 构建并启动 wrangler 本地服务（http://127.0.0.1:8787）
pnpm build        # 只构建，产物在 dist/
pnpm deploy       # 构建并部署到 Cloudflare Worker
```

> 页面里的 `<!--@ICONS-->` 会在构建时替换为 SVG sprite。直接打开 `public/` 里的 HTML 不会显示图标，请走 `pnpm dev`。

### 部署

站点以 **Cloudflare Worker + Static Assets** 承载，绑定自定义域 `sky-tool.cikio.cn`：

```bash
wrangler login                     # 或设置 CLOUDFLARE_API_TOKEN
pnpm deploy
```

---

## 技术栈

| 用途 | 方案 |
| --- | --- |
| 样式 | Tailwind CSS v4，构建期编译成单个 CSS，**不使用运行时 CDN** |
| 脚本 | 原生 JavaScript，无框架、无打包器介入业务代码 |
| 图标 | Lucide（ISC）路径，构建期生成内联 SVG sprite，无图标字体 |
| 图片导出 | [modern-screenshot](https://github.com/qq15725/modern-screenshot)，本地托管、按需加载 |
| 承载 | Cloudflare Worker + Static Assets |

---

## 从旧版迁移的变化

这个项目最早写于 2025 年，2026 年底做了一次完整翻新：

- **修复** `index.html` 缺少 `<!DOCTYPE html>` 导致整页运行在怪异模式的问题
- 去掉 Tailwind Play CDN、Font Awesome CDN、html2canvas CDN，全部本地化
- 时间校准不再依赖 5 个第三方接口（其中包含明文 HTTP 与公开 demo key），改用同源 `/cdn-cgi/trace`
- 所有时间按北京时间计算，设备时区不再是变量
- 弹窗补齐 `role="dialog"` / `aria-modal`、焦点环、Esc 关闭与焦点还原；图标按钮补 `aria-label`
- Service Worker 从「全量缓存优先」改为「导航网络优先 + 静态资源 stale-while-revalidate + 版本化缓存」，不会再把旧页面钉死
- 图标从图标字体换成内联 SVG，离线与截图导出都更可靠
- 复制文案、README 与站内链接统一到新域名

---

## 安全

- Worker 统一下发安全响应头，含严格 CSP：`default-src 'self'`、`script-src 'self'`，禁内联脚本与外部脚本
- 页面不发起任何第三方请求；时间校准走同源 `/cdn-cgi/trace`
- 已知取舍：若 Cloudflare 区域开启了 Web Analytics（RUM），边缘会向 HTML 注入 `static.cloudflareinsights.com` 脚本与一段内联初始化脚本，二者会被上面的 CSP 拦下，控制台会留下两条报错。本站选择保留严格 CSP（即该页面不计入 RUM 统计）。若需要统计，在 `src/worker/index.js` 的 `script-src` 里加上 `https://static.cloudflareinsights.com` 并放开对应内联脚本即可。

## 开发历史

项目最早是 2025 年 11 月用对话式 AI 起的原型，2026 年 5 月才建仓开源。下表是原型阶段的迭代记录，对应站内「更新日志」里的 `v1.0.0` ~ `v4.51`。

| 日期 | 阶段 | 做了什么 | 原文 |
| --- | --- | --- | --- |
| 2025-11-30 | 初稿 01 | 首版原型：日历网格与月份切换、红黑石计算、PNG 导出与分享 | [会话](https://www.doubao.com/thread/xOSwQV4PE4TLdXcEw) |
| 2025-11-30 | 初稿 02 | 移动端适配、滑动切月、PC/移动分流渲染；详情弹窗因关不掉被移除 | [会话](https://www.doubao.com/thread/x2kxJl2qduwmr5QgB) |
| 2025-12-06 | 初稿 03 | 详情弹窗回归、分端导出样式、2019-06 彩蛋 | [会话](https://www.doubao.com/thread/xVv86C7BobappFcYz) |
| 2025-12-06 | 初稿 04 | 弹窗显示与关闭修复 | [会话](https://www.doubao.com/thread/xFDJDP6kSzqgV24P4) |
| 2025-12-06 | 初稿 05 | 代码整理，统一 PC/移动端分支 | [会话](https://www.doubao.com/thread/xfEiWU6c5OKT9PTqM) |
| 2026-05-02 | 相邻月份修正 | 修正非当前月的红黑石信息、压缩导出留白 | [会话](https://www.doubao.com/thread/xotBbKpQg7HjwDWkU) |
| 2026-05-03 | 细节调整 | 会话内容未留存 | [会话](https://www.doubao.com/thread/xusDcMfIVcnPdi8cT) |
| 2026-05-09 | 通知与说明弹窗 | 浏览器通知提醒、测试水印、说明弹窗、开发者模式入口 | [会话](https://www.doubao.com/thread/xe3ygUzb7DK5mh2RQ) |
| 2026-05-10 | 破晓季机制 · 开源 | 说明页接入黑暗腐蚀机制；GitHub 建仓，v4.0 初版 | [会话](https://www.doubao.com/thread/xLfY9vYrKfKk5gpqR) |

## 复用导出模块

`public/stones/js/calendarExport.js` 与具体业务解耦，可以直接搬到别的静态项目里用。它只做三件事：加载同源截图库、把目标元素截成 PNG、把 dataURL 转成可下载 / 可分享的 Blob。

### 1. 准备截图库

```bash
pnpm add modern-screenshot
```

用 esbuild 打成 IIFE 全局包（本项目见 `scripts/build.mjs`）：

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

容器里的 DOM 就是导出图的内容。**用页面已有的样式即可**——本项目直接复用 PC 视图那套日历，所以导出图与网页天然一致。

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
  width: 800px;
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
  { width: 800, scale: 2, backgroundColor: '#FAFAFA' }
);
```

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `targetId` | `'screenshotTarget'` | 被截图的元素 id |
| `width` | `900` | 逻辑宽度（px），2 倍导出即 1800px 宽 |
| `scale` | `2` | 像素倍率，2 => 输出 1600px 宽 |
| `backgroundColor` | `'#FAFAFA'` | 图片底色，建议与容器背景一致 |
| `vendorPath` | `'./vendor/modern-screenshot.js'` | 截图库地址，必须同源 |
| `fileName` | `null` | `(instance) => string`，自定义文件名 |

默认值改 `EXPORT_CONFIG`（`js/config.js`），单次调用用第二个参数覆盖。

分享与下载是可选的下一步：`dataUrlToBlob(dataUrl)` 拿到 Blob 后交给 `navigator.share({ files })`，不支持时用 `<a download>` 兜底。**不要用 `fetch(dataURL)` 取 Blob**——CSP 的 `connect-src 'self'` 会把它拦掉。

## 反馈与贡献

- Bug / 建议：[GitHub Issues](https://github.com/CikiSyteen/sky-stones/issues)
- 邮件：<ciki2099@foxmail.com>

---

## 许可

代码以 [MIT License](LICENSE) 开源。

> ⚠️ 例外：`public/stones/favicon-180x180.png` 取自游戏《光·遇》内素材，版权归原版权方所有，不受 MIT 协议覆盖。

地址图标来源于 [Lucide](https://lucide.dev/)（ISC License），GitHub 标记为 GitHub 官方 Octicons 路径。