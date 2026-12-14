// Central configuration for the interactive Christmas Snowglobe Card.
// Supports both English (`en`) and Chinese (`zh`) live switching.
// Edit recipient, year, blessing, photo memories, secret gift notes, and asset paths here,
// then run `npm run build` to regenerate offline `preview.html` and `index.html`.

export const DEFAULT_CONFIG = {
  defaultLanguage: 'en', // 'en' or 'zh'
  recipientName: 'Dear Friend',
  recipientNameZh: '亲爱的朋友',
  year: '2026',

  greetingHeading: 'Merry Christmas!',
  greetingHeadingZh: '圣诞快乐！',
  blessing: 'May your Christmas be filled with little moments of wonder.',
  blessingZh: '愿你的圣诞，装满细碎而温暖的奇迹时刻。',
  closingNote: 'With warmth and light,',
  closingNoteZh: '携着微光与暖意，',
  senderSignature: 'Always thinking of you',
  senderSignatureZh: '一直惦记着你',

  // Four original photos in upload order (1 to 4).
  // Replace `src` with your local photo files (e.g. "./assets/photos/photo-1.jpg")
  // and customize each photo's English & Chinese titles and backside postcard notes.
  photos: [
    {
      id: 'photo-1',
      numeral: 'I',
      label: 'Photo 1',
      title: 'Candlelit Eve',
      titleZh: '烛光平安夜',
      caption: 'Sample keepsake I — replace with your first photo in src/config.js',
      captionZh: '示例记忆 I — 在 src/config.js 中替换为你的第 1 张原图',
      alt: 'Christmas keepsake photo 1: warm tapered candles beside evergreen pine boughs',
      src: './assets/photos/photo-1.jpg',
      focalPoint: { x: 0.5, y: 0.48 },
      noteDate: 'December 2026',
      noteDateZh: '2026 年 12 月',
      noteLocation: 'By the candlelight',
      noteLocationZh: '暖烛微光旁',
      noteText:
        'Thank you for every unhurried evening and every quiet conversation that made this year feel lighter and warmer.',
      noteTextZh: '谢谢你陪我度过那些不赶时间的夜晚，也谢谢每一次轻声细语，让这一年变得更轻盈、更温暖。',
      noteSignoff: 'Always grateful for you',
      noteSignoffZh: '一直感激有你',
      isSample: true,
    },
    {
      id: 'photo-2',
      numeral: 'II',
      label: 'Photo 2',
      title: 'Snowy Alpine Cabin',
      titleZh: '雪夜木屋',
      caption: 'Sample keepsake II — replace with your second photo in src/config.js',
      captionZh: '示例记忆 II — 在 src/config.js 中替换为你的第 2 张原图',
      alt: 'Christmas keepsake photo 2: snow-covered timber cabin glowing under twilight sky',
      src: './assets/photos/photo-2.jpg',
      focalPoint: { x: 0.5, y: 0.52 },
      noteDate: 'Winter Memory',
      noteDateZh: '冬日记忆',
      noteLocation: 'Under falling snow',
      noteLocationZh: '落雪夜色下',
      noteText:
        'No matter how far apart the miles stretch, knowing you are out there makes every winter feel like home.',
      noteTextZh: '无论彼此相隔多少公里，只要想到远方有你在，每个冬天就都像亮着灯的归途。',
      noteSignoff: 'Until our next trip together',
      noteSignoffZh: '期待下次同行',
      isSample: true,
    },
    {
      id: 'photo-3',
      numeral: 'III',
      label: 'Photo 3',
      title: 'Evergreen Wreath',
      titleZh: '松枝花环',
      caption: 'Sample keepsake III — replace with your third photo in src/config.js',
      captionZh: '示例记忆 III — 在 src/config.js 中替换为你的第 3 张原图',
      alt: 'Christmas keepsake photo 3: pine wreath with crimson velvet bow and golden bells',
      src: './assets/photos/photo-3.jpg',
      focalPoint: { x: 0.5, y: 0.46 },
      noteDate: 'Festive Season',
      noteDateZh: '节庆时节',
      noteLocation: 'At the front door',
      noteLocationZh: '挂着铃铛的门廊',
      noteText:
        'Here is to small traditions, unexpected laughter, and doors always open whenever you need a warm place to land.',
      noteTextZh: '敬我们的小小仪式感、不期而遇的大笑，以及无论何时疲惫都能推门而入的温暖角落。',
      noteSignoff: 'Cheers to another year',
      noteSignoffZh: '敬新的一年',
      isSample: true,
    },
    {
      id: 'photo-4',
      numeral: 'IV',
      label: 'Photo 4',
      title: 'Warm Cocoa & Starlight',
      titleZh: '热可可与星光',
      caption: 'Sample keepsake IV — replace with your fourth photo in src/config.js',
      captionZh: '示例记忆 IV — 在 src/config.js 中替换为你的第 4 张原图',
      alt: 'Christmas keepsake photo 4: steaming mugs of hot cocoa beneath window fairy lights',
      src: './assets/photos/photo-4.jpg',
      focalPoint: { x: 0.5, y: 0.55 },
      noteDate: 'Quiet Night',
      noteDateZh: '静谧冬夜',
      noteLocation: 'Two mugs by the window',
      noteLocationZh: '窗边两杯热饮',
      noteText:
        'May your hands always hold something warm, and may the year ahead bring you gentle mornings and bright surprises.',
      noteTextZh: '愿你手心常有滚烫的暖意，愿新的一年带给你温柔的清晨与闪闪发光的小惊喜。',
      noteSignoff: 'Merry Christmas',
      noteSignoffZh: '圣诞快乐',
      isSample: true,
    },
  ],

  // Interactive hidden secrets inside the 3D snowglobe (tree-top star & 3 wrapped gifts)
  secrets: {
    starWish: {
      badge: 'Starlight Wish',
      badgeZh: '星光心愿',
      title: 'A quiet wish for you',
      titleZh: '送给你的悄悄心愿',
      message:
        'May every small hope you have carried through this year softly find its way to you beneath winter skies.',
      messageZh: '愿你今年心底悄悄藏着的每一个小期待，都能在这个冬夜的星光下如约而至。',
    },
    giftNotes: [
      {
        id: 'gift-1',
        badge: 'Hidden Gift I',
        badgeZh: '隐藏礼物 I',
        title: 'For slow winter mornings',
        titleZh: '致慢悠悠的冬日清晨',
        message: 'A reminder to pause, pour something warm, and let yourself enjoy the quiet days.',
        messageZh: '记得偶尔停下来，给自己倒一杯热饮，心安理得地虚度一段安静柔软的时光。',
      },
      {
        id: 'gift-2',
        badge: 'Hidden Gift II',
        badgeZh: '隐藏礼物 II',
        title: 'For our next adventure',
        titleZh: '致下一次不期而遇',
        message: 'Save a seat for one more spontaneous walk, good coffee, and a photo worth keeping.',
        messageZh: '留好一个空位，等我们再去一次说走就走的散步、喝杯好咖啡、拍一张值得收藏的合照。',
      },
      {
        id: 'gift-3',
        badge: 'Hidden Gift III',
        badgeZh: '隐藏礼物 III',
        title: 'Found on the back side',
        titleZh: '背面惊喜被你发现了',
        message: 'You turned the snow globe all the way around — wishing you double the magic this Christmas!',
        messageZh: '你把水晶球转到了背面——奖励你双倍的圣诞好运与一整年的温柔魔法！',
      },
    ],
  },

  audio: {
    src: '',
    volume: 0.52,
    fallbackModeLabel: 'Chime preview',
  },

  introVideo: {
    src: '',
    poster: '',
  },
};

