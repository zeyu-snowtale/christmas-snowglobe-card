# 互动 3D 圣诞水晶球贺卡 — 源码与全平台打开汇总指南

> 开源协议：MIT · 隐私保护：100% 本地处理、零外部 CDN、零追踪、无需购买服务器。

---

## 一、核心功能一览

1. **电影级 3D 立体贺卡开场动画**
   - 暗松绿绒面桌面上的烫金硬壳圣诞贺卡翻页开启 → 立体金星携星尘轨迹升空 → 16 瓣折纸星芒底座绽放 → 235 枝雪松、冬日微景与绕树小火车生长 → 熔金光环自下而上扫光塑形立体玻璃球壳 → 金星落顶 → 无缝切入交互视角。
   - 支持暂停、跳过与随时重播；开场画面下方 90% 留白干净，方便直接录屏发短视频。
2. **360° 实时 3D 水晶球与冬日童话微景**
   - 电脑拖动环绕/滚轮缩放，手机单指旋转/双指缩放（球外正常滚动页面）。
   - 球内含：雪顶发光木屋、围巾礼帽挥手雪人、香槟金驯鹿雕塑、3 盏维多利亚暖光路灯、金色铁轨与 3 节复古红金蒸汽小火车、白雪 + 香槟金悬浮星砂，以及 `Auto Orbit / Front View / Let It Snow`（`自动环绕 / 回正视角 / 再下一场雪`）按钮。
3. **四张照片挂件 + 无闪图翻牌 + 背面手写明信片**
   - 树上 4 枚金边立体圆形挂件居中裁切展示人物，点击后先完成图片解码与尺寸锁定再金光翻牌展开**完整未裁切原图**（杜绝首帧闪图），再次点击或按 `F` 键可 180° 翻转查看背面手写圣诞明信片寄语。
4. **自己写信 / 一次挂最多 4 张照片上树 + 零服务器链接分享**
   - 点击「挂信 / 挂多张照片上树 / Hang Letters / Photos (Up to 4)」，可自由填写祝福，并支持**一次多选或逐格上传 1～4 张照片**（支持纯挂多图、纯写信或图文同挂），同时选择漆蜡配色（勃艮第红 / 香槟金 / 松林绿）。
   - 挂上后：**1～4 张照片会直接同步挂满 3D 圣诞树的 4 枚圆形金边挂件、正前方 C 位发光挂图相框（带 `★ ×N` 角标，立体蜡印移至右下角不挡人脸）、右侧奶油信纸宫格画廊与 4 枚缩略挂件入口**，点击任意一张均可展开完整金光翻牌大图；正前方实时跟随浮标提示「来自 XX 的 N 张照片与信 · 查看」，让对方点开一眼看到。
   - 照片在浏览器本地按张数自适应压缩为单层 Base64URL 的轻量 WebP/JPEG，与文字一起直接编入 `#letter=2....` 网址（纯静态，零服务器、不上传云端），朋友点开链接立刻看到你的全部挂图和来信，还支持一键「回挂一个给 TA」。
5. **隐藏彩蛋、双语切换与离线音乐**
   - 点击树顶金星触发星光心愿粒子与寄语；点击球内 3 个可掀盖礼物盒解锁隐藏彩蛋。
   - 右上角支持一键中/英双语实时切换（`中文` / `EN`），覆盖界面、信纸、明信片背面、彩蛋与 3D 翻开贺卡内页。
   - 内置离线 Web Audio《We Wish You a Merry Christmas》八音盒旋律与轻柔交互音效，也支持替换为你自己的本地音频文件。

---

## 二、各平台设备直接打开方式

### 1. Mac
- **离线直接打开（最简单）**：双击 [preview.html](./preview.html) 或 [index.html](./index.html)。
- **一键本地预览脚本**：双击 [start-preview.command](./start-preview.command)，浏览器打开 `http://127.0.0.1:4173/index.html`。

### 2. Windows
- **离线直接打开**：单独把 [preview.html](./preview.html) 拷到 Windows 电脑，**直接双击**用 Edge / Chrome 即可完整离线运行。
- **整包本地服务启动**：拷贝整个项目目录到 Windows 后，双击 [start-preview.bat](./start-preview.bat)。

