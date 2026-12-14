import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { DEFAULT_CONFIG } from './src/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = __dirname;

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

function toDataUri(relPath) {
  if (!relPath || /^https?:|^data:/i.test(relPath)) return null;
  const absPath = path.resolve(rootDir, relPath);
  if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
    console.warn(`[build] Asset not found (skipping embed): ${relPath}`);
    return null;
  }
  const ext = path.extname(absPath).toLowerCase();
  const mime = MIME_MAP[ext] || 'application/octet-stream';
  const buf = fs.readFileSync(absPath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function escapeInlineScript(code) {
  return code.replace(/<\/script/gi, '<\\/script');
}

async function build() {
  const result = await esbuild.build({
    entryPoints: [path.join(rootDir, 'src', 'main.js')],
    bundle: true,
    write: false,
    format: 'iife',
    target: ['es2020', 'safari15', 'chrome90'],
    minify: true,
    legalComments: 'none',
  });

  const jsBundle = result.outputFiles[0].text;
  const cssRaw = fs.readFileSync(path.join(rootDir, 'src', 'styles.css'), 'utf8');

  // Embed all configured local photos & audio for 100% offline file:// double-click reliability
  const embeddedAssets = { photos: {}, audio: {} };
  for (const photo of DEFAULT_CONFIG.photos) {
    if (photo.src) {
      const uri = toDataUri(photo.src);
      if (uri) embeddedAssets.photos[photo.src] = uri;
    }
  }
  if (DEFAULT_CONFIG.audio && DEFAULT_CONFIG.audio.src) {
    const uri = toDataUri(DEFAULT_CONFIG.audio.src);
    if (uri) embeddedAssets.audio[DEFAULT_CONFIG.audio.src] = uri;
  }

  const editableConfigBlock = JSON.stringify(
    {
      defaultLanguage: DEFAULT_CONFIG.defaultLanguage,
      recipientName: DEFAULT_CONFIG.recipientName,
      recipientNameZh: DEFAULT_CONFIG.recipientNameZh,
      year: DEFAULT_CONFIG.year,
      greetingHeading: DEFAULT_CONFIG.greetingHeading,
      greetingHeadingZh: DEFAULT_CONFIG.greetingHeadingZh,
      blessing: DEFAULT_CONFIG.blessing,
      blessingZh: DEFAULT_CONFIG.blessingZh,
      closingNote: DEFAULT_CONFIG.closingNote,
      closingNoteZh: DEFAULT_CONFIG.closingNoteZh,
      senderSignature: DEFAULT_CONFIG.senderSignature,
      senderSignatureZh: DEFAULT_CONFIG.senderSignatureZh,
      photos: DEFAULT_CONFIG.photos,
      secrets: DEFAULT_CONFIG.secrets,
      audio: DEFAULT_CONFIG.audio,
      introVideo: DEFAULT_CONFIG.introVideo,
    },
    null,
    2
  );

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#06130e" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230b1d17'/%3E%3Cpath d='M32 10l5.4 16.5 17.4.5-13.8 10.6 4.9 16.8L32 44.6 18.1 54.4 23 37.6 9.2 27l17.4-.5L32 10z' fill='%23e3c893'/%3E%3C/svg%3E" />
  <title>Merry Christmas, ${DEFAULT_CONFIG.recipientName} — ${DEFAULT_CONFIG.year}</title>
  <style>
${cssRaw}
  </style>
</head>
<body>
  <div id="app"></div>

  <!-- Quick-edit configuration (edit text or paths here, or update src/config.js and run npm run build) -->
  <script>
window.CARD_CONFIG = ${escapeInlineScript(editableConfigBlock)};
window.__EMBEDDED_ASSETS__ = ${escapeInlineScript(JSON.stringify(embeddedAssets))};
  </script>

  <script>
${escapeInlineScript(jsBundle)}
  </script>
</body>
</html>
`;

  const outPath = path.join(rootDir, 'preview.html');
  const indexPath = path.join(rootDir, 'index.html');
  fs.writeFileSync(outPath, html, 'utf8');
  fs.writeFileSync(indexPath, html, 'utf8');
  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built self-contained offline preview: ${outPath} & index.html (${sizeKb} KB)`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
