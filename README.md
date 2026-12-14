# Interactive 3D Christmas Snowglobe Card

An heirloom-inspired interactive 3D Christmas greeting card built with Three.js / WebGL — featuring a **real-time 3D pop-up hardcover greeting card opening ceremony**, a **360° rotatable crystal snow globe** with a snow-flocked pine tree, glowing Alpine winter village (snow cottage, snowman, golden reindeer, Victorian street lamps, gold glitter), circling vintage Christmas steam train, four clickable photo keepsake ornaments with 3D handwritten postcard backs, tree-top star wishes, hinged secret gift boxes, a **live English / 中文 language switcher**, and a built-in *We Wish You a Merry Christmas* music box.

一款精致、温暖、零外链、开箱即用的开源互动 3D 圣诞水晶球贺卡网页：支持实时 3D 立体贺卡开场动画（翻页、金星升空、16 瓣折纸底座绽放、雪松生长、金环扫光塑形玻璃球壳）、雪球内冬日童话微景（暖灯雪顶木屋、挥手雪人、香槟金驯鹿、维多利亚路灯与香槟金星砂）、复古绕树蒸汽小火车、四枚金边照片挂件与背面手写明信片翻面、树顶金星许愿、3D 掀盖礼物彩蛋、**页面右上角一键中/英双语切换**，以及内置《We Wish You a Merry Christmas》八音盒旋律。

---

## Features / 特性

- **Cinema-Grade Real-Time 3D Pop-Up Opening**: Full-bleed WebGL opening animation (zero video-box seam) with clean unobstructed framing for short-video recording, plus Pause / Skip / Replay controls (and optional custom MP4 intro video support).
- **360° Interactive Crystal Snowglobe**: 235 instanced snow-flocked spruce boughs, glowing helical fairy lights, snow-roofed Alpine timber cottage, waving scarf snowman, champagne-gold reindeer, 3 glowing Victorian street lamps, vintage 3-car red-and-gold steam train on circular golden rails, 3D swirling snowfall + champagne-gold micro-glitter, Auto Orbit, Front View reset, and Let It Snow burst.
- **Live Bilingual Switch (`EN / 中文`)**: Instant one-click switch in the top bar (works on both cover and main stage, persists in `localStorage`) — updates the UI, cream letter, photo captions, handwritten postcard backs, secret notes, and even the 3D opened greeting card page.
- **Zero-Server Personal Hanging Letters & Up to 4 Photos**: Click `Hang Letters / Photos (Up to 4)` / `挂信 / 挂多张照片上树` to write your own blessing and/or multi-select **1–4 photos** from your phone or computer gallery, choose a wax seal color (Crimson / Champagne / Pine), and hang them **directly onto all 4 3D tree ornaments, the glowing front-center keepsake frame (`★ ×N`), and the stationery gallery**. Photos are auto-compressed locally in-browser into a single-pass Base64URL `#letter=2....` link (zero server, works on GitHub Pages & static hosts) so friends see your full photo set & letter immediately and can hang theirs back.
- **4 Photo Ornaments + Zero-Flash Flip + Handwritten Postcard Notes**: Circular cropped tree charms expand into full uncropped portrait/landscape originals with zero first-frame flash, then flip 180° to reveal personal handwritten holiday notes (`Flip for note` / `F` key / tap).
- **Hidden Secrets & Offline Audio**: Click the tree-top gold star for a helical stardust wish; click 3 hinged 3D gift boxes around front and back to pop them open for hidden notes. Includes offline Web Audio *We Wish You a Merry Christmas* music box + gentle interaction foley SFX (or drop in your own MP3/M4A/WAV).
- **Privacy-First & Zero Tracking**: 100% local processing, zero external CDNs, zero analytics.

---

## How to Open on Every Device / 全平台直接打开指南

### macOS & Windows (Zero Setup / 零依赖双击打开)
- **Offline Direct Open**: Double-click `preview.html` (or `index.html`) directly in Chrome, Edge, Safari, or Firefox — works 100% offline with zero server required.
- **Local HTTP Preview**:
  - **macOS**: Double-click `start-preview.command`
  - **Windows**: Double-click `start-preview.bat`
  - Or run `npm run dev` and open `http://127.0.0.1:4173/preview.html`

### iPhone (iOS Safari) & Android (Chrome / Edge)
- **Best Way to Send to Friends (One Link, Works Instantly on iOS & Android)**:
  1. Push this repo to GitHub (both `index.html` and `preview.html` are already built as single self-contained files at the repo root).
  2. Enable **GitHub Pages** (`Settings → Pages → Deploy from branch → main / root`).
  3. Share the HTTPS link — opens natively on **iPhone Safari, Android Chrome, macOS, and Windows** with touch orbit, pinch-to-zoom, safe-area notch support, and iOS audio unlock.
- **Local LAN Test on Phone**: Run `HOST=0.0.0.0 npm run dev` (or use `serve.mjs`) and visit `http://<your-computer-LAN-IP>:4173/index.html` on the same Wi-Fi.
- *Note on iOS Files App*: Apple's built-in QuickLook viewer inside the iOS Files app disables JavaScript & WebGL for raw `.html` files. Always open via an HTTPS link (GitHub Pages / Cloudflare Pages / Vercel) or local HTTP URL on iPhone; Android Chrome can open both hosted links and local HTML files.

---

## Customize Your Card in 30 Seconds / 30 秒定制你的专属贺卡

1. **Edit text & notes** in `src/config.js` (both English and `*Zh` Chinese fields supported; set `defaultLanguage: 'en'` or `'zh'`):
   - `recipientName` / `recipientNameZh`, `year`, `greetingHeading` / `greetingHeadingZh`, `blessing` / `blessingZh`, `closingNote` / `closingNoteZh`, `senderSignature` / `senderSignatureZh`
   - `photos[0..3]` (`src`, `title`/`titleZh`, `focalPoint`, `noteDate`/`noteDateZh`, `noteLocation`/`noteLocationZh`, `noteText`/`noteTextZh`, `noteSignoff`/`noteSignoffZh`)
   - `secrets.starWish` & `secrets.giftNotes[0..2]` (English + `*Zh`)
   - Optional: `audio.src` (e.g. `"./assets/audio/bgm.mp3"`) or `introVideo.src`
2. **Replace your 4 photos** in `assets/photos/` (`photo-1.jpg` .. `photo-4.jpg`).
3. **Optional custom BGM**: drop your audio file into `assets/audio/` and set `audio.src` in `src/config.js`.
4. **Rebuild self-contained offline files**:
   ```bash
   npm install
   npm run build
   ```
   This regenerates both `preview.html` and `index.html` with all assets embedded cleanly for offline and GitHub Pages use.
   *(Tip: If you only want to change text without Node.js, edit the `window.CARD_CONFIG` block near the bottom of `preview.html` / `index.html` directly!)*

---

## Development & Automated QA / 开发与测试

```bash
npm install
npm run build   # Bundles single-file offline preview.html + index.html
npm run dev     # Starts zero-dependency local HTTP preview on port 4173
npm run verify  # Runs Playwright desktop (file://), iPhone, Android & WebGL fallback QA
```

## License

[MIT](./LICENSE)
