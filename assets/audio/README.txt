Place your Christmas background music file here (for example: bgm.mp3, bgm.m4a, bgm.ogg, or bgm.wav).
Then update `audio.src` in `src/config.js` (e.g. "./assets/audio/bgm.mp3") and run `npm run build`
to embed it into the offline single-file `preview.html`.

When `audio.src` is left empty, the card uses a gentle built-in Web Audio music-box chime preview
so the music toggle and opening ceremony work completely offline without external files.