export function resolveCardConfig() {
  const inlineOverrides =
    typeof window !== 'undefined' && window.CARD_CONFIG && typeof window.CARD_CONFIG === 'object'
      ? window.CARD_CONFIG
      : {};
  const embeddedAssets =
    typeof window !== 'undefined' && window.__EMBEDDED_ASSETS__ && typeof window.__EMBEDDED_ASSETS__ === 'object'
      ? window.__EMBEDDED_ASSETS__
      : {};

  const merged = {
    ...DEFAULT_CONFIG,
    ...inlineOverrides,
    audio: { ...DEFAULT_CONFIG.audio, ...(inlineOverrides.audio || {}) },
    introVideo: { ...DEFAULT_CONFIG.introVideo, ...(inlineOverrides.introVideo || {}) },
    secrets: {
      starWish: {
        ...DEFAULT_CONFIG.secrets.starWish,
        ...(inlineOverrides.secrets?.starWish || {}),
      },
      giftNotes:
        Array.isArray(inlineOverrides.secrets?.giftNotes) && inlineOverrides.secrets.giftNotes.length
          ? inlineOverrides.secrets.giftNotes
          : DEFAULT_CONFIG.secrets.giftNotes,
    },
  };

  const rawPhotos =
    Array.isArray(inlineOverrides.photos) && inlineOverrides.photos.length
      ? inlineOverrides.photos
      : DEFAULT_CONFIG.photos;

  const isFileProtocol = typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';

  merged.photos = rawPhotos.slice(0, 4).map((photo, idx) => {
    const base = { ...DEFAULT_CONFIG.photos[idx], ...photo };
    const embeddedUri = embeddedAssets.photos && embeddedAssets.photos[base.src];
    const resolvedSrc = isFileProtocol && embeddedUri ? embeddedUri : base.src || embeddedUri || '';
    return {
      ...base,
      index: idx,
      resolvedSrc,
      fallbackSrc: embeddedUri || '',
    };
  });

  const embeddedAudio = merged.audio.src && embeddedAssets.audio ? embeddedAssets.audio[merged.audio.src] : '';
  merged.audio.resolvedSrc = isFileProtocol && embeddedAudio ? embeddedAudio : merged.audio.src || embeddedAudio || '';

  return merged;
}
