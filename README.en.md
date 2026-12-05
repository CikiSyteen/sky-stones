# Sky: Children of the Light — Red / Black Shard Calendar (CN server)

[中文](README.md) · **English**

> A calendar for Red and Black shard (darkness corrosion) landings on the Chinese server of *Sky: Children of the Light*. See this month's landing times and locations, with a live countdown, clock calibration and full-month image export.
> Live: <https://sky-tool.cikio.cn/stones/>

## Summary

- **Fully static**: no frontend framework, no backend API; served by Cloudflare Workers + Static Assets
- **Beijing time**: every calculation uses UTC+8, so results never shift with your device time zone
- **PWA**: installable, works offline
- **Exportable**: renders the month to a PNG, supports download and the system share sheet
- **MIT licensed**

## Contents

- [About](#about)
  - [Features](#features)
  - [Project layout](#project-layout)
  - [Local development](#local-development)
  - [Deployment](#deployment)
  - [Stack](#stack)
- [Game rules](#game-rules)
- [Reusing the export module](#reusing-the-export-module)
- [Credits](#credits)
- [License](#license)

## About

A shard-landing calendar for players of the Chinese server of *Sky*. The project started as a prototype in November 2025 and was open-sourced in May 2026. Version history lives in the in-app 「说明 → 更新日志」 (About → Changelog) panel.

The deployment hosts a small tools hub at `/` and the calendar app at `/stones/`. The old domain `sky-stones.pages.dev` permanently redirects (301) to the new address.

### Features

| Feature | Description |
| --- | --- |
| Month view | Red shards in red, black shards in grey — every landing day at a glance |
| Status bar | "In progress / ending soon / next in X minutes", countdown to the second |
| Locations | Realm plus the exact area (for example "Wasteland · Battlefield") |
| Copy | Copy today's shard info in one tap for sharing |
| Image export | Render the month to a PNG, download or share it |
| Clock check | Compares against Cloudflare edge time and warns on large device clock drift |
| Mobile | Tap a day for details, swipe to change month |
| Offline | Service Worker cache keeps the app usable without network |

### Project layout

```
public/                  # static sources (copied verbatim into dist/)
├── index.html           # tools hub
├── 404.html
├── assets/              # shared styles, icons, logo
└── stones/              # calendar app -> /stones/
    ├── index.html
    ├── manifest.webmanifest
    ├── sw.js            # Service Worker (scope limited to /stones/)
    └── js/              # plain JS modules
src/
├── styles/app.css       # Tailwind v4 entry + custom styles
├── worker/index.js      # Worker: static assets + security headers
└── vendor/              # third-party bundling entry
scripts/
├── build.mjs            # build: styles, icon sprite, bundling
└── icons.mjs            # generates the inline SVG sprite from Lucide
```

### Local development

Requires Node.js ≥ 20 and pnpm.

```bash
pnpm install
pnpm dev      # build and start local server (http://127.0.0.1:8787)
pnpm build    # build only, output in dist/
```

> The `<!--@ICONS-->` placeholder is replaced with an SVG sprite at build time. Opening the HTML in `public/` directly will not render icons.

### Deployment

```bash
wrangler login          # or set CLOUDFLARE_API_TOKEN
pnpm deploy             # build and deploy to Cloudflare Workers
```

The site runs on Workers + Static Assets with the custom domain `sky-tool.cikio.cn`; the Worker also emits the CSP and other security headers.

### Stack

| Purpose | Choice |
| --- | --- |
| Styling | Tailwind CSS v4, compiled at build time; no runtime CDN |
| Scripts | Plain JavaScript, no framework |
| Icons | Lucide (ISC) paths compiled into an inline SVG sprite |
| Image export | [modern-screenshot](https://github.com/qq15725/modern-screenshot), self-hosted and lazy-loaded |
| Hosting | Cloudflare Workers + Static Assets |

## Game rules

> For reference only — in-game drops take precedence.

### Red shards

| Period | Weekdays |
| --- | --- |
| 1st–15th | Saturday, Sunday |
| 16th–end | Friday, Sunday |

| Weekday | Slots (UTC+8) |
| --- | --- |
| Friday | 11:08\~12:00, 17:08\~18:00, 21:08\~22:00 (second half of month), 23:08\~24:00 |
| Saturday | 10:08\~11:00, 14:08\~15:00, 19:08\~20:00 (first half of month), 22:08\~23:00 |
| Sunday | 07:08\~08:00, 13:08\~14:00, 19:08\~20:00, 21:08\~22:00 |

The extra slots only add occurrences; they never change which days have shards: first-half Saturday +19:08, second-half Friday +21:08, every Sunday +21:08.

### Black shards

| Period | Weekday | Slots |
| --- | --- | --- |
| 1st–15th | Tuesday | 09:08\~10:00, 14:08\~15:00, 19:08\~20:00 |
| 16th–end | Wednesday | 09:08\~10:00, 15:08\~16:00, 21:08\~22:00 |

**Month-boundary cancellation**: if a Tuesday and the following Wednesday fall in different months, no black shard that week. The 15th/16th boundary inside a single month does not count.

### Locations

The realm is decided by "day-of-month mod 5": 0 = Valley, 1 = Wasteland, 2 = Vault, 3 = Prairie, 4 = Forest. The exact area is then decided by the weekday.

## Reusing the export module

`public/stones/js/calendarExport.js` is decoupled from this app. It does three things: load a same-origin screenshot library, rasterise an element into a PNG, and turn the data URL into a Blob for download / sharing.

### 1. Bundle the screenshot library

```bash
pnpm add modern-screenshot
```

Bundle it to a global IIFE build:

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

### 2. Add an offscreen container

The DOM inside the container *is* the exported image — reuse your existing styles. This project captures the same calendar markup the desktop page renders, so the image always matches the page.

```html
<div id="captureClip" aria-hidden="true">
  <div id="screenshotTarget" style="display:none">
    <!-- whatever should appear in the image -->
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
  overflow: hidden; /* key: clips it, users never see it */
  pointer-events: none;
  z-index: -1;
}
```

> Keep the container at the document origin `(0,0)`. With `position: fixed; top: -9999px` the library crops against the viewport and produces a blank image.

### 3. Call it

```js
const { dataUrl } = await CalendarExport.capture(
  document.getElementById('screenshotTarget'),
  { width: 900, scale: 2, backgroundColor: '#FFFFFF' }
);
```

| Option | Default | Description |
| --- | --- | --- |
| `targetId` | `'screenshotTarget'` | Element id to capture |
| `width` | `900` | Logical width in px; scale 2 gives 1800px |
| `scale` | `2` | Pixel ratio |
| `backgroundColor` | `'#FFFFFF'` | Image background |
| `vendorPath` | `'./vendor/modern-screenshot.js'` | Must be same-origin |
| `fileName` | `null` | `(instance) => string` for a custom file name |

Change defaults in `EXPORT_CONFIG` (`js/config.js`) or override per call with the second argument.

Sharing and downloading are optional next steps: `dataUrlToBlob(dataUrl)` gives you a Blob for `navigator.share({ files })`, with an `<a download>` fallback. **Do not use `fetch(dataURL)`** — the CSP directive `connect-src 'self'` blocks it.

## Credits

- Part of the visual design references the creator **@柠檬味的2546**
- Icons: [Lucide](https://lucide.dev/) (ISC); the GitHub mark uses the official Octicons path
- Logo: vector-traced from the project's reference image (`public/assets/logo-mark.svg`)

## License

MIT — see [LICENSE](LICENSE).

> ⚠️ Exception: `public/stones/favicon-180x180.png` is taken from in-game material of *Sky: Children of the Light* and is not covered by the MIT license.
