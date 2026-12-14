// Zero-backend, privacy-preserving URL hash/query codec for personal hanging letters + up to 4 photos.
// v2 wire format: `2.<metaBase64Url>[.<mimeChar><rawPhotoBase64Url>]{0..4}`
// Eliminates double-Base64 overhead so 1-4 crisp compressed WebP/JPEG photos travel cleanly inside
// `#letter=...` with zero server required! Backward-compatible with v1 single-JSON links.

export const SEAL_THEMES = {
  crimson: {
    id: 'crimson',
    hex: 0xa4222b,
    cssBg: 'radial-gradient(circle at 34% 30%, #c43740 0%, #921e26 58%, #5e1116 100%)',
  },
  gold: {
    id: 'gold',
    hex: 0xd8b163,
    cssBg: 'radial-gradient(circle at 34% 30%, #f3d796 0%, #c79a49 58%, #856024 100%)',
  },
  pine: {
    id: 'pine',
    hex: 0x1d5d43,
    cssBg: 'radial-gradient(circle at 34% 30%, #2d7a5a 0%, #1a4d38 58%, #0e2e20 100%)',
  },
};

export const MAX_SHARED_PHOTOS = 4;

export const LETTER_LIMITS = {
  to: 36,
  heading: 48,
  body: 320,
  from: 36,
  photoDataUrlMaxLen: 12000,
};

const SAFE_PHOTO_DATA_URI_RE = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/;
const SAFE_B64URL_RE = /^[A-Za-z0-9_-]+$/;
const MIME_TO_TAG = { webp: 'w', jpeg: 'j', png: 'p' };
const TAG_TO_MIME = { w: 'webp', j: 'jpeg', p: 'png' };

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const binary = atob(normalized + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function b64ToB64Url(b64) {
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64UrlToB64(b64u) {
  const normalized = b64u.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return normalized + '='.repeat(padLen);
}

export function sanitizePhotoDataUrl(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > LETTER_LIMITS.photoDataUrlMaxLen) return '';
  if (!SAFE_PHOTO_DATA_URI_RE.test(trimmed)) return '';
  return trimmed;
}

export function estimateDataUrlBytes(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return 0;
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  const b64 = dataUrl.slice(comma + 1);
  return Math.floor((b64.length * 3) / 4);
}

export function sanitizeCustomLetter(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const to = String(raw.to ?? raw.t ?? '').trim().slice(0, LETTER_LIMITS.to);
  const heading = String(raw.heading ?? raw.h ?? '').trim().slice(0, LETTER_LIMITS.heading);
  const body = String(raw.body ?? raw.b ?? '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, LETTER_LIMITS.body);
  const from = String(raw.from ?? raw.f ?? '').trim().slice(0, LETTER_LIMITS.from);

  // Normalize either `photos: [...]` or legacy single `photo` / `p`
  const rawPhotoList = Array.isArray(raw.photos)
    ? raw.photos
    : raw.photo || raw.p
      ? [raw.photo || raw.p]
      : [];
  const photos = [];
  for (const item of rawPhotoList) {
    if (photos.length >= MAX_SHARED_PHOTOS) break;
    const cleanUri = sanitizePhotoDataUrl(item);
    if (cleanUri) photos.push(cleanUri);
  }

  const rawSeal = String(raw.seal ?? raw.s ?? 'crimson').toLowerCase();
  const seal = Object.prototype.hasOwnProperty.call(SEAL_THEMES, rawSeal) ? rawSeal : 'crimson';
  const rawLang = String(raw.lang ?? raw.l ?? '').toLowerCase();
  const lang = rawLang === 'zh' ? 'zh' : rawLang === 'en' ? 'en' : '';

  if (!body && !to && photos.length === 0) return null;

  return {
    to,
    heading,
    body,
    from,
    seal,
    lang,
    photos,
    photo: photos[0] || '', // Convenience alias for primary hero photo
  };
}

export function encodeCustomLetter(letter) {
  const clean = sanitizeCustomLetter(letter);
  if (!clean) return '';

  const compact = { v: 2 };
  if (clean.lang) compact.l = clean.lang;
  if (clean.to) compact.t = clean.to;
  if (clean.heading) compact.h = clean.heading;
  if (clean.body) compact.b = clean.body;
  if (clean.from) compact.f = clean.from;
  if (clean.seal !== 'crimson') compact.s = clean.seal;

  const metaB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(compact)));
  const photoSegments = [];
  for (const uri of clean.photos) {
    const m = uri.match(SAFE_PHOTO_DATA_URI_RE);
    if (!m) continue;
    const tag = MIME_TO_TAG[m[1]];
    if (!tag) continue;
    photoSegments.push(`${tag}${b64ToB64Url(m[2])}`);
  }

  return photoSegments.length > 0 ? `2.${metaB64}.${photoSegments.join('.')}` : `2.${metaB64}`;
}

export function decodeCustomLetter(encoded) {
  if (!encoded || typeof encoded !== 'string') return null;
  const trimmed = encoded.trim();
  if (!trimmed || trimmed.length > 36000) return null;

  try {
    // v2 single-Base64URL wire format: `2.<metaB64>[.<mimeTag><b64Url>]...`
    if (trimmed.startsWith('2.')) {
      const parts = trimmed.split('.');
      if (parts.length < 2 || !parts[1] || !SAFE_B64URL_RE.test(parts[1])) return null;
      const meta = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[1])));
      if (!meta || typeof meta !== 'object') return null;

      const photos = [];
      for (let i = 2; i < parts.length && photos.length < MAX_SHARED_PHOTOS; i++) {
        const seg = parts[i];
        if (!seg || seg.length < 16) continue;
        const mime = TAG_TO_MIME[seg[0]];
        const payload = seg.slice(1);
        if (!mime || !SAFE_B64URL_RE.test(payload)) continue;
        const reconstructed = `data:image/${mime};base64,${b64UrlToB64(payload)}`;
        const safeUri = sanitizePhotoDataUrl(reconstructed);
        if (safeUri) photos.push(safeUri);
      }

      return sanitizeCustomLetter({ ...meta, photos });
    }

    // Legacy v1 single-JSON fallback
    const bytes = base64UrlToBytes(trimmed);
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return sanitizeCustomLetter(parsed);
  } catch {
    return null;
  }
}