### 3. 安卓手机
- **离线单文件打开**：将 [preview.html](./preview.html) 传到手机，选「用其他应用打开 → Chrome / Edge」（避免直接用微信内置文件预览打开本地 `.html`）。
- **同 Wi-Fi 局域网测试**：电脑运行下方局域网命令后，手机 Chrome / Edge 打开 `http://<电脑局域网IP>:4173/index.html`。
- **发给异地朋友**：使用下方「免费公网托管」生成的 HTTPS 链接，微信/浏览器均可直接点开。

### 4. iPhone（iOS）
- **同 Wi-Fi 局域网测试**：电脑运行下方局域网命令后，Safari 打开 `http://<电脑局域网IP>:4173/index.html`。
- **发给异地朋友**：使用下方「免费公网托管」生成的 HTTPS 链接，Safari / 微信内置浏览器均可直接点开。
- **注意**：iOS 系统自带「文件 App」预览本地 `.html` 文件时会禁用 JavaScript 与 WebGL，因此 iPhone 始终建议通过局域网 HTTP 链接或免费静态托管 HTTPS 链接打开。

> **局域网自启命令**（在项目目录下运行，把 `<电脑局域网IP>` 换成你本机当前局域网地址即可）：
> ```bash
> HOST=0.0.0.0 npm run dev
> ```
> 若同 Wi-Fi 下手机连不上，请检查系统防火墙是否放行 `node` 入站连接，且手机与电脑处于同一局域网网段。

---

## 三、免费零服务器公网分享（发给异地朋友 / 开源发布）

本项目已生成零外链的单文件 [index.html](./index.html)，无需购买服务器，直接托管在免费静态空间即可让全网 **iPhone / 安卓 / Windows / Mac** 直接点开，并支持在线挂 1～4 张照片与信生成 `#letter=...` 专属分享链接：

### 方案 A：GitHub Pages（最通用，0 元）
1. 在 GitHub 新建一个公开仓库，将项目目录内容推送上去（`node_modules/` 与 `screenshots/` 已通过 `.gitignore` 自动忽略）。
2. 进入仓库 `Settings → Pages`。
3. 在 `Build and deployment` 中选择：`Source: Deploy from a branch`，分支选 `main`，目录选 `/ (root)`，点击 `Save`。
4. 等待约 1 分钟即可获得永久免费网址：`https://<你的用户名>.github.io/<仓库名>/`。

### 方案 B：Cloudflare Pages / Vercel（国内访问更稳，同样 0 元）
- 登录 Cloudflare Pages 或 Vercel，直接关联你的 GitHub 仓库；构建命令留空、输出目录填 `/`（根目录），保存后自动分配 HTTPS 网址。

---

## 四、30 秒替换默认照片、音乐与祝福

1. **替换默认 4 张原始照片**：
   - 将你的 4 张照片覆盖放入 `assets/photos/`，命名为 `photo-1.jpg` ~ `photo-4.jpg`（或在 [src/config.js](./src/config.js) 中修改路径）。
   - 横图、竖图均自动完整适配，可在 `focalPoint` 微调挂件圆形缩略图的构图中心。
2. **替换自定义圣诞 BGM（可选）**：
   - 把本地音频（`.mp3` / `.m4a` / `.wav`）放入 `assets/audio/`，并在 [src/config.js](./src/config.js) 设置 `audio.src: './assets/audio/你的音乐.mp3'`。
   - 若留空，自动使用内置离线《We Wish You a Merry Christmas》八音盒。
3. **修改默认姓名、年份、双语祝福与彩蛋**：
   - 编辑 [src/config.js](./src/config.js)（支持修改 `defaultLanguage: 'en' | 'zh'`、收件人、祝福语、4 张照片的背面明信片寄语，以及树顶星愿和 3 个隐藏礼物文案）。
4. **重新打包离线单文件**：
   ```bash
   npm run build
   ```
   执行后会自动把所有新照片、新音频与源码重新内联打包到根目录的 [preview.html](./preview.html) 与 [index.html](./index.html)。

---

## 五、完整源码目录清单

