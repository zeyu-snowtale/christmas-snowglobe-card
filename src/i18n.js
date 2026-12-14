// Bilingual UI strings (English & Chinese) for instant zero-reload language switching.

export const UI_STRINGS = {
  en: {
    htmlLang: 'en',
    pageTitle: (name, year) => `Merry Christmas, ${name} — ${year}`,
    brandTitle: (year) => `Winter Letter ${year}`,
    brandSub: 'A Christmas keepsake',
    langSwitchLabel: '中文',
    langSwitchAria: 'Switch language to Chinese',

    coverWhisper: 'Some magic is meant to be kept.',
    openCta: 'Open your Christmas',
    exploreDirect: 'Explore the snow globe',
    coverSubline: 'A card, a snowfall, a little world to turn.',
    coverFallbackPrefix: (year) => `Christmas ${year}`,
    coverFallbackFor: (name) => `For ${name}`,

    pause: 'Pause',
    resume: 'Resume',
    skip: 'Skip',
    replay: 'Replay',
    replayAria: 'Replay opening animation',
    pauseAria: 'Pause opening animation',
    resumeAria: 'Resume opening animation',
    skipAria: 'Skip opening animation',

    musicOn: 'Music On',
    musicOff: 'Music Off',
    musicEnable: 'Enable Music',
    musicUnavailable: 'Music Unavailable',
    musicTitleFallback: 'Playing built-in We Wish You a Merry Christmas music box (replace in assets/audio to customize)',
    musicTitlePlay: 'Play Christmas music',
    musicTitlePause: 'Pause Christmas music',
    audioBlocked: 'Autoplay blocked by browser — tap Music to start.',
    audioError: 'Music file could not be played.',

    globeWhisper: 'A little world, just for you',
    letterWhisper: 'A moment to keep',
    autoOrbit: 'Auto Orbit',
    frontView: 'Front View',
    letItSnow: 'Let It Snow',
    globeHint: 'Drag to rotate 360°, zoom, or tap photo charms, the star, and gifts',

    stationeryDate: (year) => `December ${year}`,
    stationeryTo: (name) => `To ${name},`,
    keepsakeTitle: 'Four tree keepsakes',
    keepsakeTap: 'Tap to open',
    openCardAgain: 'Open the card again',

    secretClose: 'Close',
    secretFound: (found, total) => `${found}/${total} found`,

    photoClose: 'Close',
    photoFlipToNote: 'Flip for note',
    photoBackToPhoto: 'Back to photo',
    photoPreparing: 'Preparing keepsake…',
    photoTapToReturn: 'Tap card to return to photo',
    photoHint: 'Arrow keys or swipe to browse · Tap photo or press F to flip note',
    photoErrorTitle: 'Photo could not be displayed',
    photoErrorDetail: (src) =>
      src ? `Check that "${src}" exists or rebuild preview.html.` : 'Add a photo path in src/config.js.',
    photoStampMonth: 'DEC',
    prevPhotoAria: 'Previous photo',
    nextPhotoAria: 'Next photo',
    closePhotoAria: 'Close photo viewer',

    webglUnavailableTitle: '3D Snowglobe Unavailable',
    webglUnavailableBody:
      'Interactive WebGL graphics are unavailable in this browser. You can still read your Christmas letter and open all four keepsake photos.',

    videoPause: 'Pause',
    videoPlay: 'Play',
    videoMute: 'Mute',
    videoUnmute: 'Unmute',

    // Personal Hanging Letters & Up to 4 Photos + Zero-Backend Share Link
    hangLetterBtn: 'Hang Letters / Photos (Up to 4)',
    hangLetterReplyBtn: 'Hang Yours Back',
    editHungLetterBtn: 'Edit / Share Keepsakes',
    coverSharedWhisper: (from, photoCount = 0) =>
      from
        ? photoCount > 1
          ? `${photoCount} personal photos & a letter from ${from} are waiting inside.`
          : photoCount === 1
            ? `A personal photo & letter from ${from} is waiting inside.`
            : `A personal Christmas letter from ${from} is waiting inside.`
        : photoCount > 1
          ? `${photoCount} personal photos & a letter are waiting inside.`
          : photoCount === 1
            ? 'A personal photo & letter is waiting inside.'
            : 'A personal Christmas letter is waiting inside.',
    stationeryPersonalBadge: (from, photoCount = 0) =>
      from
        ? photoCount > 1
          ? `${photoCount} Photos & Letter · From ${from}`
          : photoCount === 1
            ? `Photo & Letter · From ${from}`
            : `Personal Letter · From ${from}`
        : photoCount > 1
          ? `${photoCount} Personal Photos`
          : photoCount === 1
            ? 'Personal Photo & Letter'
            : 'Personal Letter',
    calloutLabel: (from, photoCount = 0) =>
      from
        ? photoCount > 1
          ? `${photoCount} photos & letter from ${from} · Open`
          : photoCount === 1
            ? `Photo & letter from ${from} · Open`
            : `Letter from ${from} · Tap to open`
        : photoCount > 1
          ? `${photoCount} photos for you · Open`
          : photoCount === 1
            ? 'Photo & letter for you · Open'
            : 'A letter for you · Tap to open',
    calloutShortLabel: 'Your keepsake · Open',

    composerTitle: 'Hang Your Letter & Photos on the Tree',
    composerSub:
      'Attach up to 4 photos (hung right onto the 3D tree ornaments & front keepsake!) plus a personal blessing — compressed locally into one zero-server link.',
    composerToLabel: 'To (Recipient)',
    composerToPlaceholder: 'e.g. Emma',
    composerHeadingLabel: 'Greeting Heading (optional)',
    composerHeadingPlaceholder: 'Merry Christmas!',
    composerBodyLabel: 'Your Message (optional if hanging photos)',
    composerBodyPlaceholder: 'Write a warm holiday wish or attach up to 4 photos below…',
    composerFromLabel: 'From (Your Signature)',
    composerFromPlaceholder: 'e.g. Alex',
    composerPhotoLabel: 'Hang Photos on the Tree (Up to 4, multi-select supported)',
    composerPhotoPickBtn: 'Add Photos',
    composerPhotoClearBtn: 'Clear Photos',
    composerPhotoHint: 'Up to 4 photos — auto-compressed locally into your zero-server share link.',
    composerPhotoReady: (count, max, kb) => `${count} / ${max} photos ready (${kb} KB total · hangs on 3D tree)`,
    composerPhotoSlotAdd: 'Add',
    composerPhotoError: 'Could not read that image. Please pick JPG, PNG, or WebP photos.',
    composerSealLabel: 'Wax Seal Color',
    sealCrimson: 'Crimson',
    sealGold: 'Champagne',
    sealPine: 'Pine',
    composerSubmit: 'Hang on Tree & Create Link',
    composerReset: 'Reset Default Card',
    composerErrorEmpty: 'Write a short message or add at least 1 photo to hang on the tree.',
    shareReadyTitle: 'Hung on the 3D tree! Share this link:',
    shareCopyBtn: 'Copy Link',
    shareCopiedBtn: 'Copied!',
    sharePreviewBtn: 'See It on the Tree',
    shareFileHint:
      'Previewing offline file:// right now. Once hosted on GitHub Pages (free, no server), send this link directly to friends on iPhone, Android, Mac, or Windows.',
    shareHttpHint:
      'Anyone opening this link will see your glowing photos & letter right on the 3D tree — zero server needed.',

    readerBadge: (from, photoCount = 0) =>
      from
        ? photoCount > 1
          ? `Hung on the Tree · ${photoCount} Photos & Letter from ${from}`
          : photoCount === 1
            ? `Hung on the Tree · Photo & Letter from ${from}`
            : `Hung on the Tree · From ${from}`
        : photoCount > 1
          ? `Hung on the Tree · ${photoCount} Personal Photos`
          : photoCount === 1
            ? 'Hung on the Tree · Personal Photo & Letter'
            : 'Hung on the Christmas Tree',
    readerReplyBtn: 'Hang Yours Back',
    readerCopyBtn: 'Copy Link',
    readerClose: 'Close',
    readerEditBtn: 'Edit',
  },

  zh: {
    htmlLang: 'zh-CN',
    pageTitle: (name, year) => `圣诞快乐，${name} — ${year}`,
    brandTitle: (year) => `冬日来信 ${year}`,
    brandSub: '一份专属圣诞留念',
    langSwitchLabel: 'EN',
    langSwitchAria: 'Switch language to English',

    coverWhisper: '有些微光，值得被郑重收藏。',
    openCta: '拆开你的圣诞来信',
    exploreDirect: '直接进入水晶球',
    coverSubline: '一封来信，一场冬雪，一座为你旋转的小世界。',
    coverFallbackPrefix: (year) => `${year} 圣诞季`,
    coverFallbackFor: (name) => `致 ${name}`,

    pause: '暂停',
    resume: '继续',
    skip: '跳过',
    replay: '重播',
    replayAria: '重播开场动画',
    pauseAria: '暂停开场动画',
    resumeAria: '继续开场动画',
    skipAria: '跳过开场动画',

    musicOn: '音乐开',
    musicOff: '音乐关',
    musicEnable: '开启音乐',
    musicUnavailable: '音乐不可用',
    musicTitleFallback: '正在播放内置《We Wish You a Merry Christmas》八音盒（可在 assets/audio 替换）',
    musicTitlePlay: '播放圣诞音乐',
    musicTitlePause: '暂停圣诞音乐',
    audioBlocked: '浏览器拦截了自动播放，请轻点右上角“音乐”按钮开启。',
    audioError: '音频文件无法播放，请检查配置路径。',

    globeWhisper: '一座只属于你的小世界',
    letterWhisper: '此刻值得珍藏',
    autoOrbit: '自动环绕',
    frontView: '回正视角',
    letItSnow: '再下一场雪',
    globeHint: '拖动 360° 旋转、双指缩放，轻点挂件、金星或礼物',

    stationeryDate: (year) => `${year} 年 12 月`,
    stationeryTo: (name) => `致 ${name}：`,
    keepsakeTitle: '四枚树上记忆',
    keepsakeTap: '点击展开',
    openCardAgain: '再拆一次圣诞来信',

    secretClose: '收起',
    secretFound: (found, total) => `已发现 ${found}/${total}`,

    photoClose: '关闭',
    photoFlipToNote: '翻看背面寄语',
    photoBackToPhoto: '返回照片',
    photoPreparing: '正在展开回忆…',
    photoTapToReturn: '轻点卡片返回照片',
    photoHint: '方向键或左右滑动切图 · 轻点卡片或按 F 翻看背面寄语',
    photoErrorTitle: '照片暂时无法显示',
    photoErrorDetail: (src) => (src ? `请检查 "${src}" 是否存在或重新构建 preview.html。` : '请在 src/config.js 中填写照片路径。'),
    photoStampMonth: '十二月',
    prevPhotoAria: '上一张照片',
    nextPhotoAria: '下一张照片',
    closePhotoAria: '关闭照片浏览',

    webglUnavailableTitle: '3D 水晶球暂不可用',
    webglUnavailableBody: '当前浏览器环境不支持 WebGL 3D 渲染，但你依然可以阅读圣诞祝福信并翻看全部四张纪念照片。',

    videoPause: '暂停',
    videoPlay: '播放',
    videoMute: '静音',
    videoUnmute: '取消静音',

    // 自己挂信/挂多张照片（最多 4 张） & 零后端链接分享
    hangLetterBtn: '挂信 / 挂多张照片上树',
    hangLetterReplyBtn: '我也挂一个分享',
    editHungLetterBtn: '修改 / 复制分享链接',
    coverSharedWhisper: (from, photoCount = 0) =>
      from
        ? photoCount > 1
          ? `来自「${from}」的 ${photoCount} 张专属照片与来信正在球中等你。`
          : photoCount === 1
            ? `来自「${from}」的专属挂图来信正在球中等你。`
            : `来自「${from}」的专属圣诞挂信正在球中等你。`
        : photoCount > 1
          ? `为你亲手挂上的 ${photoCount} 张照片与来信正在球中等你。`
          : photoCount === 1
            ? '一份为你亲手挂上的照片与来信正在球中等你。'
            : '一封为你亲手挂上的圣诞来信正在球中等你。',
    stationeryPersonalBadge: (from, photoCount = 0) =>
      from
        ? photoCount > 1
          ? `${photoCount} 张挂图来信 · 来自 ${from}`
          : photoCount === 1
            ? `专属挂图来信 · 来自 ${from}`
            : `专属挂信 · 来自 ${from}`
        : photoCount > 1
          ? `${photoCount} 张专属挂图`
          : photoCount === 1
            ? '专属挂图来信'
            : '专属挂信',
    calloutLabel: (from, photoCount = 0) =>
      from
        ? photoCount > 1
          ? `来自 ${from} 的 ${photoCount} 张照片与信 · 查看`
          : photoCount === 1
            ? `来自 ${from} 的照片与信 · 点击查看`
            : `来自 ${from} 的信 · 点击拆开`
        : photoCount > 1
          ? `为你挂了 ${photoCount} 张照片 · 点击查看`
          : photoCount === 1
            ? '为你挂了照片与信 · 点击查看'
            : '为你挂了一封信 · 点击拆开',
    calloutShortLabel: '专属挂件 · 查看',

    composerTitle: '亲手挂信与照片进水晶球（最多 4 张）',
    composerSub:
      '最多可选 4 张照片直接挂到 3D 圣诞树挂件与正前方 C 位相框上，支持只挂图、只写信或图文同挂；本地自动压缩编码，零服务器即可发链接。',
    composerToLabel: '收件人（To）',
    composerToPlaceholder: '例如：亲爱的朋友 / 小鹿',
    composerHeadingLabel: '抬头祝福（选填）',
    composerHeadingPlaceholder: '圣诞快乐！',
    composerBodyLabel: '想说的话（可只挂照片不写长文）',
    composerBodyPlaceholder: '写下想挂在树上送给 TA 的圣诞祝福，或在下方直接多选照片…',
    composerFromLabel: '署名（From）',
    composerFromPlaceholder: '例如：你的名字',
    composerPhotoLabel: '挂照片上树（最多 4 张，支持一次多选）',
    composerPhotoPickBtn: '添加照片',
    composerPhotoClearBtn: '清空照片',
    composerPhotoHint: '最多 4 张，均在浏览器本地压缩并编入链接，不上传任何服务器。',
    composerPhotoReady: (count, max, kb) => `已选 ${count} / ${max} 张照片（共 ${kb} KB · 挂满 3D 树上挂件）`,
    composerPhotoSlotAdd: '添加',
    composerPhotoError: '部分图片无法读取，请选择 JPG / PNG / WebP 照片重试。',
    composerSealLabel: '封蜡印章配色',
    sealCrimson: '勃艮第红',
    sealGold: '香槟金',
    sealPine: '松林绿',
    composerSubmit: '挂到树上并生成分享链接',
    composerReset: '恢复默认贺卡',
    composerErrorEmpty: '请至少写几句祝福，或者添加至少 1 张照片再挂到树上。',
    shareReadyTitle: '已挂上 3D 圣诞树！复制链接发给 TA：',
    shareCopyBtn: '复制链接',
    shareCopiedBtn: '已复制！',
    sharePreviewBtn: '回到树前查看',
    shareFileHint:
      '当前为本地离线文件预览。将本开源项目托管到免费的 GitHub Pages 后，直接把链接发给朋友，iPhone / 安卓 / Mac / Windows 都能打开并立刻看到你挂的照片和信。',
    shareHttpHint:
      '对方点开这个链接，一进水晶球就能在树上看到你挂的照片和发光来信（无需服务器）。',

    readerBadge: (from, photoCount = 0) =>
      from
        ? photoCount > 1
          ? `挂在树上的 ${photoCount} 张照片与信 · 来自 ${from}`
          : photoCount === 1
            ? `挂在圣诞树上的照片与信 · 来自 ${from}`
            : `挂在圣诞树上的信 · 来自 ${from}`
        : photoCount > 1
          ? `挂在树上的 ${photoCount} 张专属照片`
          : photoCount === 1
            ? '挂在圣诞树上的专属照片与信'
            : '挂在圣诞树上的专属来信',
    readerReplyBtn: '回挂一个给 TA',
    readerCopyBtn: '复制分享链接',
    readerClose: '收起',
    readerEditBtn: '修改',
  },
};

export function getStoredLang(defaultLang = 'en') {
  try {
    const saved = window.localStorage.getItem('christmas-snowglobe-lang');
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {}
  return defaultLang;
}

export function saveStoredLang(lang) {
  try {
    window.localStorage.setItem('christmas-snowglobe-lang', lang);
  } catch {}
}