export function readLetterFromLocation() {
  if (typeof window === 'undefined') return null;
  try {
    const hash = window.location.hash || '';
    const hashMatch = hash.match(/(?:^#|&)letter=([A-Za-z0-9_.-]+)/);
    if (hashMatch && hashMatch[1]) {
      const decoded = decodeCustomLetter(hashMatch[1]);
      if (decoded) return decoded;
    }

    const params = new URLSearchParams(window.location.search || '');
    const queryPayload = params.get('letter');
    if (queryPayload) {
      const decoded = decodeCustomLetter(queryPayload);
      if (decoded) return decoded;
    }
  } catch {
    // Ignore malformed URLs safely
  }
  return null;
}

export function buildShareUrl(letter) {
  const encoded = encodeCustomLetter(letter);
  if (!encoded || typeof window === 'undefined') return '';
  const base = window.location.href.split('#')[0].split('?')[0];
  return `${base}#letter=${encoded}`;
}

export function syncLetterToLocation(letter) {
  if (typeof window === 'undefined') return '';
  const encoded = encodeCustomLetter(letter);
  if (!encoded) return '';
  const shareUrl = buildShareUrl(letter);
  try {
    window.history.replaceState(null, '', `#letter=${encoded}`);
  } catch {
    try {
      window.location.hash = `letter=${encoded}`;
    } catch {
      // Ignore restricted history APIs
    }
  }
  return shareUrl;
}

export function clearLetterFromLocation() {
  if (typeof window === 'undefined') return;
  try {
    const cleanBase = window.location.href.split('#')[0].split('?')[0];
    window.history.replaceState(null, '', cleanBase);
  } catch {
    try {
      window.location.hash = '';
    } catch {
      // Ignore
    }
  }
}

function loadSourceToImage(source) {
  return new Promise((resolve, reject) => {
    const loadFromUrl = (url) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('decode_failed'));
      img.src = url;
    };

    if (typeof source === 'string') {
      loadFromUrl(source);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => loadFromUrl(String(reader.result || ''));
    reader.readAsDataURL(source);
  });
}

let cachedWebpSupport = null;
function detectWebpEncodeSupport() {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  const probe = document.createElement('canvas');
  probe.width = 4;
  probe.height = 4;
  cachedWebpSupport = probe.toDataURL('image/webp', 0.6).startsWith('data:image/webp');
  return cachedWebpSupport;
}

// Adaptive per-photo budget based on total hung count (1..4) so 4 photos still fit in one compact URL!
export function getPhotoCompressionBudget(totalCount) {
  const n = Math.max(1, Math.min(MAX_SHARED_PHOTOS, totalCount || 1));
  if (n === 1) return { targetBytes: 4200, maxBytes: 8200, maxStartSide: 256 };
  if (n === 2) return { targetBytes: 2800, maxBytes: 5600, maxStartSide: 216 };
  if (n === 3) return { targetBytes: 2200, maxBytes: 4400, maxStartSide: 192 };
  return { targetBytes: 1850, maxBytes: 3800, maxStartSide: 172 };
}

// Client-side adaptive WebP/JPEG compression so 1-4 user photos travel inside zero-server #letter= URLs!
export async function compressImageFileForShare(fileOrUrl, { totalCount = 1, targetBytes, maxBytes } = {}) {
  if (typeof fileOrUrl !== 'string') {
    if (!fileOrUrl || (fileOrUrl.type && !fileOrUrl.type.startsWith('image/'))) {
      throw new Error('not_image');
    }
  }

  const img = await loadSourceToImage(fileOrUrl);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) throw new Error('decode_failed');

  const budget = getPhotoCompressionBudget(totalCount);
  const goalBytes = targetBytes ?? budget.targetBytes;
  const hardBytes = maxBytes ?? budget.maxBytes;
  const mime = detectWebpEncodeSupport() ? 'image/webp' : 'image/jpeg';

  const startSide = budget.maxStartSide;
  const presets = [
    { maxSide: startSide, quality: 0.72 },
    { maxSide: Math.round(startSide * 0.88), quality: 0.60 },
    { maxSide: Math.round(startSide * 0.76), quality: 0.50 },
    { maxSide: Math.round(startSide * 0.66), quality: 0.44 },
    { maxSide: Math.round(startSide * 0.56), quality: 0.38 },
    { maxSide: 96, quality: 0.34 },
  ];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  let best = null;

  for (const { maxSide, quality } of presets) {
    const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
    const w = Math.max(24, Math.round(srcW * scale));
    const h = Math.max(24, Math.round(srcH * scale));
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = '#f8f1e4';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);

    const dataUrl = canvas.toDataURL(mime, quality);
    const bytes = estimateDataUrlBytes(dataUrl);
    best = { dataUrl, width: w, height: h, bytes };
    if (bytes <= goalBytes) break;
  }

  if (!best || best.bytes > hardBytes || !sanitizePhotoDataUrl(best.dataUrl)) {
    throw new Error('too_large');
  }

  return best;
}