```text
christmas-snowglobe-card/
├── index.html                  # 单文件离线成品（GitHub Pages 入口）
├── preview.html                # 单文件离线预览（与 index.html 一致，双击即开）
├── GUIDE.md                    # 本汇总指南
├── README.md                   # 开源项目说明文档（中/英双语）
├── LICENSE                     # MIT 开源许可证
├── .gitignore                  # Git 忽略规则
├── package.json                # 项目脚本与依赖清单
├── build.mjs                   # esbuild 打包脚本（内联资源生成单文件 HTML）
├── serve.mjs                   # 零依赖本地 HTTP 静态服务（支持 HOST=0.0.0.0）
├── start-preview.command       # macOS 双击一键启动本地预览
├── start-preview.bat           # Windows 双击一键启动本地预览
├── assets/
│   └── photos/
│       ├── photo-1.jpg         # 示例照片 1（竖图 900×1200）
│       ├── photo-2.jpg         # 示例照片 2（横图 1200×900）
│       ├── photo-3.jpg         # 示例照片 3（竖图 800×1200）
│       └── photo-4.jpg         # 示例照片 4（宽横图 1280×800）
├── src/
│   ├── config.js               # 集中配置（姓名、年份、双语祝福、照片、彩蛋、音频）
│   ├── i18n.js                 # 中/英双语界面词条与语言偏好存储
│   ├── letterShare.js          # 零后端 v2 单层 Base64URL 多图（1～4 张）+ 信编解码与安全校验
│   ├── main.js                 # 应用入口、4 格多图挂树弹层、拆信画廊、浮标与事件绑定
│   ├── snowglobe.js            # Three.js 3D 水晶球、冬日微景、蒸汽小火车、挂图挂件与开场动画
│   ├── openingDiorama.js       # 3D 硬壳立体翻开贺卡与桌面布景
│   ├── photoViewer.js          # 无闪图金光翻牌照片查看器与 3D 背面明信片
│   ├── audio.js                # Web Audio 八音盒旋律、微交互音效与自定义 BGM 控制器
│   └── styles.css              # 主题视觉、字体排版与四端响应式布局样式
└── tests/
    └── verify.mjs              # Playwright 自动化验收脚本
```

### 常用开发命令
```bash
npm install     # 安装本地构建与测试依赖（首次开发时需要）
npm run build   # 重新打包单文件 preview.html 与 index.html
npm run dev     # 启动本机预览服务（默认 http://127.0.0.1:4173/preview.html）
npm run verify  # 运行完整自动化验收（桌面离线、4 图分享链接、XSS、手机模拟与 WebGL 降级）
```

---

## 六、已验证项目与已知说明

- **自动化实测**：离线 `file://`、本地 HTTP、4 图分享链接、手机模拟与 WebGL 降级模式下均 `0` 控制台报错、`0` 页面报错、`0` 资源加载失败。
  - 桌面离线 `file://`（1440×900）：3D 开场四幕与暂停/跳过/重播、正/侧/背/俯仰缩放、自动环绕与回正、飘雪爆发、小火车巡游、树顶星愿、掀盖隐藏礼物、4 张横竖照片无闪图翻牌与背面明信片、中/英互切、一次上传 4 张真实图片本地压缩挂满 3D 树上挂件与信纸画廊。
  - 独立分享链接验收：全新页面打开 4 图 `#letter=2....` 链接后自动匹配语言并在全部 4 枚 3D 树上挂件、C 位相框、浮标与信纸画廊同步呈现；恶意 HTML 标签与不安全 `svg+xml` 载荷经验证严格拦断/转义（防 XSS）。
  - 手机端浏览器模拟测试（Playwright 触控模拟，**非实体真机**）：iPhone `375×812`（英/中/多图挂树状态）与 Android 窄屏 `360×800` 均零横向溢出、按钮与浮标零裁切。
- **待补充与真机提醒**：
  - 当前默认内置 4 张示例画作与内置八音盒；替换默认图或音频后运行一次 `npm run build` 即可生效。
  - 实体 iPhone Safari / 安卓真机与微信内置浏览器体验，建议通过局域网链接或部署免费 GitHub Pages 后进行真机实测确认。
