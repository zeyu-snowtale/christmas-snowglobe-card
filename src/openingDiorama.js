import * as THREE from 'three';

function createSoftBokehTexture(
  coreColor = 'rgba(255, 242, 206, 0.96)',
  edgeColor = 'rgba(235, 185, 95, 0.24)'
) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, coreColor);
  g.addColorStop(0.52, edgeColor);
  g.addColorStop(0.82, 'rgba(235, 185, 95, 0.08)');
  g.addColorStop(1, 'rgba(235, 185, 95, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawHollyCorner(ctx, x, y, flipX, flipY, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX * scale, flipY * scale);

  const sprigs = [
    { a: 0.22, len: 86, col: '#1d4d37' },
    { a: 0.56, len: 102, col: '#286045' },
    { a: 0.92, len: 88, col: '#1a4532' },
    { a: 1.24, len: 74, col: '#2b6548' },
  ];
  for (const s of sprigs) {
    ctx.save();
    ctx.rotate(s.a);
    ctx.strokeStyle = s.col;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(s.len, 0);
    ctx.stroke();
    ctx.lineWidth = 1.9;
    for (let t = 14; t < s.len; t += 9) {
      ctx.beginPath();
      ctx.moveTo(t, 0);
      ctx.lineTo(t - 7, -12);
      ctx.moveTo(t, 0);
      ctx.lineTo(t - 7, 12);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(199, 159, 90, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, 12);
  ctx.quadraticCurveTo(44, 24, 62, 58);
  ctx.stroke();

  const berries = [
    [16, 16, 7.5],
    [30, 12, 6.5],
    [14, 30, 6.5],
  ];
  for (const [bx, by, r] of berries) {
    ctx.fillStyle = '#9c2229';
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 228, 210, 0.55)';
    ctx.beginPath();
    ctx.arc(bx - 2, by - 2, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGoldSnowflake(ctx, cx, cy, r, alpha = 0.55) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(222, 188, 118, ${alpha})`;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.24, -r * 0.78);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.24, -r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function createFrontCoverTexture(yearText) {
  const w = 1024;
  const h = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich tactile emerald-velvet hardcover cardstock
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 30, w * 0.5, h * 0.48, h * 0.72);
  bg.addColorStop(0, '#1a4634');
  bg.addColorStop(0.5, '#0f2d21');
  bg.addColorStop(1, '#071811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal fine linen paper weave texture
  ctx.strokeStyle = 'rgba(255, 245, 220, 0.018)';
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Cream deckle cardstock outer lip
  ctx.strokeStyle = '#f2e6d1';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, w - 18, h - 18);

  // Double hot-foil champagne-gold filigree frame
  ctx.strokeStyle = '#e6c98c';
  ctx.lineWidth = 5;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  ctx.strokeStyle = 'rgba(230, 201, 140, 0.44)';
  ctx.lineWidth = 2;
  ctx.strokeRect(58, 58, w - 116, h - 116);

  // Corner gold ornaments
  const corners = [
    [76, 76, 1, 1],
    [w - 76, 76, -1, 1],
    [76, h - 76, 1, -1],
    [w - 76, h - 76, -1, -1],
  ];
  for (const [cx, cy, fx, fy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(fx, fy);
    ctx.strokeStyle = '#dcba76';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 62);
    ctx.quadraticCurveTo(8, 8, 62, 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 226, 180, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(10, 44);
    ctx.quadraticCurveTo(14, 14, 44, 10);
    ctx.stroke();
    ctx.fillStyle = '#f0d79e';
    ctx.beginPath();
    ctx.arc(14, 14, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const wreathX = w * 0.5;
  const wreathY = h * 0.43;

  // Warm radiant gold aura behind embossed wreath
  const glow = ctx.createRadialGradient(wreathX, wreathY, 12, wreathX, wreathY, 290);
  glow.addColorStop(0, 'rgba(255, 236, 182, 0.44)');
  glow.addColorStop(0.45, 'rgba(227, 194, 126, 0.16)');
  glow.addColorStop(1, 'rgba(227, 194, 126, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(wreathX, wreathY, 290, 0, Math.PI * 2);
  ctx.fill();

  // Delicate sunburst rays & dotted celestial ring
  ctx.save();
  ctx.translate(wreathX, wreathY);
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const inner = i % 2 === 0 ? 74 : 96;
    const outer = i % 5 === 0 ? 202 : i % 2 === 0 ? 172 : 144;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(248, 228, 178, 0.58)' : 'rgba(218, 184, 114, 0.30)';
    ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.stroke();
  }

  // Subtle gold pearl ring around wreath
  ctx.fillStyle = 'rgba(245, 224, 172, 0.65)';
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 246, Math.sin(a) * 246, i % 3 === 0 ? 3.2 : 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ornate gilded laurel wreath
  ctx.strokeStyle = 'rgba(238, 209, 146, 0.78)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 212, -Math.PI * 0.42, Math.PI * 1.42);
  ctx.stroke();

  for (const side of [-1, 1]) {
    for (let k = 0; k < 16; k++) {
      const t = k / 15;
      const angle = Math.PI * 0.5 + side * (0.14 + t * (Math.PI * 0.77));
      const lx = Math.cos(angle) * 212;
      const ly = Math.sin(angle) * 212;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle + (side > 0 ? 0.55 : -0.55));
      const leafGrad = ctx.createLinearGradient(-20, 0, 20, 0);
      leafGrad.addColorStop(0, '#c4994f');
      leafGrad.addColorStop(0.5, '#fae7b9');
      leafGrad.addColorStop(1, '#b68a40');
      ctx.fillStyle = leafGrad;

      ctx.beginPath();
      ctx.ellipse(0, -14, 8.5, 24, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 14, 7.5, 21, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();

  drawGoldSnowflake(ctx, w * 0.5, 134, 24, 0.76);
  drawGoldSnowflake(ctx, 168, h * 0.44, 18, 0.52);
  drawGoldSnowflake(ctx, w - 168, h * 0.44, 18, 0.52);
  drawGoldSnowflake(ctx, 204, h * 0.65, 14, 0.48);
  drawGoldSnowflake(ctx, w - 204, h * 0.65, 14, 0.48);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const goldTextGrad = ctx.createLinearGradient(w * 0.25, h * 0.68, w * 0.75, h * 0.85);
  goldTextGrad.addColorStop(0, '#d5af68');
  goldTextGrad.addColorStop(0.48, '#fcf0d2');
  goldTextGrad.addColorStop(1, '#c89f57');
  ctx.fillStyle = goldTextGrad;

  ctx.font = 'italic 500 118px "Baskerville", "Palatino Linotype", Georgia, serif';
  ctx.fillText('Merry', w * 0.5, h * 0.735);

  ctx.font = '500 54px Georgia, "Times New Roman", serif';
  ctx.fillText('C H R I S T M A S', w * 0.5, h * 0.822);

  ctx.strokeStyle = 'rgba(230, 201, 140, 0.56)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.28, h * 0.885);
  ctx.lineTo(w * 0.43, h * 0.885);
  ctx.moveTo(w * 0.57, h * 0.885);
  ctx.lineTo(w * 0.72, h * 0.885);
  ctx.stroke();

  ctx.fillStyle = 'rgba(246, 228, 184, 0.86)';
  ctx.font = '500 28px Georgia, serif';
  ctx.fillText(yearText || '2026', w * 0.5, h * 0.885);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createInnerLeftPageTexture() {
  const w = 1024;
  const h = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0, '#f5ecdc');
  bg.addColorStop(0.84, '#f7f0e2');
  bg.addColorStop(1, '#dcccb3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(186, 146, 82, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, w - 82, h - 96);

  drawHollyCorner(ctx, 56, 56, 1, 1, 1.35);
  drawHollyCorner(ctx, 56, h - 56, 1, -1, 1.35);

  drawGoldSnowflake(ctx, w * 0.44, h * 0.26, 26, 0.52);
  drawGoldSnowflake(ctx, w * 0.28, h * 0.52, 18, 0.42);
  drawGoldSnowflake(ctx, w * 0.55, h * 0.74, 24, 0.48);
  drawGoldSnowflake(ctx, w * 0.74, h * 0.18, 16, 0.36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.center.set(0.5, 0.5);
  tex.rotation = Math.PI;
  return tex;
}

function createInnerRightPageTexture(config, lang = 'en', customLetter = null) {
  const w = 1024;
  const h = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0, '#dcccb3');
  bg.addColorStop(0.16, '#f7f0e2');
  bg.addColorStop(1, '#f4ead7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(186, 146, 82, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 48, w - 82, h - 96);

  drawHollyCorner(ctx, w - 56, 56, -1, 1, 1.35);
  drawHollyCorner(ctx, w - 56, h - 56, -1, -1, 1.35);

  drawGoldSnowflake(ctx, w * 0.34, h * 0.20, 22, 0.45);
  drawGoldSnowflake(ctx, w * 0.68, h * 0.32, 16, 0.4);

  // Tilted heirloom blessing panel resting on the lower-right inner spread
  ctx.save();
  ctx.translate(w * 0.57, h * 0.67);
  ctx.rotate(-0.045);

  ctx.fillStyle = 'rgba(30, 24, 15, 0.16)';
  ctx.fillRect(-310, -210, 628, 434);

  const cardBg = ctx.createLinearGradient(-315, -215, 315, 215);
  cardBg.addColorStop(0, '#fbf6eb');
  cardBg.addColorStop(1, '#f0e4cd');
  ctx.fillStyle = cardBg;
  ctx.fillRect(-315, -215, 630, 430);

  ctx.strokeStyle = 'rgba(186, 146, 82, 0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(-298, -198, 596, 396);
  ctx.strokeStyle = 'rgba(186, 146, 82, 0.28)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-288, -188, 576, 376);

  const isZh = lang === 'zh';
  const customTo = customLetter?.to || '';
  const customHeading = customLetter?.heading || '';
  const toLine = customTo
    ? isZh
      ? `致 ${customTo}：`
      : `To ${customTo},`
    : isZh
      ? `致 ${config.recipientNameZh || config.recipientName || '亲爱的朋友'}：`
      : `To ${config.recipientName || 'Dear Friend'},`;
  const headingLine =
    customHeading || (isZh ? config.greetingHeadingZh || '圣诞快乐！' : config.greetingHeading || 'Merry Christmas!');
  const yearLine = isZh ? `${config.year || '2026'} 圣诞季` : `Christmas ${config.year || '2026'}`;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#3c4a41';
  ctx.font = isZh
    ? '500 40px "PingFang SC", "Songti SC", "STSong", Georgia, serif'
    : 'italic 500 44px "Baskerville", "Palatino Linotype", Georgia, serif';
  ctx.fillText(toLine, 0, -82);

  ctx.fillStyle = '#a07938';
  ctx.font = isZh
    ? '600 64px "PingFang SC", "Songti SC", "STSong", Georgia, serif'
    : 'italic 500 66px "Baskerville", "Palatino Linotype", Georgia, serif';
  ctx.fillText(headingLine, 0, 14);

  ctx.strokeStyle = 'rgba(186, 146, 82, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-110, 88);
  ctx.lineTo(110, 88);
  ctx.stroke();

  ctx.fillStyle = '#5e6b62';
  ctx.font = isZh
    ? '400 24px "PingFang SC", "Microsoft YaHei", sans-serif'
    : '400 24px Georgia, serif';
  ctx.fillText(yearLine, 0, 134);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Botanical feathery spruce bough texture for lush, delicate tabletop evergreen sprigs (zero chunky spikes!)
function createPineFrondSpriteTexture() {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Central woody stem
  ctx.strokeStyle = '#2d2419';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 18);
  ctx.quadraticCurveTo(w * 0.48, h * 0.5, w * 0.5, 24);
  ctx.stroke();

  // Hundreds of fine overlapping spruce needles fanning upward
  for (let i = 0; i < 190; i++) {
    const t = i / 189;
    const y = h - 28 - t * (h - 62);
    const span = (1 - Math.pow(t, 1.35)) * 105 + 14;
    const side = i % 2 === 0 ? -1 : 1;
    const jitter = Math.sin(i * 4.7) * 8;
    const tipX = w * 0.5 + side * (span + jitter);
    const tipY = y - 28 - (1 - t) * 26;

    const shade = i % 4 === 0 ? '#2b6649' : i % 3 === 0 ? '#1e5038' : '#133a27';
    ctx.strokeStyle = shade;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y);
    ctx.quadraticCurveTo(w * 0.5 + side * span * 0.45, y - 8, tipX, tipY);
    ctx.stroke();

    // Subtle delicate snow frost kiss on occasional outer needle tips
    if (i % 7 === 0) {
      ctx.strokeStyle = 'rgba(225, 238, 232, 0.58)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + side * span * 0.72, y - 18);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBotanicalPineCluster(frondMat, berryMat) {
  const group = new THREE.Group();
  const planeGeo = new THREE.PlaneGeometry(0.68, 1.38);
  planeGeo.translate(0, 0.65, 0);

  const fronds = [
    { rotY: -0.62, tilt: 0.14, scale: 0.92, y: 0.02 },
    { rotY: -0.25, tilt: 0.22, scale: 1.06, y: 0.05 },
    { rotY: 0.08, tilt: 0.16, scale: 1.12, y: 0.03 },
    { rotY: 0.42, tilt: 0.24, scale: 0.98, y: 0.06 },
    { rotY: 0.74, tilt: 0.12, scale: 0.84, y: 0.02 },
  ];

  for (const f of fronds) {
    const m = new THREE.Mesh(planeGeo, frondMat);
    m.rotation.order = 'YXZ';
    m.rotation.y = f.rotY;
    m.rotation.x = Math.PI / 2 - f.tilt;
    m.position.y = f.y;
    m.scale.setScalar(f.scale);
    group.add(m);
  }

  // Cluster of glossy red winter holly berries nestled at base of pine sprigs
  const berryGeo = new THREE.SphereGeometry(0.055, 12, 10);
  const offsets = [
    [0.02, 0.08, 0.14],
    [-0.08, 0.07, 0.20],
    [0.10, 0.07, 0.22],
    [0.01, 0.12, 0.21],
  ];
  for (const [bx, by, bz] of offsets) {
    const b = new THREE.Mesh(berryGeo, berryMat);
    b.position.set(bx, by, bz);
    group.add(b);
  }

  return group;
}

export class OpeningCardDiorama {
  constructor({ config, tableY = -1.44, isLowPower = false }) {
    this.config = config;
    this.tableY = tableY;
    this.isLowPower = isLowPower;

    this.root = new THREE.Group();
    this.fadeMaterials = [];
    this.tableLights = [];
    this.bokehSprites = [];
    this.ambientDust = null;

    this._buildTableAndBokeh();
    this._buildHardcoverCard();
    this._buildTableProps();
    this._buildStarTrailAndSpill();
  }

  _registerFade(mat, baseOpacity = 1.0) {
    mat.transparent = true;
    mat.userData.baseOpacity = baseOpacity;
    this.fadeMaterials.push(mat);
    return mat;
  }

  _buildTableAndBokeh() {
    // Radial alpha-feathered velvet evening table (zero hard horizon line!)
    const maskSize = 256;
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = maskSize;
    maskCanvas.height = maskSize;
    const mctx = maskCanvas.getContext('2d');
    const mg = mctx.createRadialGradient(
      maskSize / 2,
      maskSize / 2,
      maskSize * 0.14,
      maskSize / 2,
      maskSize / 2,
      maskSize * 0.48
    );
    mg.addColorStop(0, '#ffffff');
    mg.addColorStop(0.55, '#bbbbbb');
    mg.addColorStop(0.84, '#242424');
    mg.addColorStop(1, '#000000');
    mctx.fillStyle = mg;
    mctx.fillRect(0, 0, maskSize, maskSize);
    const tableAlpha = new THREE.CanvasTexture(maskCanvas);

    const tableMat = this._registerFade(
      new THREE.MeshStandardMaterial({
        color: 0x0a1c14,
        roughness: 0.90,
        metalness: 0.04,
        alphaMap: tableAlpha,
      }),
      0.96
    );
    const table = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 11.5), tableMat);
    table.rotation.x = -Math.PI / 2;
    table.position.set(0, this.tableY - 0.02, 0.25);
    table.receiveShadow = true;
    this.root.add(table);

    // Rich warm golden bokeh night sky behind the opened card
    const bokehTex = createSoftBokehTexture();
    const warmTex = createSoftBokehTexture('rgba(255, 224, 152, 0.95)', 'rgba(235, 162, 74, 0.28)');
    const bokehCount = this.isLowPower ? 28 : 48;

    for (let i = 0; i < bokehCount; i++) {
      const baseOp = 0.28 + (i % 5) * 0.10;
      const mat = this._registerFade(
        new THREE.SpriteMaterial({
          map: i % 3 === 0 ? warmTex : bokehTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: baseOp,
        }),
        baseOp
      );
      const sp = new THREE.Sprite(mat);
      const x = ((i * 2.17) % 12.6) - 6.3;
      const y = -0.3 + ((i * 1.31) % 4.3);
      const z = -3.1 - ((i * 1.13) % 4.0);
      const s = 0.34 + (i % 6) * 0.18;
      sp.position.set(x, y, z);
      sp.scale.set(s, s, 1);
      sp.renderOrder = 2;
      this.root.add(sp);
      this.bokehSprites.push({ sprite: sp, baseY: y, phase: i * 0.83, baseOpacity: baseOp });
    }

    // Subtle floating 3D champagne gold dust motes drifting across the cover & open book!
    const dustCount = this.isLowPower ? 36 : 72;
    const dustPos = new Float32Array(dustCount * 3);
    const dustSeeds = [];
    for (let i = 0; i < dustCount; i++) {
      const bx = ((i * 1.73) % 7.6) - 3.8;
      const by = this.tableY + 0.18 + ((i * 0.91) % 3.2);
      const bz = ((i * 1.39) % 5.2) - 2.6;
      dustPos[i * 3] = bx;
      dustPos[i * 3 + 1] = by;
      dustPos[i * 3 + 2] = bz;
      dustSeeds.push({ bx, by, bz, phase: i * 1.17, speed: 0.4 + (i % 4) * 0.16 });
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = this._registerFade(
      new THREE.PointsMaterial({
        map: bokehTex,
        color: 0xffe9b5,
        size: 0.085,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      0.65
    );
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    dustPoints.renderOrder = 18;
    this.root.add(dustPoints);
    this.ambientDust = { geo: dustGeo, pos: dustPos, seeds: dustSeeds };
  }

  _buildHardcoverCard() {
    this.cardW = 2.65;
    this.cardH = 3.30;
    this.pageThick = 0.048;

    const frontTex = createFrontCoverTexture(this.config.year);
    const innerLeftTex = createInnerLeftPageTexture();
    const innerRightTex = createInnerRightPageTexture(this.config);

    const edgeCreamMat = this._registerFade(
      new THREE.MeshStandardMaterial({ color: 0xefe3ce, roughness: 0.65, metalness: 0.06 }),
      1.0
    );
    const backPineMat = this._registerFade(
      new THREE.MeshStandardMaterial({ color: 0x0e2a1f, roughness: 0.72, metalness: 0.08 }),
      1.0
    );
    const frontCoverMat = this._registerFade(
      new THREE.MeshStandardMaterial({
        map: frontTex,
        roughness: 0.34,
        metalness: 0.28,
      }),
      1.0
    );
    const innerLeftMat = this._registerFade(
      new THREE.MeshStandardMaterial({
        map: innerLeftTex,
        roughness: 0.64,
        metalness: 0.04,
      }),
      1.0
    );
    const innerRightMat = this._registerFade(
      new THREE.MeshStandardMaterial({
        map: innerRightTex,
        roughness: 0.64,
        metalness: 0.04,
      }),
      1.0
    );
    this.innerRightMat = innerRightMat;
    this.currentLang = 'en';

    this.bookGroup = new THREE.Group();
    this.bookGroup.position.set(-this.cardW * 0.5, this.tableY + this.pageThick * 0.5, 0.14);
    this.root.add(this.bookGroup);

    const rightGeo = new THREE.BoxGeometry(this.cardW, this.pageThick, this.cardH);
    const rightMesh = new THREE.Mesh(rightGeo, [
      edgeCreamMat,
      edgeCreamMat,
      innerRightMat,
      backPineMat,
      edgeCreamMat,
      edgeCreamMat,
    ]);
    rightMesh.position.set(this.cardW * 0.5, 0, 0);
    rightMesh.castShadow = true;
    rightMesh.receiveShadow = true;
    this.bookGroup.add(rightMesh);

    const spineMat = this._registerFade(
      new THREE.MeshStandardMaterial({ color: 0xd5ac62, metalness: 0.82, roughness: 0.26 }),
      1.0
    );
    const spine = new THREE.Mesh(
      new THREE.CylinderGeometry(this.pageThick * 0.62, this.pageThick * 0.62, this.cardH * 1.005, 12),
      spineMat
    );
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, this.pageThick * 0.45, 0);
    this.bookGroup.add(spine);

    this.coverPivot = new THREE.Group();
    this.coverPivot.position.set(0, this.pageThick, 0);
    this.bookGroup.add(this.coverPivot);

    const coverGeo = new THREE.BoxGeometry(this.cardW, this.pageThick, this.cardH);
    const coverMesh = new THREE.Mesh(coverGeo, [
      edgeCreamMat,
      edgeCreamMat,
      frontCoverMat,
      innerLeftMat,
      edgeCreamMat,
      edgeCreamMat,
    ]);
    coverMesh.position.set(this.cardW * 0.5, this.pageThick * 0.5, 0);
    coverMesh.castShadow = true;
    coverMesh.receiveShadow = true;
    this.coverPivot.add(coverMesh);

    // Subtle traveling diagonal champagne-gold foil sheen gliding gently across closed cover!
    this.coverSheenMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 1 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float sweep = fract(uTime * 0.22) * 2.4 - 0.7;
          float diag = vUv.x * 0.75 + vUv.y * 0.55;
          float band = exp(-pow((diag - sweep) * 7.5, 2.0));
          float edgeMask = smoothstep(0.02, 0.12, vUv.x) * smoothstep(0.02, 0.12, 1.0 - vUv.x)
                         * smoothstep(0.02, 0.12, vUv.y) * smoothstep(0.02, 0.12, 1.0 - vUv.y);
          float alpha = band * edgeMask * 0.26 * uOpacity;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(1.0, 0.94, 0.76, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coverSheen = new THREE.Mesh(new THREE.PlaneGeometry(this.cardW * 0.96, this.cardH * 0.96), this.coverSheenMat);
    coverSheen.rotation.x = -Math.PI / 2;
    coverSheen.position.set(this.cardW * 0.5, this.pageThick + 0.004, 0);
    coverSheen.renderOrder = 15;
    this.coverPivot.add(coverSheen);

    // Star launch flare ring pulsing gently right beneath the 3D cover star as opening begins!
    this.starFlareRing = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.34, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffe8a8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.starFlareRing.rotation.x = -Math.PI / 2;
    this.starFlareRing.position.set(this.cardW * 0.5, this.pageThick + 0.012, (0.43 - 0.5) * this.cardH);
    this.starFlareRing.renderOrder = 16;
    this.coverPivot.add(this.starFlareRing);

    this.coverStarSocket = new THREE.Object3D();
    this.coverStarSocket.position.set(this.cardW * 0.5, this.pageThick + 0.048, (0.43 - 0.5) * this.cardH);
    this.coverPivot.add(this.coverStarSocket);
  }

  _buildTableProps() {
    // Lush feathery botanical pine frond sprigs + crimson holly berries
    const frondTex = createPineFrondSpriteTexture();
    const frondMat = this._registerFade(
      new THREE.MeshStandardMaterial({
        map: frondTex,
        alphaTest: 0.14,
        roughness: 0.78,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
      1.0
    );
    const berryMat = this._registerFade(
      new THREE.MeshStandardMaterial({ color: 0xa81f28, roughness: 0.22, metalness: 0.18 }),
      1.0
    );

    const sprigConfigs = [
      { pos: [-3.15, this.tableY + 0.02, -2.05], rotY: -0.58, scale: 1.25 },
      { pos: [3.12, this.tableY + 0.02, -2.12], rotY: -2.42, scale: 1.32 },
      { pos: [-3.25, this.tableY + 0.02, 1.92], rotY: 0.56, scale: 1.18 },
      { pos: [3.18, this.tableY + 0.02, 1.82], rotY: 2.42, scale: 1.24 },
    ];
    for (const sc of sprigConfigs) {
      const cluster = createBotanicalPineCluster(frondMat, berryMat);
      cluster.position.set(...sc.pos);
      cluster.rotation.y = sc.rotY;
      cluster.scale.setScalar(sc.scale);
      this.root.add(cluster);
    }

    const redBaubleMat = this._registerFade(
      new THREE.MeshStandardMaterial({ color: 0xa41f28, metalness: 0.42, roughness: 0.12 }),
      1.0
    );
    const goldBaubleMat = this._registerFade(
      new THREE.MeshStandardMaterial({ color: 0xe8c57e, metalness: 0.92, roughness: 0.14 }),
      1.0
    );
    const capMat = this._registerFade(
      new THREE.MeshStandardMaterial({ color: 0xd8b26a, metalness: 0.88, roughness: 0.24 }),
      1.0
    );

    const baubles = [
      { pos: [3.16, this.tableY + 0.32, 0.86], r: 0.32, mat: redBaubleMat },
      { pos: [2.96, this.tableY + 0.19, 1.46], r: 0.19, mat: goldBaubleMat },
      { pos: [-3.04, this.tableY + 0.27, -1.58], r: 0.27, mat: redBaubleMat },
      { pos: [-2.40, this.tableY + 0.21, -2.00], r: 0.21, mat: goldBaubleMat },
      { pos: [3.26, this.tableY + 0.22, -1.46], r: 0.22, mat: goldBaubleMat },
    ];
    for (const b of baubles) {
      const g = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(b.r, 24, 18), b.mat);
      sphere.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(b.r * 0.22, b.r * 0.26, b.r * 0.24, 12), capMat);
      cap.position.y = b.r * 0.98;
      g.add(sphere, cap);
      g.position.set(...b.pos);
      g.rotation.z = b.pos[0] > 0 ? -0.38 : 0.32;
      g.rotation.x = 0.22;
      this.root.add(g);
    }

    const lightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.1, this.tableY + 0.11, -2.18),
      new THREE.Vector3(-0.7, this.tableY + 0.08, -2.28),
      new THREE.Vector3(1.85, this.tableY + 0.09, -2.05),
      new THREE.Vector3(3.05, this.tableY + 0.09, -0.75),
      new THREE.Vector3(2.96, this.tableY + 0.08, 0.42),
      new THREE.Vector3(3.45, this.tableY + 0.08, 1.65),
    ]);
    const wireMat = this._registerFade(
      new THREE.MeshStandardMaterial({ color: 0xa48040, metalness: 0.72, roughness: 0.38 }),
      0.92
    );
    const wire = new THREE.Mesh(new THREE.TubeGeometry(lightCurve, 72, 0.008, 6, false), wireMat);
    this.root.add(wire);

    const haloTex = createSoftBokehTexture('rgba(255, 248, 224, 1)', 'rgba(255, 200, 108, 0.38)');
    const bulbGeo = new THREE.SphereGeometry(0.026, 8, 8);
    const bulbCount = this.isLowPower ? 14 : 24;

    for (let i = 0; i < bulbCount; i++) {
      const pt = lightCurve.getPointAt((i + 0.5) / bulbCount);
      const bMat = this._registerFade(
        new THREE.MeshStandardMaterial({
          color: 0xffebb8,
          emissive: new THREE.Color(0xffca6b),
          emissiveIntensity: 2.3,
          roughness: 0.2,
        }),
        1.0
      );
      const bulb = new THREE.Mesh(bulbGeo, bMat);
      bulb.position.copy(pt);
      this.root.add(bulb);

      const hMat = this._registerFade(
        new THREE.SpriteMaterial({
          map: haloTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.68,
        }),
        0.68
      );
      const halo = new THREE.Sprite(hMat);
      halo.position.copy(pt);
      halo.scale.set(0.30, 0.30, 1);
      halo.renderOrder = 8;
      this.root.add(halo);
      this.tableLights.push({ halo, phase: i * 0.91, baseOpacity: 0.68 });
    }
  }

  _buildStarTrailAndSpill() {
    // 1. Richer golden comet trail streaming behind the rising & descending 3D star
    const count = this.isLowPower ? 48 : 96;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = -10;
      positions[i * 3 + 2] = 0;
      sizes[i] = 0.055 + (1 - i / count) * 0.115;
      alphas[i] = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const tex = createSoftBokehTexture('rgba(255, 250, 224, 1)', 'rgba(246, 205, 118, 0.42)');
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uOpacity: { value: 1.0 },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aAlpha;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (360.0 / max(1.2, -mv.z)), 1.5, 30.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uOpacity;
        varying float vAlpha;
        void main() {
          vec4 c = texture2D(uMap, gl_PointCoord);
          float a = c.a * vAlpha * uOpacity;
          if (a < 0.02) discard;
          gl_FragColor = vec4(c.rgb, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.starTrailPoints = new THREE.Points(geo, mat);
    this.starTrailPoints.renderOrder = 26;
    this.starTrailPoints.frustumCulled = false;
    this.root.add(this.starTrailPoints);

    this.trailData = { geo, mat, positions, alphas, count, history: [] };

    // 2. Treasure-chest golden stardust embers spilling up from the card fold as the cover opens!
    const spillCount = this.isLowPower ? 38 : 76;
    const spillPos = new Float32Array(spillCount * 3);
    const spillSeeds = Array.from({ length: spillCount }, (_, i) => ({
      x0: ((i % 7) - 3) * 0.14,
      z0: ((i * 0.53) % 2.4) - 1.2,
      vx: (((i * 3.17) % 2) - 1) * 0.58,
      vy: 0.72 + (i % 6) * 0.24,
      vz: (((i * 1.91) % 2) - 1) * 0.48,
      delay: (i / spillCount) * 0.48,
    }));
    const spillGeo = new THREE.BufferGeometry();
    spillGeo.setAttribute('position', new THREE.BufferAttribute(spillPos, 3));
    const spillMat = new THREE.PointsMaterial({
      map: tex,
      color: 0xffe8a8,
      size: 0.13,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spillPoints = new THREE.Points(spillGeo, spillMat);
    spillPoints.renderOrder = 25;
    spillPoints.frustumCulled = false;
    this.root.add(spillPoints);
    this.spillData = { points: spillPoints, geo: spillGeo, mat: spillMat, pos: spillPos, seeds: spillSeeds };
  }

  getCoverStarWorldTransform(targetPos, targetQuat) {
    this.root.updateMatrixWorld(true);
    this.coverStarSocket.getWorldPosition(targetPos);
    this.coverStarSocket.getWorldQuaternion(targetQuat);
  }

  update({ openProgress, openingTime = 0, fadeOpacity, elapsed, starWorldPos, starTrailActive }) {
    this.root.visible = fadeOpacity > 0.005;
    if (!this.root.visible) return;

    const easeOpen =
      openProgress < 0.5
        ? 4 * openProgress * openProgress * openProgress
        : 1 - Math.pow(-2 * openProgress + 2, 3) / 2;

    this.coverPivot.rotation.z = easeOpen * (Math.PI * 0.985);
    this.bookGroup.position.x = THREE.MathUtils.lerp(-this.cardW * 0.5, 0, easeOpen);
    this.bookGroup.rotation.y = THREE.MathUtils.lerp(-0.08, 0.0, easeOpen);

    // Subtle idle foil shimmer on closed cover (fades cleanly as cover lifts)
    if (this.coverSheenMat) {
      this.coverSheenMat.uniforms.uTime.value = elapsed;
      this.coverSheenMat.uniforms.uOpacity.value = Math.max(0, 1 - openProgress * 2.5) * fadeOpacity;
    }

    // Star ignition golden pulse ring right as user opens the card (t = 0.05s .. 0.95s)
    if (this.starFlareRing) {
      const pFlare = THREE.MathUtils.clamp((openingTime - 0.04) / 0.85, 0, 1);
      if (openingTime > 0.04 && pFlare < 1) {
        this.starFlareRing.visible = true;
        this.starFlareRing.scale.setScalar(1 + pFlare * 3.8);
        this.starFlareRing.material.opacity = Math.sin(pFlare * Math.PI) * 0.85 * fadeOpacity;
      } else {
        this.starFlareRing.visible = false;
      }
    }

    // Golden stardust spill rising from inside the opening card fold (t = 0.35s .. 2.8s)
    if (this.spillData) {
      const sd = this.spillData;
      const spillActive = openingTime > 0.32 && openingTime < 3.1;
      sd.points.visible = spillActive;
      if (spillActive) {
        const globalP = THREE.MathUtils.clamp((openingTime - 0.32) / 2.6, 0, 1);
        sd.mat.opacity = Math.sin(globalP * Math.PI) * 0.88 * fadeOpacity;
        for (let i = 0; i < sd.seeds.length; i++) {
          const s = sd.seeds[i];
          const lt = Math.max(0, openingTime - 0.32 - s.delay);
          sd.pos[i * 3] = s.x0 + s.vx * lt;
          sd.pos[i * 3 + 1] = this.tableY + 0.12 + s.vy * lt - 0.16 * lt * lt;
          sd.pos[i * 3 + 2] = s.z0 + s.vz * lt;
        }
        sd.geo.attributes.position.needsUpdate = true;
      }
    }

    for (let i = 0; i < this.fadeMaterials.length; i++) {
      const m = this.fadeMaterials[i];
      m.opacity = (m.userData.baseOpacity ?? 1.0) * fadeOpacity;
    }

    for (let i = 0; i < this.bokehSprites.length; i++) {
      const b = this.bokehSprites[i];
      b.sprite.position.y = b.baseY + Math.sin(elapsed * 0.55 + b.phase) * 0.14;
      b.sprite.material.opacity =
        b.baseOpacity * (0.78 + 0.22 * Math.sin(elapsed * 1.1 + b.phase)) * fadeOpacity;
    }

    if (this.ambientDust) {
      const { geo, pos, seeds } = this.ambientDust;
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        pos[i * 3] = s.bx + Math.sin(elapsed * s.speed + s.phase) * 0.18;
        pos[i * 3 + 1] = s.by + Math.cos(elapsed * s.speed * 0.8 + s.phase) * 0.14;
        pos[i * 3 + 2] = s.bz + Math.sin(elapsed * s.speed * 0.7 + s.phase) * 0.14;
      }
      geo.attributes.position.needsUpdate = true;
    }

    for (let i = 0; i < this.tableLights.length; i++) {
      const l = this.tableLights[i];
      const tw = 0.65 + 0.35 * Math.sin(elapsed * 2.1 + l.phase);
      l.halo.material.opacity = l.baseOpacity * tw * fadeOpacity;
      const sc = 0.26 + tw * 0.10;
      l.halo.scale.set(sc, sc, 1);
    }

    if (this.trailData) {
      const { geo, mat, positions, alphas, count, history } = this.trailData;
      mat.uniforms.uOpacity.value = fadeOpacity;

      if (starTrailActive && starWorldPos) {
        // Emit 2 golden comet particles per update for a lush dense stardust stream
        for (let k = 0; k < 2; k++) {
          history.unshift({
            x: starWorldPos.x + (Math.random() - 0.5) * 0.14,
            y: starWorldPos.y + (Math.random() - 0.5) * 0.14,
            z: starWorldPos.z + (Math.random() - 0.5) * 0.14,
            age: 0,
          });
        }
        while (history.length > count) history.pop();
      }

      for (let i = 0; i < count; i++) {
        const h = history[i];
        if (h) {
          h.age += 0.022;
          h.y -= 0.0045;
          positions[i * 3] = h.x;
          positions[i * 3 + 1] = h.y;
          positions[i * 3 + 2] = h.z;
          const life = Math.max(0, 1 - i / count) * Math.max(0, 1 - h.age * 0.8);
          alphas[i] = starTrailActive ? life * 0.94 : life * 0.42;
        } else {
          alphas[i] = 0;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aAlpha.needsUpdate = true;
    }
  }

  setLanguage(lang, customLetter = this.customLetter) {
    if (!this.innerRightMat) return;
    const letterKey = customLetter ? `${customLetter.to || ''}|${customLetter.heading || ''}` : '';
    if (lang === this.currentLang && letterKey === this.lastLetterKey) return;
    this.currentLang = lang;
    this.customLetter = customLetter || null;
    this.lastLetterKey = letterKey;
    const oldMap = this.innerRightMat.map;
    this.innerRightMat.map = createInnerRightPageTexture(this.config, lang, this.customLetter);
    this.innerRightMat.needsUpdate = true;
    if (oldMap) oldMap.dispose();
  }

  resetTrail() {
    if (this.trailData) {
      this.trailData.history.length = 0;
      this.trailData.alphas.fill(0);
      this.trailData.geo.attributes.aAlpha.needsUpdate = true;
    }
  }
}
