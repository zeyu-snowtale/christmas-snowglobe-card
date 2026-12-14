import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { OpeningCardDiorama } from './openingDiorama.js';
import { SEAL_THEMES } from './letterShare.js';

const GLOBE_CENTER_Y = 0.24;
const GLOBE_RADIUS = 1.62;
const TARGET_Y = -0.04;
const FRONT_CAMERA_POS = new THREE.Vector3(0, 0.52, 7.35);
const TABLE_Y = -1.44;
export const OPENING_DURATION = 9.0;

export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return (
      Boolean(window.WebGL2RenderingContext && canvas.getContext('webgl2')) ||
      Boolean(
        window.WebGLRenderingContext &&
          (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
      )
    );
  } catch {
    return false;
  }
}

function smooth01(t, a, b) {
  const x = THREE.MathUtils.clamp((t - a) / Math.max(0.0001, b - a), 0, 1);
  return x * x * (3 - 2 * x);
}

function easeOutBack(x) {
  const c1 = 1.55;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function createProceduralEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0c1e18);

  const panels = [
    { pos: [6, 7, 6], size: [7, 5], color: 0xfff3dc, intensity: 2.3 },
    { pos: [-7, 5, 4], size: [6, 4.5], color: 0xffe4b8, intensity: 1.5 },
    { pos: [0, 9, -2], size: [8, 8], color: 0xfff8ec, intensity: 1.2 },
    { pos: [-4, 4, -7], size: [6.5, 4], color: 0xf6d396, intensity: 1.55 },
    { pos: [5, 2, -6], size: [5, 3.5], color: 0xd9e8df, intensity: 0.95 },
    { pos: [0, -6, 0], size: [12, 12], color: 0x1a3a2d, intensity: 0.65 },
  ];

  const disposable = [];
  for (const p of panels) {
    const geo = new THREE.PlaneGeometry(p.size[0], p.size[1]);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color).multiplyScalar(p.intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...p.pos);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    disposable.push(geo, mat);
  }

  const envRT = pmrem.fromScene(envScene, 0.035);
  for (const item of disposable) item.dispose();
  pmrem.dispose();
  return envRT;
}

function createSoftGlowTexture(innerHex, midHex) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerHex);
  g.addColorStop(0.32, midHex);
  g.addColorStop(1, 'rgba(255, 215, 130, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowflakeTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.38, 'rgba(248, 252, 255, 0.88)');
  g.addColorStop(0.72, 'rgba(232, 242, 248, 0.28)');
  g.addColorStop(1, 'rgba(232, 242, 248, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(c - Math.cos(a) * 14, c - Math.sin(a) * 14);
    ctx.lineTo(c + Math.cos(a) * 14, c + Math.sin(a) * 14);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFrostBumpTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73.13) % size;
    const y = (i * 151.7) % size;
    const v = 100 + ((i * 29) % 140);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createFlockedBoughTexture() {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Subtle woody stem down center
  ctx.strokeStyle = '#2a2117';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 10);
  ctx.lineTo(w * 0.5, 22);
  ctx.stroke();

  // Dense layered spruce needles radiating outward from stem -> rich, feathery, soft botanical bough!
  for (let i = 0; i < 210; i++) {
    const t = i / 209;
    const y = h - 16 - t * (h - 38);
    const widthProfile = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92);
    const len = 24 + widthProfile * 92 + Math.sin(i * 5.3) * 10;
    const side = i % 2 === 0 ? -1 : 1;
    const endX = w * 0.5 + side * len;
    const endY = y - 16 - widthProfile * 18;

    // Deeper forest pine near stem, lush emerald mid-needles
    const col = i % 4 === 0 ? '#2b6a4b' : i % 3 === 0 ? '#1d543a' : '#123b28';
    ctx.strokeStyle = col;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y);
    ctx.quadraticCurveTo(w * 0.5 + side * len * 0.45, y - 4, endX, endY);
    ctx.stroke();

    // Soft velvety white snow flocking kissing the outer pine tips!
    if (t > 0.24 && (i % 3 === 0 || t > 0.68)) {
      const snowStart = 0.54 + (i % 3) * 0.08;
      ctx.strokeStyle = t > 0.74 ? 'rgba(244, 249, 247, 0.90)' : 'rgba(229, 240, 236, 0.72)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + side * len * snowStart, y - 10 * snowStart);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }
  }

  // Soft snow tuft cap right on the outer bough tip
  const tipGrad = ctx.createRadialGradient(w * 0.5, 34, 4, w * 0.5, 38, 46);
  tipGrad.addColorStop(0, 'rgba(248, 252, 250, 0.85)');
  tipGrad.addColorStop(0.55, 'rgba(232, 242, 238, 0.32)');
  tipGrad.addColorStop(1, 'rgba(232, 242, 238, 0)');
  ctx.fillStyle = tipGrad;
  ctx.beginPath();
  ctx.arc(w * 0.5, 38, 46, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBoughFrondGeometry() {
  // Arched cross-ribbed 3D pine frond (two subtly pitched curved wings meeting at a central spine)
  // Built as a clean low-poly 3D frond so InstancedMesh renders 240 lush boughs in ONE draw call!
  const geo = new THREE.PlaneGeometry(0.42, 0.48, 2, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = (y + 0.24) / 0.48; // 0 at stem base -> 1 at outer tip
    // Natural upward-then-graceful-droop bough arch + slight V-cup across width
    const archZ = Math.sin(t * Math.PI) * 0.055 - t * t * 0.065;
    const cupZ = -Math.abs(x) * 0.14;
    pos.setZ(i, archZ + cupZ);
  }
  geo.translate(0, 0.20, 0);
  geo.computeVertexNormals();
  return geo;
}

function createPlaqueTexture(yearText) {
  const w = 512;
  const h = 112;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#c8a05a');
  bg.addColorStop(0.45, '#f0d8a2');
  bg.addColorStop(1, '#b58a44');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#5a3f1a';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  ctx.fillStyle = '#3b2810';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 30px Georgia, "Times New Roman", serif';
  ctx.fillText(`CHRISTMAS  ${yearText || '2026'}`, w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createMedallionBackTexture(numeral) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  const g = ctx.createRadialGradient(c * 0.78, c * 0.72, 10, c, c, c);
  g.addColorStop(0, '#f3dfa9');
  g.addColorStop(0.55, '#d4af6a');
  g.addColorStop(1, '#9d7536');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(84, 58, 22, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, 106, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 246, 220, 0.48)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(c, c, 94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(92, 62, 22, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 44, c + Math.sin(a) * 44);
    ctx.lineTo(c + Math.cos(a) * 86, c + Math.sin(a) * 86);
    ctx.stroke();
  }

  ctx.fillStyle = '#4c3312';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 44px Georgia, serif';
  ctx.fillText(numeral || 'I', c, c + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCircularPhotoTexture(img, focalPoint = { x: 0.5, y: 0.5 }, maxAnisotropy = 4) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#efe6d5';
  ctx.fillRect(0, 0, size, size);

  const nw = img.naturalWidth || img.width || size;
  const nh = img.naturalHeight || img.height || size;
  const cropSize = Math.min(nw, nh);

  const fx = THREE.MathUtils.clamp(focalPoint?.x ?? 0.5, 0, 1);
  const fy = THREE.MathUtils.clamp(focalPoint?.y ?? 0.5, 0, 1);
  const sx = Math.max(0, Math.min(nw - cropSize, nw * fx - cropSize / 2));
  const sy = Math.max(0, Math.min(nh - cropSize, nh * fy - cropSize / 2));

  ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size);

  const vig = ctx.createRadialGradient(size / 2, size / 2, size * 0.38, size / 2, size / 2, size * 0.51);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.86, 'rgba(30,20,10,0.08)');
  vig.addColorStop(1, 'rgba(30,20,10,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createPlaceholderPhotoTexture(numeral) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 110, 15, 128, 128, 128);
  g.addColorStop(0, '#305445');
  g.addColorStop(1, '#142920');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#e4c995';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 56px Georgia, serif';
  ctx.fillText(numeral || 'I', 128, 130);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOrigamiPetalTexture(isPrimary) {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Cream-gold paper backing
  ctx.fillStyle = '#f2e6cf';
  ctx.fillRect(0, 0, w, h);

  // Outer gold foil border chevron
  ctx.fillStyle = '#d9b56e';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 10);
  ctx.lineTo(w - 14, h * 0.62);
  ctx.lineTo(w * 0.5, h - 10);
  ctx.lineTo(14, h * 0.62);
  ctx.closePath();
  ctx.fill();

  // Inner cream trim
  ctx.fillStyle = '#f5ecd9';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 28);
  ctx.lineTo(w - 30, h * 0.62);
  ctx.lineTo(w * 0.5, h - 24);
  ctx.lineTo(30, h * 0.62);
  ctx.closePath();
  ctx.fill();

  // Deep forest-pine pleated interior diamond (two shaded halves for crisp origami fold!)
  ctx.fillStyle = isPrimary ? '#164532' : '#1e543d';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 48);
  ctx.lineTo(w * 0.5, h - 40);
  ctx.lineTo(48, h * 0.62);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isPrimary ? '#0e3223' : '#15422f';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 48);
  ctx.lineTo(w - 48, h * 0.62);
  ctx.lineTo(w * 0.5, h - 40);
  ctx.closePath();
  ctx.fill();

  // Fine gold central ridge line
  ctx.strokeStyle = '#ebd199';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 22);
  ctx.lineTo(w * 0.5, h - 22);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildOrigamiPetalGeometry(length = 0.86, halfWidth = 0.24, ridgeHeight = 0.085) {
  // Sculpted 3D pitched origami kite petal extending from z = 0 (inner collar) outward to z = +length (pointed tip)
  // Top two sloped facets + underside base for clean 360° viewing
  const baseL = [ -halfWidth * 0.68, -0.02, 0 ];
  const baseR = [  halfWidth * 0.68, -0.02, 0 ];
  const baseC = [  0, ridgeHeight * 0.72, 0 ];
  const midL  = [ -halfWidth, -0.06, length * 0.54 ];
  const midR  = [  halfWidth, -0.06, length * 0.54 ];
  const midC  = [  0, ridgeHeight, length * 0.48 ];
  const tip   = [  0, -0.11, length ];

  const verts = [
    // Left upper slope
    ...baseC, ...baseL, ...midL,
    ...baseC, ...midL, ...midC,
    ...midC, ...midL, ...tip,
    // Right upper slope
    ...baseC, ...midC, ...midR,
    ...baseC, ...midR, ...baseR,
    ...midC, ...tip, ...midR,
    // Underside solid back
    ...baseL, ...baseR, ...midR,
    ...baseL, ...midR, ...midL,
    ...midL, ...midR, ...tip,
  ];

  // Clean matching UV coordinates (u across width, v=1 at inner base, v=0 at pointed tip)
  const uvs = [
    0.5, 0.95,  0.12, 0.95,  0.04, 0.38,
    0.5, 0.95,  0.04, 0.38,  0.5, 0.42,
    0.5, 0.42,  0.04, 0.38,  0.5, 0.04,

    0.5, 0.95,  0.5, 0.42,   0.96, 0.38,
    0.5, 0.95,  0.96, 0.38,  0.88, 0.95,
    0.5, 0.42,  0.5, 0.04,   0.96, 0.38,

    0.12, 0.95, 0.88, 0.95,  0.96, 0.38,
    0.12, 0.95, 0.96, 0.38,  0.04, 0.38,
    0.04, 0.38, 0.96, 0.38,  0.5, 0.04,
  ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function buildFacetedStarGeometry(outerR = 0.21, innerR = 0.088, depth = 0.068) {
  const points = 5;
  const verts = [];
  const frontApex = [0, 0, depth];
  const backApex = [0, 0, -depth];

  const ring = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points + Math.PI / 2;
    ring.push([Math.cos(a) * r, Math.sin(a) * r, 0]);
  }

  for (let i = 0; i < ring.length; i++) {
    const curr = ring[i];
    const next = ring[(i + 1) % ring.length];
    verts.push(...frontApex, ...curr, ...next);
    verts.push(...backApex, ...next, ...curr);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildGiftBox({ width, height, depth, boxMat, ribbonMat, interactive = false }) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.82, depth), boxMat);
  body.position.y = height * 0.41;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const rw = Math.min(width, depth) * 0.18;
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(width * 1.07, height * 0.82, rw), ribbonMat);
  rib1.position.y = height * 0.41;
  group.add(rib1);

  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(rw, height * 0.82, depth * 1.07), ribbonMat);
  rib2.position.y = height * 0.41;
  group.add(rib2);

  // Hinged lid assembly (pivots along back edge -depth/2 so interactive secret gifts genuinely pop open!)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, height * 0.82, -depth * 0.52);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0, depth * 0.52);

  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(width * 1.08, height * 0.24, depth * 1.08),
    boxMat
  );
  lid.position.y = height * 0.08;
  lid.castShadow = true;
  lid.receiveShadow = true;
  lidGroup.add(lid);

  const lidRib1 = new THREE.Mesh(new THREE.BoxGeometry(width * 1.11, height * 0.255, rw), ribbonMat);
  lidRib1.position.y = height * 0.08;
  const lidRib2 = new THREE.Mesh(new THREE.BoxGeometry(rw, height * 0.255, depth * 1.11), ribbonMat);
  lidRib2.position.y = height * 0.08;
  lidGroup.add(lidRib1, lidRib2);

  const bowY = height * 0.22;
  const loopGeo = new THREE.TorusGeometry(rw * 0.95, rw * 0.28, 8, 16);
  for (const dir of [-1, 1]) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.position.set(dir * rw * 0.85, bowY + rw * 0.25, 0);
    loop.rotation.set(0.32, dir * 0.35, dir * 0.48);
    loop.scale.set(1.1, 0.72, 0.8);
    lidGroup.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(rw * 0.42, 10, 8), ribbonMat);
  knot.position.set(0, bowY + rw * 0.08, 0);
  lidGroup.add(knot);

  lidPivot.add(lidGroup);
  group.add(lidPivot);

  let innerGlow = null;
  if (interactive) {
    // Subtle warm magic glow nestled inside secret gift box when lid pops open
    innerGlow = new THREE.Mesh(
      new THREE.SphereGeometry(Math.min(width, depth) * 0.36, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffebb0,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    innerGlow.position.y = height * 0.72;
    group.add(innerGlow);
  }

  return { group, lidPivot, innerGlow };
}

function createHangingEnvelopeTexture(isBack = false) {
  const w = 512;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich warm cotton stationery paper base
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#fffaf0');
  bg.addColorStop(0.55, '#f7ecd8');
  bg.addColorStop(1, '#ebd9ba');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle cotton fiber highlight
  const sheen = ctx.createRadialGradient(w * 0.3, h * 0.25, 10, w * 0.5, h * 0.5, w * 0.7);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
  sheen.addColorStop(1, 'rgba(186, 146, 82, 0.08)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Double champagne-gold hairline border
  ctx.strokeStyle = 'rgba(196, 154, 78, 0.88)';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(196, 154, 78, 0.40)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  if (!isBack) {
    // Lower envelope side folds
    ctx.strokeStyle = 'rgba(166, 128, 66, 0.36)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, h - 16);
    ctx.lineTo(w * 0.5, h * 0.46);
    ctx.lineTo(w - 16, h - 16);
    ctx.stroke();

    // Soft cast shadow beneath the V-shaped sealed flap
    ctx.fillStyle = 'rgba(72, 48, 22, 0.12)';
    ctx.beginPath();
    ctx.moveTo(14, 22);
    ctx.lineTo(w * 0.5, h * 0.585);
    ctx.lineTo(w - 14, 22);
    ctx.closePath();
    ctx.fill();

    // Top triangular sealed flap
    const flapGrad = ctx.createLinearGradient(0, 14, 0, h * 0.56);
    flapGrad.addColorStop(0, '#fffcf6');
    flapGrad.addColorStop(1, '#f4e6cc');
    ctx.fillStyle = flapGrad;
    ctx.beginPath();
    ctx.moveTo(14, 14);
    ctx.lineTo(w * 0.5, h * 0.55);
    ctx.lineTo(w - 14, 14);
    ctx.closePath();
    ctx.fill();

    // Crisp gilded flap crease
    ctx.strokeStyle = 'rgba(194, 152, 76, 0.90)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, 14);
    ctx.lineTo(w * 0.5, h * 0.55);
    ctx.lineTo(w - 14, 14);
    ctx.stroke();

    // Tiny gold corner dots
    ctx.fillStyle = 'rgba(186, 144, 70, 0.68)';
    for (const [cx, cy] of [
      [58, h - 54],
      [w - 58, h - 54],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Elegant back face with delicate gold address lines
    ctx.strokeStyle = 'rgba(186, 146, 82, 0.44)';
    ctx.lineWidth = 3;
    for (const y of [h * 0.42, h * 0.56, h * 0.70]) {
      ctx.beginPath();
      ctx.moveTo(w * 0.22, y);
      ctx.lineTo(w * 0.78, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(196, 154, 78, 0.78)';
    ctx.font = 'italic 500 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★  For You  ★', w * 0.5, h * 0.24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createHangingPhotoFrameTexture(img, maxAniso = 4, photoCount = 1) {
  const w = 512;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Cream cotton museum mat
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#fffbf2');
  bg.addColorStop(1, '#efe2ca');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Outer champagne-gold trim
  ctx.strokeStyle = 'rgba(198, 158, 82, 0.92)';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Matted photo window
  const fx = 28;
  const fy = 24;
  const fw = w - 56;
  const fh = h - 48;

  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, fy, fw, fh);
  ctx.clip();

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const scale = Math.max(fw / srcW, fh / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const dx = fx + (fw - drawW) * 0.5;
  const dy = fy + (fh - drawH) * 0.5;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, drawW, drawH);

  // Subtle warm candlelit vignette at edges
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, fh * 0.35, w * 0.5, h * 0.5, fw * 0.65);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(18, 14, 8, 0.16)');
  ctx.fillStyle = vig;
  ctx.fillRect(fx, fy, fw, fh);
  ctx.restore();

  // Inner fine gold hairline frame around the photo
  ctx.strokeStyle = 'rgba(208, 168, 92, 0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(fx, fy, fw, fh);

  // Sleek champagne-gold multi-photo count badge when 2-4 photos are hung!
  if (photoCount > 1) {
    const bx = w - 126;
    const by = 36;
    const bw = 84;
    const bh = 38;
    ctx.save();
    ctx.fillStyle = 'rgba(16, 40, 30, 0.88)';
    ctx.strokeStyle = 'rgba(242, 212, 148, 0.92)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 19);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#faecc8';
    ctx.font = '600 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`★ ×${photoCount}`, bx + bw * 0.5, by + bh * 0.52);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export class SnowglobeScene {
  constructor({
    container,
    config,
    onSelectPhoto,
    onSelectStar,
    onSelectGift,
    onSelectLetter,
    onLetterAnchorUpdate,
    onWebGLError,
    getDockedRect,
    onOpeningProgress,
    onOpeningCue,
    onOpeningComplete,
  }) {
    this.container = container;
    this.config = config;
    this.onSelectPhoto = onSelectPhoto;
    this.onSelectStar = onSelectStar;
    this.onSelectGift = onSelectGift;
    this.onSelectLetter = onSelectLetter;
    this.onLetterAnchorUpdate = onLetterAnchorUpdate;
    this.onWebGLError = onWebGLError;
    this.getDockedRect = getDockedRect;
    this.onOpeningProgress = onOpeningProgress;
    this.onOpeningCue = onOpeningCue;
    this.onOpeningComplete = onOpeningComplete;

    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.isLowPower =
      window.matchMedia('(pointer: coarse)').matches ||
      (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);

    // Scene elements tracked for 3D choreography & interactions
    this.starburstPetals = [];
    this.treeTiers = [];
    this.baubleNodes = [];
    this.giftNodes = [];
    this.villageNodes = [];
    this.secretGifts = [];
    this.photoOrnaments = [];
    this.interactiveHitMeshes = [];
    this.lightNodes = [];
    this.hoveredTarget = null; // { kind: 'photo'|'gift'|'star', index?: number }
    this.openGiftIndex = -1;
    this.autoOrbitEnabled = false;
    this.snowBurstEnergy = 0;

    // Vintage miniature train & magical wish/gift burst state
    this.trainAngle = 0.55;
    this.trainSteamPuffs = [];
    this.wishBurst = null;
    this.giftSparkBurst = null;
    this.starWishEnergy = 0;
    this.firedSweepCue = false;

    // Personal hanging letter on front center of tree (eye-catching centerpiece when hung/shared!)
    this.customLetter = null;
    this.hasCustomLetter = false;
    this.hangingLetter = null;
    this.letterCelebrateEnergy = 0;
    this.currentLang = 'en';

    // Opening choreography state: 'cover' | 'opening' | 'paused' | 'entered'
    this.mode = 'cover';
    this.openingTime = 0;
    this.hasSettled = false;

    this.cameraAnim = null;
    this.pointerDownInfo = null;
    this.activePointers = new Set();

    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.timer = new THREE.Timer();
    this.timer.connect(document);

    this.disposed = false;
    this.contextLost = false;

    this._init();
  }

  get prefersReducedMotion() {
    return this.reducedMotionQuery.matches;
  }

  _init() {
    if (!isWebGLAvailable()) {
      this.onWebGLError?.('WebGL is not available in this browser.');
      return;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      this.onWebGLError?.('Could not initialize 3D WebGL context.');
      return;
    }

    this.renderer = renderer;
    const isCoarseMobile = window.matchMedia('(pointer: coarse)').matches;
    const maxDpr = isCoarseMobile ? 1.75 : 2.0;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.localClippingEnabled = true;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.className = 'snowglobe-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      'Interactive 3D Christmas snowglobe. Drag to rotate 360 degrees, scroll or pinch to zoom, and click any of the four gold photo charms on the tree.'
    );
    this.container.appendChild(canvas);
    this.canvas = canvas;

    this._onContextLost = (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.onWebGLError?.('3D graphics context was interrupted. Reload the page to restore the snowglobe.');
    };
    canvas.addEventListener('webglcontextlost', this._onContextLost, false);

    this.scene = new THREE.Scene();
    this.envRT = createProceduralEnvironment(renderer);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.92;

    const { width, height } = this._measureContainer();
    this.camera = new THREE.PerspectiveCamera(35, width / Math.max(1, height), 0.1, 45);
    this.camera.position.copy(FRONT_CAMERA_POS);
    renderer.setSize(width, height, false);

    const controls = new OrbitControls(this.camera, canvas);
    controls.target.set(0, TARGET_Y, 0);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.78;
    controls.minDistance = 4.1;
    controls.maxDistance = 9.4;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 1.6;
    controls.enabled = false; // Enabled once opening ceremony settles
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    controls.addEventListener('start', () => {
      this.cameraAnim = null;
    });
    controls.update(0);
    this.controls = controls;

    this._buildLights();

    // 1. Opening hardcover greeting card & tabletop props diorama
    this.diorama = new OpeningCardDiorama({
      config: this.config,
      tableY: TABLE_Y,
      isLowPower: this.isLowPower,
    });
    this.scene.add(this.diorama.root);

    // 2. Live 3D Snowglobe assembly (rises right out of the unfolded card!)
    this.globeRoot = new THREE.Group();
    this.scene.add(this.globeRoot);

    this._buildStarburstPedestal();
    this._buildSnowMound();
    this._buildChristmasTree();
    this._buildFairyLights();
    this._buildBaubles();
    this._buildGiftsAndLanterns();
    this._buildWinterVillage();
    this._buildVintageTrain();
    this._buildPhotoOrnaments();
    this._buildHangingLetter();
    this._buildSnowParticles();
    this._buildGoldGlitter();
    this._buildMagicBursts();
    this._buildGlassShellAndSweep();

    // Standalone flying/tree-top star so it can detach from the card cover, soar into bokeh sky, and land on the tree!
    this._buildHeroStar();

    this._bindInteractions();
    this._bindResize();

    // Start in Cover Hold pose (t = 0)
    this._applyOpeningChoreography(0, 0);

    renderer.setAnimationLoop(() => this._tick());
  }

  _measureContainer() {
    const rect = this.container.getBoundingClientRect();
    return {
      width: Math.max(260, Math.round(rect.width || window.innerWidth)),
      height: Math.max(260, Math.round(rect.height || window.innerHeight)),
    };
  }

  _buildLights() {
    const hemi = new THREE.HemisphereLight(0xfff5e4, 0x224537, 1.12);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1d8, 2.15);
    key.position.set(4.4, 6.8, 5.2);
    key.castShadow = true;
    const shadowSize = this.isLowPower ? 512 : 1024;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.near = 1.5;
    key.shadow.camera.far = 18.0;
    key.shadow.camera.left = -3.8;
    key.shadow.camera.right = 3.8;
    key.shadow.camera.top = 3.8;
    key.shadow.camera.bottom = -3.2;
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.048;
    this.scene.add(key);

    const backRim = new THREE.DirectionalLight(0xf7d89c, 1.48);
    backRim.position.set(-4.2, 4.6, -5.2);
    this.scene.add(backRim);

    const sideFill = new THREE.DirectionalLight(0xc9dff2, 0.56);
    sideFill.position.set(-5.2, 2.2, 2.8);
    this.scene.add(sideFill);

    const treeGlow = new THREE.PointLight(0xffcb7a, 3.2, 5.5, 1.5);
    treeGlow.position.set(0, 0.08, 0);
    this.scene.add(treeGlow);
    this.treeGlowLight = treeGlow;

    const starLight = new THREE.PointLight(0xffe19c, 2.2, 5.0, 1.6);
    starLight.position.set(0, 1.45, 0);
    this.scene.add(starLight);
    this.starLight = starLight;

    // Traveling champagne-gold light riding upward with the Act 3 glass sweep ring!
    const sweepLight = new THREE.PointLight(0xffe29a, 0, 4.8, 1.4);
    sweepLight.position.set(0, -0.8, 0.9);
    this.scene.add(sweepLight);
    this.sweepLight = sweepLight;
  }

  _buildStarburstPedestal() {
    this.pedestalGroup = new THREE.Group();
    const segs = this.isLowPower ? 48 : 72;

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe5c787,
      metalness: 0.88,
      roughness: 0.22,
    });
    const satinGoldMat = new THREE.MeshStandardMaterial({
      color: 0xd2ac65,
      metalness: 0.84,
      roughness: 0.32,
    });
    const pineBaseMat = new THREE.MeshStandardMaterial({
      color: 0x16392a,
      metalness: 0.22,
      roughness: 0.38,
    });
    this.sharedGoldMat = goldMat;
    this.sharedSatinGoldMat = satinGoldMat;

    // Circular turned champagne-gold rim cradling the glass dome cleanly at y = -0.95 .. -1.26
    this.platformCoreGroup = new THREE.Group();
    const collarProfile = [
      new THREE.Vector2(0.0, -1.28),
      new THREE.Vector2(1.18, -1.28),
      new THREE.Vector2(1.22, -1.21),
      new THREE.Vector2(1.16, -1.16),
      new THREE.Vector2(1.13, -1.04),
      new THREE.Vector2(1.18, -0.97),
      new THREE.Vector2(1.14, -0.92),
      new THREE.Vector2(1.07, -0.92),
      new THREE.Vector2(1.04, -0.98),
      new THREE.Vector2(0.0, -0.98),
    ];
    const collarMesh = new THREE.Mesh(new THREE.LatheGeometry(collarProfile, segs), goldMat);
    collarMesh.castShadow = true;
    collarMesh.receiveShadow = true;
    this.platformCoreGroup.add(collarMesh);

    // Subtle deep-pine recessed decorative waist band around the collar
    const waistBand = new THREE.Mesh(
      new THREE.CylinderGeometry(1.148, 1.158, 0.14, segs, 1, true),
      pineBaseMat
    );
    waistBand.position.y = -1.10;
    this.platformCoreGroup.add(waistBand);

    // Engraved champagne-brass front nameplate ("CHRISTMAS 2026") nestled on front waist
    const plaqueTex = createPlaqueTexture(this.config.year);
    const plaqueArc = 0.62;
    const plaqueGeo = new THREE.CylinderGeometry(
      1.165,
      1.170,
      0.135,
      24,
      1,
      true,
      -plaqueArc / 2,
      plaqueArc
    );
    const plaqueMesh = new THREE.Mesh(
      plaqueGeo,
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        metalness: 0.74,
        roughness: 0.26,
      })
    );
    plaqueMesh.position.y = -1.10;
    this.platformCoreGroup.add(plaqueMesh);

    this.pedestalGroup.add(this.platformCoreGroup);

    // Iconic 16-petal Radial Green & Champagne-Gold Origami Starburst Collar!
    this.starburstGroup = new THREE.Group();
    this.starburstGroup.position.y = -1.24;

    const primaryTex = createOrigamiPetalTexture(true);
    const secondaryTex = createOrigamiPetalTexture(false);
    const primaryMat = new THREE.MeshStandardMaterial({
      map: primaryTex,
      roughness: 0.42,
      metalness: 0.26,
      side: THREE.DoubleSide,
    });
    const secondaryMat = new THREE.MeshStandardMaterial({
      map: secondaryTex,
      roughness: 0.46,
      metalness: 0.22,
      side: THREE.DoubleSide,
    });

    const primaryGeo = buildOrigamiPetalGeometry(0.90, 0.31, 0.092);
    const secondaryGeo = buildOrigamiPetalGeometry(0.72, 0.25, 0.068);

    const petalCount = 16;
    for (let i = 0; i < petalCount; i++) {
      const isPrimary = i % 2 === 0;
      const angle = (i / petalCount) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.rotation.y = angle;

      const innerMount = new THREE.Group();
      innerMount.position.set(0, isPrimary ? 0.025 : -0.005, 0.96);

      const petalMesh = new THREE.Mesh(
        isPrimary ? primaryGeo : secondaryGeo,
        isPrimary ? primaryMat : secondaryMat
      );
      petalMesh.castShadow = true;
      petalMesh.receiveShadow = true;
      innerMount.add(petalMesh);
      pivot.add(innerMount);

      this.starburstGroup.add(pivot);
      this.starburstPetals.push({
        pivot,
        innerMount,
        isPrimary,
        index: i,
        baseAngle: angle,
      });
    }

    // Center bottom cap underneath starburst so inspecting from below stays completely solid
    const undersideCap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.16, 1.12, 0.06, 36),
      satinGoldMat
    );
    undersideCap.position.y = -0.06;
    this.starburstGroup.add(undersideCap);

    this.pedestalGroup.add(this.starburstGroup);

    // Soft grounded contact shadow disc (visible in interactive mode)
    const shadowTex = createSoftGlowTexture('rgba(3, 10, 7, 0.72)', 'rgba(3, 10, 7, 0.24)');
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 4.4),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.82,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = -1.42;
    this.pedestalGroup.add(this.contactShadow);

    this.globeRoot.add(this.pedestalGroup);
  }

  _buildSnowMound() {
    const frostBump = createFrostBumpTexture();
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7f5,
      roughness: 0.70,
      metalness: 0.03,
      bumpMap: frostBump,
      bumpScale: 0.014,
    });

    this.snowMoundGroup = new THREE.Group();

    const geo = new THREE.CylinderGeometry(1.09, 1.04, 0.22, 56, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (y > 0) {
        const r = Math.hypot(x, z);
        const angle = Math.atan2(z, x);
        const dome = Math.cos(Math.min(1, r / 1.12) * Math.PI * 0.5) * 0.16;
        const drift = Math.sin(angle * 3.0 + r * 2.2) * 0.02 + Math.cos(angle * 2.0 - 0.8) * 0.016;
        pos.setY(i, y + dome + drift);
      }
    }
    geo.computeVertexNormals();

    const mound = new THREE.Mesh(geo, snowMat);
    mound.position.y = -1.02;
    mound.receiveShadow = true;
    this.snowMoundGroup.add(mound);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.18 + (i % 2) * 0.05, 16, 12), snowMat);
      pillow.scale.set(1.3, 0.42, 1.15);
      pillow.position.set(Math.cos(a) * 0.34, -0.78, Math.sin(a) * 0.34);
      pillow.receiveShadow = true;
      this.snowMoundGroup.add(pillow);
    }

    this.globeRoot.add(this.snowMoundGroup);
  }

  _buildChristmasTree() {
    this.treeGroup = new THREE.Group();

    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x4b3120,
      roughness: 0.92,
      metalness: 0.02,
    });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.145, 1.48, 16), trunkMat);
    trunk.position.y = -0.17;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    this.treeGroup.add(trunk);
    this.treeTrunk = trunk;

    // Subtle deep-pine shaded inner foliage core (gives rich interior volume & zero hollow gaps!)
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x103324,
      roughness: 0.92,
      metalness: 0.02,
    });
    this.treeCore = new THREE.Mesh(new THREE.ConeGeometry(0.60, 1.82, 24), coreMat);
    this.treeCore.position.y = 0.25;
    this.treeCore.castShadow = true;
    this.treeCore.receiveShadow = true;
    this.treeGroup.add(this.treeCore);

    // 235 Instanced 3D Feathered Snow-Flocked Spruce Boughs in organic golden-angle spiral phyllotaxis!
    // Renders in ONE draw call — lush, realistic miniature Douglas fir silhouette from all 360°!
    const boughCount = this.isLowPower ? 165 : 235;
    const boughGeo = createBoughFrondGeometry();
    const boughTex = createFlockedBoughTexture();
    const boughMat = new THREE.MeshStandardMaterial({
      map: boughTex,
      alphaTest: 0.24,
      roughness: 0.78,
      metalness: 0.03,
      side: THREE.DoubleSide,
    });

    const boughMesh = new THREE.InstancedMesh(boughGeo, boughMat, boughCount);
    boughMesh.castShadow = true;
    boughMesh.receiveShadow = true;

    const goldenAngle = 2.3999632;
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    this.boughSpecs = [];

    for (let i = 0; i < boughCount; i++) {
      const t = i / (boughCount - 1); // 0 = bottom skirt, 1 = crown apex
      const y = THREE.MathUtils.lerp(-0.56, 1.21, Math.pow(t, 0.94));
      const coneR = THREE.MathUtils.lerp(0.64, 0.04, Math.pow(t, 0.92));
      const angle = i * goldenAngle + Math.sin(i * 1.7) * 0.12;
      const boughLenScale = THREE.MathUtils.lerp(1.16, 0.36, Math.pow(t, 0.85)) * (0.90 + (i % 5) * 0.05);

      // Position slightly embedded inside the inner core so branches radiate naturally outward
      const mountR = coneR * 0.62;
      const px = Math.cos(angle) * mountR;
      const pz = Math.sin(angle) * mountR;

      // Orient frond radially outward with natural downward snow-weighted Alpine spruce drape!
      const pitchOut = THREE.MathUtils.lerp(1.94, 1.28, t) + ((i % 3) - 1) * 0.06;
      const roll = ((i % 5) - 2) * 0.07;

      dummy.position.set(px, y, pz);
      dummy.rotation.order = 'YXZ';
      dummy.rotation.set(pitchOut, Math.atan2(px, pz), roll);
      dummy.scale.set(boughLenScale * 0.96, boughLenScale, boughLenScale);
      dummy.updateMatrix();
      boughMesh.setMatrixAt(i, dummy.matrix);

      // Subtle organic per-bough evergreen tone modulation (brighter & slightly frostier near tips/crown)
      const shade = 0.86 + (i % 7) * 0.035 + t * 0.14;
      tint.setRGB(shade * 0.95, shade * 1.03, shade * 0.98);
      boughMesh.setColorAt(i, tint);

      this.boughSpecs.push({
        tNorm: t,
        px,
        y,
        pz,
        rotX: pitchOut,
        rotY: Math.atan2(px, pz),
        rotZ: roll,
        scale: boughLenScale,
      });
    }

    boughMesh.instanceMatrix.needsUpdate = true;
    if (boughMesh.instanceColor) boughMesh.instanceColor.needsUpdate = true;
    this.treeGroup.add(boughMesh);
    this.boughMesh = boughMesh;
    this.boughDummy = new THREE.Object3D();

    // Gold topper finial spire (receives the descending 3D star!)
    this.topperSpire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.036, 0.16, 12),
      this.sharedGoldMat
    );
    this.topperSpire.position.y = 1.25;
    this.treeGroup.add(this.topperSpire);

    this.globeRoot.add(this.treeGroup);
  }

  _buildHeroStar() {
    this.heroStarGroup = new THREE.Group();

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xf7e1a3,
      metalness: 0.92,
      roughness: 0.15,
      emissive: new THREE.Color(0xffc966),
      emissiveIntensity: 0.5,
    });
    const starMesh = new THREE.Mesh(buildFacetedStarGeometry(0.21, 0.088, 0.064), starMat);
    starMesh.castShadow = true;
    this.heroStarGroup.add(starMesh);
    this.starMesh = starMesh;
    this.starMat = starMat;

    const starHaloTex = createSoftGlowTexture('rgba(255, 246, 212, 0.96)', 'rgba(248, 204, 112, 0.38)');
    const starHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: starHaloTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.78,
      })
    );
    starHalo.scale.set(0.84, 0.84, 1);
    starHalo.renderOrder = 25;
    this.heroStarGroup.add(starHalo);
    this.starHalo = starHalo;

    this.heroStarGroup.position.set(0, 1.40, 0);

    // Clickable hit proxy for tree-top "Make a Wish" easter egg
    const starHitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.30, 12, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    starHitProxy.userData = { kind: 'star' };
    this.heroStarGroup.add(starHitProxy);
    this.starHitProxy = starHitProxy;
    this.interactiveHitMeshes.push(starHitProxy);

    this.scene.add(this.heroStarGroup);
  }

  _buildFairyLights() {
    const turns = 5.4;
    const wireSamples = 140;
    const curvePoints = [];

    for (let i = 0; i <= wireSamples; i++) {
      const t = i / wireSamples;
      const y = THREE.MathUtils.lerp(-0.56, 1.07, t);
      const baseRadius = THREE.MathUtils.lerp(0.93, 0.16, Math.pow(t, 0.92));
      const angle = t * turns * Math.PI * 2 + 0.5;
      const sway = Math.sin(t * turns * Math.PI * 6) * 0.025;
      curvePoints.push(
        new THREE.Vector3(
          Math.cos(angle) * (baseRadius + sway),
          y,
          Math.sin(angle) * (baseRadius + sway)
        )
      );
    }

    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const wireGeo = new THREE.TubeGeometry(curve, this.isLowPower ? 96 : 160, 0.008, 6, false);
    const wireMat = new THREE.MeshStandardMaterial({
      color: 0x94753a,
      metalness: 0.72,
      roughness: 0.42,
      transparent: true,
      opacity: 1,
    });
    this.fairyWire = new THREE.Mesh(wireGeo, wireMat);
    this.globeRoot.add(this.fairyWire);

    const bulbCount = this.isLowPower ? 38 : 54;
    const bulbGeo = new THREE.SphereGeometry(0.026, 10, 8);
    const haloTex = createSoftGlowTexture('rgba(255, 248, 220, 0.95)', 'rgba(255, 200, 108, 0.38)');
    const palette = [0xffe4a8, 0xffd180, 0xfff2d2, 0xffc66e];

    for (let i = 0; i < bulbCount; i++) {
      const t = (i + 0.5) / bulbCount;
      const pt = curve.getPointAt(t);
      const col = palette[i % palette.length];
      const bulbMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: new THREE.Color(col),
        emissiveIntensity: 2.2,
        roughness: 0.18,
      });
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.copy(pt);
      this.globeRoot.add(bulb);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: haloTex,
          color: col,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.55,
        })
      );
      halo.position.copy(pt);
      const baseScale = 0.19 + (i % 3) * 0.03;
      halo.scale.set(baseScale, baseScale, 1);
      halo.renderOrder = 10;
      this.globeRoot.add(halo);

      this.lightNodes.push({
        bulb,
        halo,
        bulbMat,
        baseScale,
        tNorm: t,
        phase: i * 0.93,
        speed: 1.4 + (i % 5) * 0.32,
      });
    }
  }

  _buildBaubles() {
    const baubleMats = [
      new THREE.MeshStandardMaterial({ color: 0xe6c786, metalness: 0.9, roughness: 0.16 }),
      new THREE.MeshStandardMaterial({ color: 0x9b232a, metalness: 0.42, roughness: 0.20 }),
      new THREE.MeshStandardMaterial({ color: 0xf4ead6, metalness: 0.25, roughness: 0.24 }),
      new THREE.MeshStandardMaterial({ color: 0xc28f4b, metalness: 0.82, roughness: 0.28 }),
    ];

    const sphereGeo = new THREE.SphereGeometry(0.064, 16, 12);
    const capGeo = new THREE.CylinderGeometry(0.018, 0.022, 0.026, 10);

    const placements = [
      { y: -0.46, a: 0.14, r: 0.88, m: 1 },
      { y: -0.44, a: 1.18, r: 0.87, m: 0 },
      { y: -0.48, a: 2.12, r: 0.89, m: 2 },
      { y: -0.45, a: 3.15, r: 0.87, m: 1 },
      { y: -0.47, a: -1.10, r: 0.88, m: 0 },
      { y: -0.44, a: -2.02, r: 0.88, m: 3 },
      { y: -0.16, a: -0.05, r: 0.78, m: 0 },
      { y: -0.18, a: 1.48, r: 0.79, m: 2 },
      { y: -0.14, a: 2.86, r: 0.77, m: 1 },
      { y: -0.20, a: -1.52, r: 0.78, m: 0 },
      { y: 0.10, a: 0.24, r: 0.68, m: 2 },
      { y: 0.14, a: 1.12, r: 0.67, m: 1 },
      { y: 0.12, a: -1.25, r: 0.68, m: 3 },
      { y: 0.16, a: -2.75, r: 0.66, m: 0 },
      { y: 0.38, a: 0.56, r: 0.56, m: 0 },
      { y: 0.40, a: 1.78, r: 0.55, m: 1 },
      { y: 0.36, a: 2.95, r: 0.56, m: 2 },
      { y: 0.42, a: -0.78, r: 0.54, m: 1 },
      { y: 0.39, a: -2.02, r: 0.55, m: 0 },
      { y: 0.64, a: 0.08, r: 0.44, m: 2 },
      { y: 0.66, a: 1.42, r: 0.42, m: 0 },
      { y: 0.62, a: 2.68, r: 0.44, m: 3 },
      { y: 0.65, a: -1.48, r: 0.43, m: 1 },
      { y: 0.87, a: 0.85, r: 0.30, m: 0 },
      { y: 0.89, a: -0.95, r: 0.29, m: 1 },
      { y: 0.86, a: 2.98, r: 0.30, m: 2 },
    ];

    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      const bauble = new THREE.Group();
      const ball = new THREE.Mesh(sphereGeo, baubleMats[p.m % baubleMats.length]);
      ball.castShadow = true;
      const cap = new THREE.Mesh(capGeo, this.sharedGoldMat);
      cap.position.y = 0.064;
      bauble.add(ball, cap);

      const baseScale = 0.85 + (i % 3) * 0.14;
      bauble.scale.setScalar(baseScale);
      bauble.position.set(Math.sin(p.a) * p.r, p.y, Math.cos(p.a) * p.r);
      this.globeRoot.add(bauble);
      this.baubleNodes.push({ group: bauble, baseScale, tNorm: (p.y + 0.5) / 1.5 });
    }
  }

  _buildGiftsAndLanterns() {
    const matCrimson = new THREE.MeshStandardMaterial({ color: 0x8f1f28, roughness: 0.40, metalness: 0.08 });
    const matCream = new THREE.MeshStandardMaterial({ color: 0xf2e7d3, roughness: 0.54, metalness: 0.04 });
    const matPine = new THREE.MeshStandardMaterial({ color: 0x194735, roughness: 0.45, metalness: 0.08 });
    const matGoldBox = new THREE.MeshStandardMaterial({ color: 0xd4b06b, roughness: 0.30, metalness: 0.65 });
    const matRibbonGold = new THREE.MeshStandardMaterial({ color: 0xe9cb8e, roughness: 0.22, metalness: 0.85 });
    const matRibbonRed = new THREE.MeshStandardMaterial({ color: 0xa4242d, roughness: 0.34, metalness: 0.22 });
    const matRibbonPine = new THREE.MeshStandardMaterial({ color: 0x1c543c, roughness: 0.36, metalness: 0.18 });

    // 6 presents tucked warmly inside the golden railway loop (3 are clickable secret hinged gifts!),
    // leaving harmonious snow clearings for the Alpine cottage, waving snowman, and golden reindeer!
    const gifts = [
      { a: -0.44, r: 0.65, w: 0.24, h: 0.19, d: 0.20, rot: -0.42, box: matCream, rib: matRibbonRed, secretIdx: 0 },
      { a: 0.36, r: 0.64, w: 0.23, h: 0.20, d: 0.21, rot: 0.32, box: matCrimson, rib: matRibbonGold, secretIdx: 1 },
      { a: 2.94, r: 0.65, w: 0.24, h: 0.20, d: 0.21, rot: -0.22, box: matGoldBox, rib: matRibbonRed, secretIdx: 2 },
      { a: -1.24, r: 0.64, w: 0.22, h: 0.18, d: 0.20, rot: -1.1, box: matPine, rib: matRibbonGold },
      { a: -1.72, r: 0.64, w: 0.19, h: 0.16, d: 0.19, rot: 0.52, box: matCrimson, rib: matRibbonGold },
      { a: -0.04, r: 0.70, w: 0.16, h: 0.14, d: 0.15, rot: 0.14, box: matPine, rib: matRibbonGold },
    ];

    gifts.forEach((g, idx) => {
      const isSecret = typeof g.secretIdx === 'number';
      const { group: box, lidPivot, innerGlow } = buildGiftBox({
        width: g.w,
        height: g.h,
        depth: g.d,
        boxMat: g.box,
        ribbonMat: g.rib,
        interactive: isSecret,
      });
      const snowY = -0.91 + Math.cos(Math.min(1, g.r / 1.12) * Math.PI * 0.5) * 0.15;
      box.position.set(Math.sin(g.a) * g.r, snowY - 0.012, Math.cos(g.a) * g.r);
      box.rotation.y = g.rot;
      this.globeRoot.add(box);
      this.giftNodes.push({ group: box, index: idx });

      if (isSecret) {
        const hitProxy = new THREE.Mesh(
          new THREE.SphereGeometry(Math.max(g.w, g.h, g.d) * 0.92, 12, 10),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitProxy.position.y = g.h * 0.52;
        hitProxy.userData = { kind: 'gift', giftIndex: g.secretIdx };
        box.add(hitProxy);
        this.interactiveHitMeshes.push(hitProxy);

        this.secretGifts[g.secretIdx] = {
          index: g.secretIdx,
          group: box,
          lidPivot,
          innerGlow,
          hitProxy,
          lidAngle: 0,
        };
      }
    });

    const lanternAngles = [-0.84, -2.85];
    const lanternGlowTex = createSoftGlowTexture('rgba(255, 240, 196, 0.9)', 'rgba(255, 195, 100, 0.3)');
    lanternAngles.forEach((a, idx) => {
      const r = 0.71;
      const snowY = -0.91 + Math.cos(Math.min(1, r / 1.12) * Math.PI * 0.5) * 0.15;
      const lGroup = new THREE.Group();

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.028, 6), this.sharedGoldMat);
      base.position.y = 0.014;
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.038, 0.09, 6),
        new THREE.MeshStandardMaterial({
          color: 0xfff0c8,
          emissive: new THREE.Color(0xffc96d),
          emissiveIntensity: 2.2,
          roughness: 0.2,
        })
      );
      core.position.y = 0.07;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.05, 6), this.sharedGoldMat);
      cap.position.y = 0.14;
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: lanternGlowTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.62,
        })
      );
      halo.position.y = 0.075;
      halo.scale.set(0.30, 0.30, 1);
      halo.renderOrder = 10;

      lGroup.add(base, core, cap, halo);
      lGroup.position.set(Math.sin(a) * r, snowY - 0.01, Math.cos(a) * r);
      this.globeRoot.add(lGroup);
      this.giftNodes.push({ group: lGroup, index: gifts.length + idx });
    });
  }

  _buildWinterVillage() {
    const snowHeightAt = (r) => -0.91 + Math.cos(Math.min(1, r / 1.12) * Math.PI * 0.5) * 0.15;
    const warmWindowMat = new THREE.MeshStandardMaterial({
      color: 0xfff2c6,
      emissive: new THREE.Color(0xffc966),
      emissiveIntensity: 2.5,
      roughness: 0.15,
    });
    const snowWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf6f9f7,
      roughness: 0.65,
      metalness: 0.03,
    });
    const crimsonScarfMat = new THREE.MeshStandardMaterial({
      color: 0xa4222b,
      roughness: 0.46,
      metalness: 0.08,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: 0x3b2517,
      roughness: 0.82,
      metalness: 0.05,
    });
    const lampGlowTex = createSoftGlowTexture('rgba(255, 244, 206, 0.94)', 'rgba(255, 198, 106, 0.34)');

    // -----------------------------------------------------------------------
    // 1. Cozy Snow-Roofed Glowing Alpine Timber Cottage (right-back snowbank!)
    // -----------------------------------------------------------------------
    const cottage = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x6b442b, roughness: 0.76, metalness: 0.04 });
    const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.21), wallMat);
    cabinBody.position.y = 0.09;
    cabinBody.castShadow = true;
    cabinBody.receiveShadow = true;
    cottage.add(cabinBody);

    // Pitched snowy Alpine gable roof (4-sided rotated prism / triangular wedge)
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.155, 0);
    roofShape.lineTo(0, 0.145);
    roofShape.lineTo(0.155, 0);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 0.25, bevelEnabled: false });
    roofGeo.translate(0, 0.175, -0.125);
    const roofWood = new THREE.Mesh(roofGeo, darkWoodMat);
    roofWood.castShadow = true;
    cottage.add(roofWood);

    // Thick sculpted white snow blanket overhanging both pitched roof slopes
    const snowRoofL = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.026, 0.265), snowWhiteMat);
    snowRoofL.position.set(-0.078, 0.255, 0);
    snowRoofL.rotation.z = 0.74;
    const snowRoofR = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.026, 0.265), snowWhiteMat);
    snowRoofR.position.set(0.078, 0.255, 0);
    snowRoofR.rotation.z = -0.74;
    const ridgeSnow = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.268, 8), snowWhiteMat);
    ridgeSnow.rotation.x = Math.PI / 2;
    ridgeSnow.position.set(0, 0.322, 0);
    cottage.add(snowRoofL, snowRoofR, ridgeSnow);

    // Tiny brick chimney + snow cap
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.10, 0.042),
      new THREE.MeshStandardMaterial({ color: 0x7b352c, roughness: 0.85 })
    );
    chimney.position.set(0.068, 0.31, -0.04);
    const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.016, 0.052), snowWhiteMat);
    chimneyCap.position.set(0.068, 0.365, -0.04);
    cottage.add(chimney, chimneyCap);

    // Warm glowing front door + glowing mullioned side/front windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.105, 0.012), darkWoodMat);
    door.position.set(0, 0.055, 0.106);
    cottage.add(door);

    const tinyWreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.018, 0.006, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e593c, roughness: 0.7 })
    );
    tinyWreath.position.set(0, 0.125, 0.112);
    cottage.add(tinyWreath);

    const winPositions = [
      [-0.074, 0.095, 0.107, 0],
      [0.074, 0.095, 0.107, 0],
      [0, 0.23, 0.107, 0],
      [0.122, 0.095, 0, Math.PI / 2],
      [-0.122, 0.095, 0, -Math.PI / 2],
    ];
    for (const [wx, wy, wz, ry] of winPositions) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.044), warmWindowMat);
      win.position.set(wx, wy, wz);
      win.rotation.y = ry;
      cottage.add(win);
    }

    const cottageHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: lampGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.56,
      })
    );
    cottageHalo.position.set(0, 0.11, 0.14);
    cottageHalo.scale.set(0.42, 0.42, 1);
    cottageHalo.renderOrder = 10;
    cottage.add(cottageHalo);

    const cottageA = 1.98;
    const cottageR = 0.65;
    cottage.position.set(Math.sin(cottageA) * cottageR, snowHeightAt(cottageR) - 0.012, Math.cos(cottageA) * cottageR);
    cottage.rotation.y = cottageA + 0.12;
    this.globeRoot.add(cottage);
    this.villageNodes.push({ group: cottage, index: 0 });

    // -----------------------------------------------------------------------
    // 2. Adorable Miniature Snowman (front-right snowbank, waving at train!)
    // -----------------------------------------------------------------------
    const snowman = new THREE.Group();
    const sBot = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), snowWhiteMat);
    sBot.position.y = 0.068;
    sBot.scale.set(1.06, 0.92, 1.06);
    sBot.castShadow = true;

    const sMid = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), snowWhiteMat);
    sMid.position.y = 0.165;
    sMid.castShadow = true;

    const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), snowWhiteMat);
    sHead.position.y = 0.248;
    sHead.castShadow = true;
    snowman.add(sBot, sMid, sHead);

    // Knitted crimson scarf + fluttering tail
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.013, 8, 18), crimsonScarfMat);
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.y = 0.212;
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.078, 0.012), crimsonScarfMat);
    scarfTail.position.set(0.036, 0.174, 0.032);
    scarfTail.rotation.set(0.22, 0.2, -0.32);
    snowman.add(scarfRing, scarfTail);

    // Jaunty miniature forest-pine & gold-band top hat
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.285, 0);
    hatGroup.rotation.z = -0.14;
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x173226, roughness: 0.6 });
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.010, 16), hatMat);
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.056, 16), hatMat);
    hatCrown.position.y = 0.032;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.0365, 0.0365, 0.012, 16), this.sharedGoldMat);
    hatBand.position.y = 0.012;
    hatGroup.add(hatBrim, hatCrown, hatBand);
    snowman.add(hatGroup);

    // Carrot nose + charcoal eyes & coat buttons + waving twig arms
    const carrot = new THREE.Mesh(
      new THREE.ConeGeometry(0.009, 0.042, 8),
      new THREE.MeshStandardMaterial({ color: 0xe66d24, roughness: 0.5 })
    );
    carrot.rotation.x = Math.PI / 2;
    carrot.position.set(0, 0.246, 0.052);
    snowman.add(carrot);

    const coalMat = new THREE.MeshStandardMaterial({ color: 0x171a18, roughness: 0.5 });
    const eyeGeo = new THREE.SphereGeometry(0.0065, 8, 6);
    for (const [ex, ey, ez] of [
      [-0.016, 0.258, 0.041],
      [0.016, 0.258, 0.041],
      [0, 0.184, 0.060],
      [0, 0.156, 0.063],
    ]) {
      const dot = new THREE.Mesh(eyeGeo, coalMat);
      dot.position.set(ex, ey, ez);
      snowman.add(dot);
    }

    for (const dir of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0055, 0.095, 6), darkWoodMat);
      arm.position.set(dir * 0.075, 0.185, 0.01);
      arm.rotation.z = dir * (dir > 0 ? -0.92 : -1.15);
      snowman.add(arm);
    }

    const snowA = 0.96;
    const snowR = 0.68;
    snowman.position.set(Math.sin(snowA) * snowR, snowHeightAt(snowR) - 0.01, Math.cos(snowA) * snowR);
    snowman.rotation.y = snowA - 0.35;
    this.globeRoot.add(snowman);
    this.villageNodes.push({ group: snowman, index: 1 });

    // -----------------------------------------------------------------------
    // 3. Graceful Sculpted Champagne-Gold Christmas Reindeer Figurine (back-left!)
    // -----------------------------------------------------------------------
    const deer = new THREE.Group();
    const deerMat = new THREE.MeshStandardMaterial({
      color: 0xe2be79,
      metalness: 0.86,
      roughness: 0.24,
    });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.115, 8, 12), deerMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.155, 0);
    torso.castShadow = true;
    deer.add(torso);

    // 4 poised slender legs
    const legGeo = new THREE.CylinderGeometry(0.011, 0.007, 0.145, 8);
    for (const [lx, lz, tiltX] of [
      [-0.024, 0.056, -0.06],
      [0.024, 0.056, 0.08],
      [-0.024, -0.058, 0.07],
      [0.024, -0.058, -0.05],
    ]) {
      const leg = new THREE.Mesh(legGeo, deerMat);
      leg.position.set(lx, 0.074, lz);
      leg.rotation.x = tiltX;
      deer.add(leg);
    }

    // Poised neck, head, ears & tiny lifted tail
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.028, 0.105, 10), deerMat);
    neck.position.set(0, 0.215, 0.068);
    neck.rotation.x = 0.38;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), deerMat);
    head.scale.set(0.82, 0.86, 1.32);
    head.position.set(0, 0.268, 0.105);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.035, 6), deerMat);
    tail.position.set(0, 0.182, -0.095);
    tail.rotation.x = -0.65;
    deer.add(neck, head, tail);

    // Festive crimson neck collar & golden bell
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0075, 8, 16), crimsonScarfMat);
    collar.rotation.x = Math.PI / 2 - 0.35;
    collar.position.set(0, 0.205, 0.062);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), this.sharedGoldMat);
    bell.position.set(0, 0.192, 0.090);
    deer.add(collar, bell);

    // Delicate branched 3D golden antlers
    for (const side of [-1, 1]) {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.105, 6), this.sharedGoldMat);
      beam.position.set(side * 0.024, 0.332, 0.092);
      beam.rotation.set(-0.28, 0, -side * 0.42);
      const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.0045, 0.048, 6), this.sharedGoldMat);
      tine1.position.set(side * 0.034, 0.338, 0.114);
      tine1.rotation.set(0.55, 0, -side * 0.28);
      const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.004, 0.046, 6), this.sharedGoldMat);
      tine2.position.set(side * 0.048, 0.368, 0.088);
      tine2.rotation.set(-0.08, 0, -side * 0.85);
      deer.add(beam, tine1, tine2);
    }

    const deerA = -2.30;
    const deerR = 0.67;
    deer.position.set(Math.sin(deerA) * deerR, snowHeightAt(deerR) - 0.008, Math.cos(deerA) * deerR);
    deer.rotation.y = deerA + 0.72;
    this.globeRoot.add(deer);
    this.villageNodes.push({ group: deer, index: 2 });

    // -----------------------------------------------------------------------
    // 4. Three Delicate Victorian Street Lamp Posts Along Inner Railway Curve!
    // -----------------------------------------------------------------------
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1b2b23, metalness: 0.65, roughness: 0.34 });
    const lampAngles = [0.74, -1.06, 2.58];
    lampAngles.forEach((la, idx) => {
      const lr = 0.785; // Clean clearance inside r = 0.875 inner golden rail!
      const lampPost = new THREE.Group();

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.038, 8), this.sharedGoldMat);
      plinth.position.y = 0.019;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.011, 0.31, 8), postMat);
      pole.position.y = 0.185;
      const neckArc = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 14, Math.PI), this.sharedGoldMat);
      neckArc.position.set(0, 0.335, 0.028);
      neckArc.rotation.y = Math.PI / 2;

      const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), warmWindowMat);
      lanternBulb.position.set(0, 0.312, 0.056);
      const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.022, 6), this.sharedGoldMat);
      lanternCap.position.set(0, 0.334, 0.056);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: lampGlowTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.62,
        })
      );
      halo.position.set(0, 0.312, 0.056);
      halo.scale.set(0.24, 0.24, 1);
      halo.renderOrder = 10;

      lampPost.add(plinth, pole, neckArc, lanternBulb, lanternCap, halo);
      lampPost.position.set(Math.sin(la) * lr, snowHeightAt(lr) - 0.012, Math.cos(la) * lr);
      // Curve lamp head subtly outward over the snowy railway track
      lampPost.rotation.y = la;
      this.globeRoot.add(lampPost);
      this.villageNodes.push({ group: lampPost, index: 3 + idx });
    });
  }

  _buildGoldGlitter() {
    // Iridescent champagne-gold liquid snowglobe micro-glitter flakes catching brief diamond glints!
    const count = this.prefersReducedMotion ? 32 : this.isLowPower ? 52 : 92;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);
    const maxR = GLOBE_RADIUS - 0.14;

    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const rad = Math.cbrt(Math.random()) * maxR;
      positions[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.max(-0.75, GLOBE_CENTER_Y + rad * Math.cos(phi));
      positions[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 1.6 + Math.random() * 2.4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    const tex = createSoftGlowTexture('rgba(255, 250, 224, 1)', 'rgba(244, 198, 102, 0.42)');
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uMasterOpacity: { value: 1 },
        uBurst: { value: 0 },
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aSpeed;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uBurst;
        varying float vSparkle;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float glint = pow(abs(sin(uTime * aSpeed + aPhase)), 6.0);
          vSparkle = 0.22 + glint * (0.78 + uBurst * 0.22);
          gl_PointSize = clamp((0.036 + glint * 0.032) * (340.0 / max(1.2, -mv.z)) * uPixelRatio, 2.0, 14.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uMasterOpacity;
        varying float vSparkle;
        void main() {
          vec4 c = texture2D(uMap, gl_PointCoord);
          float a = c.a * vSparkle * uMasterOpacity;
          if (a < 0.02) discard;
          gl_FragColor = vec4(vec3(1.0, 0.90, 0.62) * c.rgb, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    points.renderOrder = 13;
    this.globeRoot.add(points);
    this.glitterData = { points, geo, mat, positions, count, maxR };
  }

  _buildVintageTrain() {
    // Circular miniature champagne-gold railway & vintage red-gold Christmas steam train circling the tree!
    this.trainTrackRadius = 0.92;
    this.trainTrackY = -0.872;
    this.trainSystemGroup = new THREE.Group();

    const railMat = this.sharedGoldMat;
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4b311f, roughness: 0.85, metalness: 0.05 });

    // Dual concentric fine gold rails
    for (const rOff of [-0.042, 0.042]) {
      const rail = new THREE.Mesh(
        new THREE.TorusGeometry(this.trainTrackRadius + rOff, 0.0075, 8, 72),
        railMat
      );
      rail.rotation.x = Math.PI / 2;
      rail.position.y = this.trainTrackY + 0.012;
      this.trainSystemGroup.add(rail);
    }

    // 36 wooden track sleepers spaced cleanly around 360°
    const sleeperGeo = new THREE.BoxGeometry(0.115, 0.010, 0.022);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const tie = new THREE.Mesh(sleeperGeo, sleeperMat);
      tie.position.set(
        Math.cos(a) * this.trainTrackRadius,
        this.trainTrackY + 0.005,
        Math.sin(a) * this.trainTrackRadius
      );
      tie.rotation.y = -a;
      this.trainSystemGroup.add(tie);
    }

    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x991f28, roughness: 0.30, metalness: 0.24 });
    const pineCarMat = new THREE.MeshStandardMaterial({ color: 0x184834, roughness: 0.36, metalness: 0.16 });
    const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x222624, roughness: 0.42, metalness: 0.65 });
    const warmWindowMat = new THREE.MeshStandardMaterial({
      color: 0xfff0c4,
      emissive: new THREE.Color(0xffc966),
      emissiveIntensity: 2.3,
      roughness: 0.15,
    });
    const creamRoofMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.62, metalness: 0.04 });

    const wheelGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.014, 12);
    wheelGeo.rotateZ(Math.PI / 2);

    const addWheels = (car, zPositions) => {
      for (const zp of zPositions) {
        for (const side of [-1, 1]) {
          const w = new THREE.Mesh(wheelGeo, this.sharedGoldMat);
          w.position.set(side * 0.043, 0.024, zp);
          car.add(w);
        }
      }
    };

    // --- Car 1: Vintage Crimson & Gold Steam Locomotive (faces +Z locally) ---
    const loco = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.022, 0.21), darkIronMat);
    chassis.position.y = 0.036;
    loco.add(chassis);

    // Cylindrical crimson boiler + brass rings
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.125, 16), crimsonMat);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 0.078, 0.032);
    boiler.castShadow = true;
    loco.add(boiler);

    for (const bz of [0.005, 0.068]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.005, 8, 18), this.sharedGoldMat);
      band.position.set(0, 0.078, bz);
      loco.add(band);
    }

    // Brass steam dome & tall flared funnel chimney
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), this.sharedGoldMat);
    dome.position.set(0, 0.118, 0.012);
    loco.add(dome);

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.011, 0.056, 10), darkIronMat);
    stack.position.set(0, 0.132, 0.068);
    loco.add(stack);

    const stackRim = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 8, 14), this.sharedGoldMat);
    stackRim.rotation.x = Math.PI / 2;
    stackRim.position.set(0, 0.159, 0.068);
    loco.add(stackRim);

    // Engineer's cab with warm lit window & pitched roof
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.090, 0.082, 0.075), pineCarMat);
    cab.position.set(0, 0.088, -0.062);
    cab.castShadow = true;
    loco.add(cab);

    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.032, 0.038), warmWindowMat);
    cabWin.position.set(0, 0.098, -0.060);
    loco.add(cabWin);

    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.014, 0.090), creamRoofMat);
    cabRoof.position.set(0, 0.135, -0.062);
    loco.add(cabRoof);

    // Brass cowcatcher prow + warm glowing headlight & glow sprite
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.042, 4), this.sharedGoldMat);
    prow.rotation.x = Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(0, 0.038, 0.118);
    loco.add(prow);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), warmWindowMat);
    lamp.position.set(0, 0.086, 0.098);
    loco.add(lamp);

    const headGlowTex = createSoftGlowTexture('rgba(255, 245, 205, 0.92)', 'rgba(255, 202, 108, 0.32)');
    const headHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: headGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.72,
      })
    );
    headHalo.position.set(0, 0.086, 0.125);
    headHalo.scale.set(0.18, 0.18, 1);
    headHalo.renderOrder = 10;
    loco.add(headHalo);

    addWheels(loco, [-0.068, 0.005, 0.072]);

    // Chimney world anchor for soft rising steam puffs
    this.chimneyAnchor = new THREE.Object3D();
    this.chimneyAnchor.position.set(0, 0.168, 0.068);
    loco.add(this.chimneyAnchor);

    // --- Car 2: Gift Tender Wagon ---
    const tender = new THREE.Group();
    const tenderBase = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.044, 0.135), pineCarMat);
    tenderBase.position.y = 0.052;
    tenderBase.castShadow = true;
    tender.add(tenderBase);

    const tenderTrim = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.010, 0.140), this.sharedGoldMat);
    tenderTrim.position.y = 0.074;
    tender.add(tenderTrim);

    // Tiny wrapped Christmas parcels loaded inside the gift wagon
    const miniGift1 = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.042, 0.046), crimsonMat);
    miniGift1.position.set(-0.012, 0.092, 0.022);
    miniGift1.rotation.y = 0.25;
    const miniGift2 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.036, 0.044), this.sharedGoldMat);
    miniGift2.position.set(0.014, 0.088, -0.024);
    miniGift2.rotation.y = -0.3;
    tender.add(miniGift1, miniGift2);
    addWheels(tender, [-0.042, 0.042]);

    // --- Car 3: Cozy Illuminated Passenger Carriage ---
    const coach = new THREE.Group();
    const coachBody = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.076, 0.165), crimsonMat);
    coachBody.position.y = 0.072;
    coachBody.castShadow = true;
    coach.add(coachBody);

    const coachBand = new THREE.Mesh(new THREE.BoxGeometry(0.090, 0.010, 0.168), this.sharedGoldMat);
    coachBand.position.y = 0.042;
    coach.add(coachBand);

    for (const wz of [-0.046, 0, 0.046]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.090, 0.028, 0.028), warmWindowMat);
      win.position.set(0, 0.080, wz);
      coach.add(win);
    }

    const coachRoof = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.016, 0.178), creamRoofMat);
    coachRoof.position.y = 0.116;
    coach.add(coachRoof);
    addWheels(coach, [-0.052, 0.052]);

    this.trainCars = [
      { mesh: loco, lagAngle: 0 },
      { mesh: tender, lagAngle: 0.23 },
      { mesh: coach, lagAngle: 0.44 },
    ];
    for (const car of this.trainCars) {
      this.trainSystemGroup.add(car.mesh);
    }

    // Soft white chimney steam puffs (10 pooled translucent spheres)
    const steamMatBase = new THREE.MeshBasicMaterial({
      color: 0xf7faf8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const steamGeo = new THREE.SphereGeometry(0.018, 8, 6);
    for (let i = 0; i < 10; i++) {
      const mat = steamMatBase.clone();
      const puff = new THREE.Mesh(steamGeo, mat);
      puff.visible = false;
      puff.renderOrder = 11;
      this.trainSystemGroup.add(puff);
      this.trainSteamPuffs.push({
        mesh: puff,
        mat,
        age: i / 10,
        driftX: ((i % 3) - 1) * 0.02,
        driftZ: (((i + 1) % 3) - 1) * 0.02,
      });
    }

    this.globeRoot.add(this.trainSystemGroup);
    this._updateTrainPose(0, 0, true);
  }

  _updateTrainPose(dt, elapsed, snapSteam = false) {
    if (!this.trainCars || !this.trainSystemGroup.visible) return;
    if (!this.prefersReducedMotion && dt > 0) {
      this.trainAngle = (this.trainAngle + dt * 0.40) % (Math.PI * 2);
    }

    const r = this.trainTrackRadius;
    const y = this.trainTrackY + 0.012;

    for (const car of this.trainCars) {
      const a = this.trainAngle - car.lagAngle;
      // Moving along increasing angle (cos a, sin a) -> tangent is (-sin a, cos a)
      car.mesh.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const tx = -Math.sin(a);
      const tz = Math.cos(a);
      car.mesh.rotation.y = Math.atan2(tx, tz);
    }

    // Update curling white chimney steam puffs
    if (this.chimneyAnchor && this.trainSteamPuffs.length > 0) {
      const chimneyPos = new THREE.Vector3();
      this.chimneyAnchor.getWorldPosition(chimneyPos);

      for (const puff of this.trainSteamPuffs) {
        if (snapSteam) {
          puff.mesh.position.copy(chimneyPos);
          puff.mat.opacity = 0;
          puff.mesh.visible = false;
          continue;
        }
        puff.age += dt * (this.prefersReducedMotion ? 0.25 : 0.72);
        if (puff.age >= 1.0) {
          puff.age = 0;
          puff.mesh.position.copy(chimneyPos);
          puff.mesh.visible = true;
        }
        puff.mesh.position.y += dt * 0.22;
        puff.mesh.position.x += puff.driftX * dt;
        puff.mesh.position.z += puff.driftZ * dt;
        const s = 0.65 + puff.age * 1.9;
        puff.mesh.scale.setScalar(s);
        puff.mat.opacity = Math.sin(puff.age * Math.PI) * 0.42;
      }
    }
  }

  _buildMagicBursts() {
    // 1. Upward Helical Golden Stardust Burst for "Make a Wish" on the tree-top star!
    const wishCount = this.isLowPower ? 32 : 56;
    const wishPos = new Float32Array(wishCount * 3);
    const wishGeo = new THREE.BufferGeometry();
    wishGeo.setAttribute('position', new THREE.BufferAttribute(wishPos, 3));
    const sparkTex = createSoftGlowTexture('rgba(255, 250, 224, 1)', 'rgba(248, 206, 114, 0.36)');
    const wishMat = new THREE.PointsMaterial({
      map: sparkTex,
      size: 0.14,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wishPoints = new THREE.Points(wishGeo, wishMat);
    wishPoints.visible = false;
    wishPoints.renderOrder = 19;
    this.globeRoot.add(wishPoints);
    this.wishBurst = {
      points: wishPoints,
      geo: wishGeo,
      mat: wishMat,
      positions: wishPos,
      count: wishCount,
      age: 10,
      seeds: Array.from({ length: wishCount }, (_, i) => ({
        angle: (i / wishCount) * Math.PI * 6,
        radius: 0.12 + (i % 7) * 0.085,
        speed: 0.65 + (i % 5) * 0.18,
        delay: (i / wishCount) * 0.45,
      })),
    };

    // 2. Golden Sparkle Fountain popping out of an opened 3D secret gift box!
    const giftCount = 26;
    const giftPos = new Float32Array(giftCount * 3);
    const giftGeo = new THREE.BufferGeometry();
    giftGeo.setAttribute('position', new THREE.BufferAttribute(giftPos, 3));
    const giftMat = new THREE.PointsMaterial({
      map: sparkTex,
      size: 0.11,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const giftPoints = new THREE.Points(giftGeo, giftMat);
    giftPoints.visible = false;
    giftPoints.renderOrder = 19;
    this.globeRoot.add(giftPoints);
    this.giftSparkBurst = {
      points: giftPoints,
      geo: giftGeo,
      mat: giftMat,
      positions: giftPos,
      count: giftCount,
      origin: new THREE.Vector3(),
      age: 10,
      velocities: Array.from({ length: giftCount }, (_, i) => {
        const a = (i / giftCount) * Math.PI * 2;
        const spread = 0.16 + (i % 4) * 0.06;
        return new THREE.Vector3(Math.cos(a) * spread, 0.45 + (i % 5) * 0.12, Math.sin(a) * spread);
      }),
    };
  }

  _buildPhotoOrnaments() {
    const slots = [
      { azDeg: -30, y: 0.24, r: 0.74, tiltX: -0.07 },
      { azDeg: 38, y: -0.20, r: 0.89, tiltX: -0.05 },
      { azDeg: 140, y: 0.18, r: 0.76, tiltX: -0.06 },
      { azDeg: -134, y: -0.18, r: 0.89, tiltX: -0.05 },
    ];

    const bowCrimsonMat = new THREE.MeshStandardMaterial({
      color: 0xa4242d,
      roughness: 0.34,
      metalness: 0.18,
    });
    const bowGoldMat = new THREE.MeshStandardMaterial({
      color: 0xe6c789,
      roughness: 0.24,
      metalness: 0.78,
    });

    const medallionRadius = 0.21;
    const thickness = 0.044;

    this.config.photos.slice(0, 4).forEach((photo, idx) => {
      const slot = slots[idx];
      const az = THREE.MathUtils.degToRad(slot.azDeg);
      const anchor = new THREE.Group();
      anchor.position.set(Math.sin(az) * slot.r, slot.y, Math.cos(az) * slot.r);
      anchor.rotation.y = az;

      const swayPivot = new THREE.Group();
      swayPivot.rotation.x = slot.tiltX;
      anchor.add(swayPivot);

      const bezelMat = new THREE.MeshStandardMaterial({
        color: 0xe8ca8c,
        metalness: 0.90,
        roughness: 0.20,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
      });

      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(medallionRadius + 0.012, 0.025, 16, 40),
        bezelMat
      );
      outerRing.castShadow = true;
      swayPivot.add(outerRing);

      const innerBead = new THREE.Mesh(
        new THREE.TorusGeometry(medallionRadius - 0.008, 0.008, 10, 36),
        this.sharedSatinGoldMat
      );
      innerBead.position.z = thickness * 0.44;
      swayPivot.add(innerBead);

      const coreBody = new THREE.Mesh(
        new THREE.CylinderGeometry(medallionRadius + 0.006, medallionRadius + 0.006, thickness, 36),
        bezelMat
      );
      coreBody.rotation.x = Math.PI / 2;
      coreBody.castShadow = true;
      swayPivot.add(coreBody);

      const placeholderTex = createPlaceholderPhotoTexture(photo.numeral);
      const photoMat = new THREE.MeshStandardMaterial({
        map: placeholderTex,
        roughness: 0.30,
        metalness: 0.04,
      });
      const frontDisc = new THREE.Mesh(new THREE.CircleGeometry(medallionRadius - 0.004, 36), photoMat);
      frontDisc.position.z = thickness * 0.5 + 0.003;
      swayPivot.add(frontDisc);

      const backTex = createMedallionBackTexture(photo.numeral);
      const backDisc = new THREE.Mesh(
        new THREE.CircleGeometry(medallionRadius - 0.004, 36),
        new THREE.MeshStandardMaterial({
          map: backTex,
          metalness: 0.78,
          roughness: 0.28,
        })
      );
      backDisc.position.z = -(thickness * 0.5 + 0.003);
      backDisc.rotation.y = Math.PI;
      swayPivot.add(backDisc);

      const bail = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 10, 20), bezelMat);
      bail.position.set(0, medallionRadius + 0.048, 0);
      swayPivot.add(bail);

      const bowMat = idx % 2 === 0 ? bowCrimsonMat : bowGoldMat;
      const bowGroup = new THREE.Group();
      bowGroup.position.set(0, medallionRadius + 0.056, 0.016);
      const loopGeo = new THREE.TorusGeometry(0.044, 0.013, 8, 16);
      for (const dir of [-1, 1]) {
        const loop = new THREE.Mesh(loopGeo, bowMat);
        loop.position.set(dir * 0.042, 0.012, 0);
        loop.rotation.set(0.18, dir * 0.25, dir * 0.34);
        loop.scale.set(1.18, 0.72, 0.65);
        bowGroup.add(loop);

        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.088, 0.008), bowMat);
        tail.position.set(dir * 0.028, -0.042, -0.004);
        tail.rotation.z = -dir * 0.38;
        bowGroup.add(tail);
      }
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), bowMat);
      bowGroup.add(knot);
      swayPivot.add(bowGroup);

      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0045, 0.0045, 0.19, 8),
        this.sharedGoldMat
      );
      cord.position.set(0, medallionRadius + 0.155, -0.015);
      cord.rotation.x = 0.14;
      swayPivot.add(cord);

      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(medallionRadius + 0.075, 14, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.userData = { kind: 'photo', photoIndex: idx };
      swayPivot.add(hitProxy);
      this.interactiveHitMeshes.push(hitProxy);

      this.globeRoot.add(anchor);

      const record = {
        index: idx,
        photo,
        anchor,
        swayPivot,
        bezelMat,
        photoMat,
        hitProxy,
        azDeg: slot.azDeg,
        baseTiltX: slot.tiltX,
        currentScale: 1,
        revealScale: 1,
        loaded: false,
        loadToken: 0,
        customApplied: false,
      };
      this.photoOrnaments.push(record);
      this._loadPhotoTexture(record);
    });
  }

  _loadPhotoTexture(record, overrideSrc = '') {
    const { photo, photoMat } = record;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    record.loadToken = (record.loadToken || 0) + 1;
    const token = record.loadToken;
    const isCustom = Boolean(overrideSrc);
    record.customApplied = false;

    const loadSrc = (src, allowFallback) => {
      if (!src) return;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (this.disposed || token !== record.loadToken) return;
        const oldMap = photoMat.map;
        const fp = isCustom ? { x: 0.5, y: 0.5 } : photo.focalPoint;
        photoMat.map = createCircularPhotoTexture(img, fp, maxAniso);
        photoMat.needsUpdate = true;
        if (oldMap) oldMap.dispose();
        record.loaded = true;
        record.customApplied = isCustom;
      };
      img.onerror = () => {
        if (!isCustom && allowFallback && photo.fallbackSrc && photo.fallbackSrc !== src) {
          loadSrc(photo.fallbackSrc, false);
        }
      };
      img.src = src;
    };

    loadSrc(overrideSrc || photo.resolvedSrc, !isCustom);
  }

  _buildHangingLetter() {
    // Front-and-center hero golden spot on the tree (az=+9°, y=0.36, r=0.77):
    // cleanly framed between Photo 1 (-30°, y=0.24) and Photo 2 (+38°, y=-0.20) with zero overlap!
    const az = THREE.MathUtils.degToRad(9);
    const radius = 0.77;
    const posY = 0.36;

    const anchor = new THREE.Group();
    anchor.position.set(Math.sin(az) * radius, posY, Math.cos(az) * radius);
    anchor.rotation.y = az;
    anchor.visible = false;

    const swayPivot = new THREE.Group();
    swayPivot.rotation.x = -0.05;
    anchor.add(swayPivot);

    // Satin gold hanger bail & silk ribbon bow at pivot origin
    const bail = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0055, 8, 18), this.sharedGoldMat);
    bail.position.set(0, 0.015, 0);
    swayPivot.add(bail);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.14, 8), this.sharedGoldMat);
    cord.position.set(0, 0.095, -0.025);
    cord.rotation.x = 0.32;
    swayPivot.add(cord);

    const sealMat = new THREE.MeshStandardMaterial({
      color: SEAL_THEMES.crimson.hex,
      roughness: 0.34,
      metalness: 0.18,
      emissive: new THREE.Color(SEAL_THEMES.crimson.hex),
      emissiveIntensity: 0.14,
    });

    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, 0.005, 0.014);
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0075, 8, 16), sealMat);
      loop.scale.set(1.25, 0.72, 0.7);
      loop.position.set(side * 0.029, 0.004, 0);
      loop.rotation.z = side * 0.32;
      bowGroup.add(loop);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), this.sharedGoldMat);
    bowGroup.add(knot);
    swayPivot.add(bowGroup);

    // Gilded outer metallic backing bezel (catches specular highlights so letter pops against evergreen boughs)
    const goldBezelMat = new THREE.MeshStandardMaterial({
      color: 0xf0d28c,
      metalness: 0.90,
      roughness: 0.18,
      emissive: new THREE.Color(0xffc966),
      emissiveIntensity: 0.24,
    });
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.296, 0.214, 0.022), goldBezelMat);
    bezel.position.set(0, -0.112, -0.002);
    bezel.castShadow = true;
    swayPivot.add(bezel);

    // Sculpted cotton-paper envelope body with painted V-flap & gilded back
    const frontTex = createHangingEnvelopeTexture(false);
    const backTex = createHangingEnvelopeTexture(true);
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      roughness: 0.56,
      metalness: 0.06,
      emissive: new THREE.Color(0xffe7b8),
      emissiveIntensity: 0.14,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: backTex,
      roughness: 0.62,
      metalness: 0.05,
    });
    const envelopeBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.280, 0.198, 0.028),
      [goldBezelMat, goldBezelMat, goldBezelMat, goldBezelMat, frontMat, backMat]
    );
    envelopeBody.position.set(0, -0.112, 0.0);
    envelopeBody.castShadow = true;
    swayPivot.add(envelopeBody);

    // Raised 3D Wax Seal Disc + miniature golden 5-point embossed star at V-flap apex
    const waxDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.041, 0.014, 20), sealMat);
    waxDisc.rotation.x = Math.PI / 2;
    waxDisc.position.set(0, -0.114, 0.018);
    swayPivot.add(waxDisc);

    const waxStar = new THREE.Mesh(buildFacetedStarGeometry(0.022, 0.009, 0.008), this.sharedGoldMat);
    waxStar.position.set(0, -0.114, 0.026);
    swayPivot.add(waxStar);

    // Warm radiant golden halo behind the envelope ("first-glance spotlight")
    const auraTex = createSoftGlowTexture('rgba(255, 246, 208, 0.96)', 'rgba(246, 198, 102, 0.36)');
    const auraHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: auraTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.72,
      })
    );
    auraHalo.position.set(0, -0.112, -0.025);
    auraHalo.scale.set(0.64, 0.58, 1);
    auraHalo.renderOrder = 14;
    swayPivot.add(auraHalo);

    // Orbiting champagne-gold stardust halo (14 tiny glowing stars circling the personal letter!)
    const ringCount = 14;
    const ringPos = new Float32Array(ringCount * 3);
    const ringGeo = new THREE.BufferGeometry();
    ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPos, 3));
    const ringMat = new THREE.PointsMaterial({
      map: auraTex,
      color: 0xffebb4,
      size: 0.068,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const orbitSparks = new THREE.Points(ringGeo, ringMat);
    orbitSparks.position.set(0, -0.112, 0.025);
    orbitSparks.renderOrder = 18;
    swayPivot.add(orbitSparks);

    // Screen-projected anchor cleanly above the silk bow for floating DOM callout pill
    const calloutAnchor = new THREE.Object3D();
    calloutAnchor.position.set(0, 0.135, 0.04);
    swayPivot.add(calloutAnchor);

    // Generous clickable hit proxy centered on the hanging envelope
    const hitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.set(0, -0.11, 0.01);
    hitProxy.userData = { kind: 'letter' };
    swayPivot.add(hitProxy);
    this.interactiveHitMeshes.push(hitProxy);

    this.globeRoot.add(anchor);
    this.hangingLetter = {
      anchor,
      swayPivot,
      bezelMat: goldBezelMat,
      frontMat,
      frontEnvelopeTex: frontTex,
      customPhotoTex: null,
      hasPhoto: false,
      photoLoadToken: 0,
      sealMat,
      waxDisc,
      waxStar,
      auraHalo,
      orbitSparks,
      ringGeo,
      ringPos,
      ringCount,
      calloutAnchor,
      hitProxy,
      currentScale: 1,
      revealScale: 1,
    };
  }

  _buildSnowParticles() {
    const count = this.prefersReducedMotion ? 110 : this.isLowPower ? 200 : 380;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const velocities = [];

    const maxR = GLOBE_RADIUS - 0.12;
    for (let i = 0; i < count; i++) {
      let x = 0;
      let y = 0;
      let z = 0;
      for (let tries = 0; tries < 10; tries++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const rad = Math.cbrt(Math.random()) * maxR;
        x = rad * Math.sin(phi) * Math.cos(theta);
        y = GLOBE_CENTER_Y + rad * Math.cos(phi);
        z = rad * Math.sin(phi) * Math.sin(theta);
        if (y > -0.78) break;
      }

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      sizes[i] = 0.048 + Math.random() * 0.068;
      phases[i] = Math.random() * Math.PI * 2;

      velocities.push({
        fallSpeed: 0.16 + Math.random() * 0.22,
        driftSpeed: 0.35 + Math.random() * 0.55,
        swirlAngle: Math.random() * Math.PI * 2,
        swirlRadius: 0.06 + Math.random() * 0.14,
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const flakeTex = createSnowflakeTexture();
    const snowMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: flakeTex },
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uGlobeCenterY: { value: GLOBE_CENTER_Y },
        uGlobeRadius: { value: GLOBE_RADIUS - 0.06 },
        uBurst: { value: 0 },
        uMasterOpacity: { value: 1 },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uGlobeCenterY;
        uniform float uGlobeRadius;
        uniform float uBurst;
        varying float vAlpha;

        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float distFromCenter = length(position - vec3(0.0, uGlobeCenterY, 0.0));
          float edgeFade = 1.0 - smoothstep(uGlobeRadius * 0.78, uGlobeRadius, distFromCenter);
          float floorFade = smoothstep(-0.84, -0.66, position.y);
          float twinkle = 0.78 + 0.22 * sin(uTime * 2.2 + aPhase);
          vAlpha = edgeFade * floorFade * twinkle * (0.82 + 0.18 * uBurst);

          float pointScale = aSize * (340.0 / max(1.2, -mvPosition.z)) * uPixelRatio;
          gl_PointSize = clamp(pointScale * (1.0 + uBurst * 0.16), 2.5, 22.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uMasterOpacity;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          float a = tex.a * vAlpha * 0.92 * uMasterOpacity;
          if (a < 0.02) discard;
          gl_FragColor = vec4(tex.rgb, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    });

    const points = new THREE.Points(geo, snowMat);
    points.renderOrder = 12;
    this.globeRoot.add(points);

    this.snowData = {
      points,
      geo,
      mat: snowMat,
      positions,
      velocities,
      count,
      maxR,
    };
  }

  _buildGlassShellAndSweep() {
    const segsW = this.isLowPower ? 48 : 68;
    const segsH = this.isLowPower ? 36 : 52;
    const glassGeo = new THREE.SphereGeometry(GLOBE_RADIUS, segsW, segsH);

    // Local horizontal clipping plane sweeping upward from base collar to glass apex during Act 3
    this.glassClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);

    const innerGlass = new THREE.Mesh(
      glassGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xeef6f8,
        roughness: 0.08,
        metalness: 0.0,
        transparent: true,
        opacity: 0.045,
        side: THREE.BackSide,
        depthWrite: false,
        envMapIntensity: 0.55,
        clippingPlanes: [this.glassClipPlane],
      })
    );
    innerGlass.position.y = GLOBE_CENTER_Y;
    innerGlass.renderOrder = 20;
    this.globeRoot.add(innerGlass);
    this.innerGlass = innerGlass;

    const outerGlass = new THREE.Mesh(
      glassGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xf7fbff,
        roughness: 0.035,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.025,
        ior: 1.52,
        reflectivity: 0.95,
        transparent: true,
        opacity: 0.13,
        side: THREE.FrontSide,
        depthWrite: false,
        envMapIntensity: 1.28,
        clippingPlanes: [this.glassClipPlane],
      })
    );
    outerGlass.position.y = GLOBE_CENTER_Y;
    outerGlass.renderOrder = 22;
    this.globeRoot.add(outerGlass);
    this.outerGlass = outerGlass;

    // Optical Fresnel crystal rim + molten champagne-gold sweep edge during materialization
    this.fresnelMat = new THREE.ShaderMaterial({
      uniforms: {
        uRimColor: { value: new THREE.Color(0xf6e9cf) },
        uCoolRim: { value: new THREE.Color(0xdceef5) },
        uRevealY: { value: 10.0 },
        uSweepActive: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uRimColor;
        uniform vec3 uCoolRim;
        uniform float uRevealY;
        uniform float uSweepActive;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;

        void main() {
          if (vWorldPos.y > uRevealY) discard;

          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndv = clamp(dot(N, V), 0.0, 1.0);

          float fresnel = pow(1.0 - ndv, 3.5);
          float thinRim = pow(1.0 - ndv, 7.4);

          vec3 L1 = normalize(vec3(0.55, 0.72, 0.42));
          vec3 H1 = normalize(L1 + V);
          float spec1 = pow(max(dot(N, H1), 0.0), 112.0) * 0.62;
          float broad1 = pow(max(dot(N, H1), 0.0), 20.0) * 0.11;

          // Classic hand-blown crystal curved window crescent glint on upper-left dome
          vec3 Lwin = normalize(vec3(-0.48, 0.68, 0.56));
          vec3 Hwin = normalize(Lwin + V);
          float winDot = max(dot(N, Hwin), 0.0);
          float crescent = smoothstep(0.92, 0.985, winDot) * smoothstep(0.28, 0.78, 1.0 - ndv) * 0.28;

          vec3 L2 = normalize(vec3(-0.62, 0.45, -0.58));
          vec3 H2 = normalize(L2 + V);
          float spec2 = pow(max(dot(N, H2), 0.0), 68.0) * 0.30;

          // Radiant molten champagne-gold leading edge hugging the forming glass dome
          float distToEdge = max(0.0, uRevealY - vWorldPos.y);
          float edgeBand = exp(-distToEdge * 13.0) * uSweepActive;
          float sharpEdge = exp(-distToEdge * 44.0) * uSweepActive;

          vec3 rimMix = mix(uCoolRim, uRimColor, smoothstep(-0.3, 0.7, N.y));
          vec3 goldEdge = vec3(1.0, 0.91, 0.64) * (edgeBand * 0.92 + sharpEdge * 1.55);
          vec3 col = rimMix * (fresnel * 0.36 + thinRim * 0.46)
                   + vec3(1.0, 0.98, 0.92) * (spec1 + broad1 + spec2 + crescent)
                   + goldEdge;

          float alpha = clamp(
            fresnel * 0.44 + thinRim * 0.48 + spec1 + broad1 + spec2 + crescent + edgeBand * 0.78 + sharpEdge,
            0.0,
            0.96
          );
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });

    this.fresnelShell = new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS * 1.003, segsW, segsH),
      this.fresnelMat
    );
    this.fresnelShell.position.y = GLOBE_CENTER_Y;
    this.fresnelShell.renderOrder = 24;
    this.globeRoot.add(this.fresnelShell);

    // 3D Glowing Golden Sweep Ring + Orbiting Sparkle Halo hugging the glass latitude during Act 3!
    this.sweepRingGroup = new THREE.Group();

    this.sweepRingCore = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.016, 12, 72),
      new THREE.MeshBasicMaterial({
        color: 0xfff3cc,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.sweepRingCore.rotation.x = Math.PI / 2;
    this.sweepRingCore.renderOrder = 25;

    this.sweepRingHalo = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.055, 12, 72),
      new THREE.MeshBasicMaterial({
        color: 0xf4c76b,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.sweepRingHalo.rotation.x = Math.PI / 2;
    this.sweepRingHalo.renderOrder = 25;

    // 72 shimmering liquid-gold trailing sparks orbiting & cascading off the rising sweep ring!
    const sparkCount = this.isLowPower ? 40 : 72;
    const sparkPos = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      const a = (i / sparkCount) * Math.PI * 2;
      const trailDrop = -((i % 6) * 0.045);
      const radialJitter = 1.0 + ((i % 5) - 2) * 0.028;
      sparkPos[i * 3] = Math.cos(a) * radialJitter;
      sparkPos[i * 3 + 1] = trailDrop;
      sparkPos[i * 3 + 2] = Math.sin(a) * radialJitter;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkTex = createSoftGlowTexture('rgba(255, 250, 224, 1)', 'rgba(246, 200, 108, 0.44)');
    this.sweepSparks = new THREE.Points(
      sparkGeo,
      new THREE.PointsMaterial({
        map: sparkTex,
        size: 0.19,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.sweepSparks.renderOrder = 26;

    this.sweepRingGroup.add(this.sweepRingCore, this.sweepRingHalo, this.sweepSparks);
    this.sweepRingGroup.visible = false;
    this.globeRoot.add(this.sweepRingGroup);
  }

  // =========================================================================
  // Master Real-Time 3D Opening Ceremony Choreography (t = 0.0s .. 9.0s)
  // =========================================================================
  _applyOpeningChoreography(t, elapsed) {
    // Act timings (seconds):
    // 0.0 - 2.15 : Cover hinges open, 3D star detaches & rockets into bokeh sky with stardust trail
    // 1.5 - 4.3  : Camera swoops from top-down cover framing to heroic low 3/4 view
    // 2.0 - 3.7  : 16-petal origami starburst base fans radially out from card crease + snow platform & gifts pop up
    // 2.6 - 4.8  : Frosted Christmas tree sprouts upward tier-by-tier; fairy lights ignite & photo charms bloom
    // 4.7 - 6.75 : Golden sweep ring glides bottom-to-top materializing the crystal glass dome
    // 6.2 - 7.45 : Floating 3D gold star descends from sky & locks onto tree-top finial + snow awakens
    // 7.45 - 9.0 : Tabletop props & book dissolve; camera aligns via pixel-exact setViewOffset to docked slot!

    const openProgress = smooth01(t, 0.15, 2.25);
    const dioramaFade = 1.0 - smooth01(t, 7.35, 8.75);

    // 1. Update 3D hardcover card opening + props
    // Compute flying star position first so trail follows it cleanly
    const coverStarPos = new THREE.Vector3();
    const coverStarQuat = new THREE.Quaternion();
    this.diorama.getCoverStarWorldTransform(coverStarPos, coverStarQuat);

    const skyAnchor = new THREE.Vector3(0.16, 1.98, -0.28);
    const treeTopPos = new THREE.Vector3(0, 1.40, 0);

    const starPos = new THREE.Vector3();
    let starScale = 1.0;
    let starTrailActive = false;

    if (t <= 0.12) {
      // Resting embedded inside the gilded laurel wreath on the closed hardcover
      starPos.copy(coverStarPos);
      this.heroStarGroup.quaternion.copy(coverStarQuat);
      this.heroStarGroup.rotateX(-Math.PI / 2); // Lay star flat face-up on card cover
      starScale = 1.38;
      this.starMat.emissiveIntensity = 0.42 + 0.18 * Math.sin(elapsed * 2.2);
      this.starHalo.scale.set(0.95, 0.95, 1);
      this.starHalo.material.opacity = 0.62 + 0.16 * Math.sin(elapsed * 2.2);
    } else if (t < 2.35) {
      // Launch upward off the card into the dark starry bokeh sky!
      const p = easeInOutCubic(smooth01(t, 0.12, 2.25));
      starPos.lerpVectors(coverStarPos, skyAnchor, p);
      starPos.y += Math.sin(p * Math.PI) * 0.55;
      starPos.x += Math.sin(p * Math.PI) * 0.32;
      this.heroStarGroup.rotation.set(
        THREE.MathUtils.lerp(-Math.PI / 2, 0, p),
        p * Math.PI * 2.2,
        0
      );
      starScale = THREE.MathUtils.lerp(1.38, 1.18, p);
      this.starMat.emissiveIntensity = 0.85 + Math.sin(p * Math.PI) * 0.9;
      this.starHalo.scale.set(1.25, 1.25, 1);
      this.starHalo.material.opacity = 0.92;
      starTrailActive = true;
    } else if (t < 6.25) {
      // Hover luminously high in the night bokeh sky above the emerging snowglobe!
      const hoverT = t - 2.35;
      starPos.set(
        skyAnchor.x + Math.sin(hoverT * 0.9) * 0.18,
        skyAnchor.y + Math.sin(hoverT * 1.45) * 0.10,
        skyAnchor.z + Math.cos(hoverT * 0.8) * 0.10
      );
      this.heroStarGroup.rotation.set(0, hoverT * 0.85, Math.sin(hoverT * 1.2) * 0.08);
      starScale = 1.15;
      this.starMat.emissiveIntensity = 0.95 + 0.25 * Math.sin(elapsed * 3.1);
      this.starHalo.scale.set(1.18, 1.18, 1);
      this.starHalo.material.opacity = 0.88;
      starTrailActive = true;
    } else if (t < 7.55) {
      // Descend gracefully in a golden arc and lock onto the tree-top finial inside the sealed dome!
      const p = easeInOutCubic(smooth01(t, 6.25, 7.45));
      const startDesc = new THREE.Vector3(
        skyAnchor.x + Math.sin(3.9 * 0.9) * 0.18,
        skyAnchor.y + Math.sin(3.9 * 1.45) * 0.10,
        skyAnchor.z + Math.cos(3.9 * 0.8) * 0.10
      );
      starPos.lerpVectors(startDesc, treeTopPos, p);
      starPos.x += Math.sin(p * Math.PI) * 0.18;
      this.heroStarGroup.rotation.set(0, (1 - p) * Math.PI * 1.6, 0);
      starScale = THREE.MathUtils.lerp(1.15, 1.0, p);
      // Radiant golden lock-in flash right as star lands at p ~ 0.92
      const lockFlash = Math.exp(-Math.pow((p - 0.96) * 14, 2));
      this.starMat.emissiveIntensity = 0.72 + lockFlash * 1.6;
      const hs = 0.88 + lockFlash * 0.85;
      this.starHalo.scale.set(hs, hs, 1);
      this.starHalo.material.opacity = Math.min(1, 0.78 + lockFlash * 0.3);
      starTrailActive = p < 0.92;
    } else {
      // Seated on tree-top spire
      starPos.copy(treeTopPos);
      this.heroStarGroup.rotation.set(0, Math.sin(elapsed * 0.45) * 0.16, 0);
      starScale = 1.0;
      this.starMat.emissiveIntensity = 0.45 + 0.15 * Math.sin(elapsed * 1.8);
      this.starHalo.scale.set(0.76, 0.76, 1);
      this.starHalo.material.opacity = 0.68;
      starTrailActive = false;
    }

    this.heroStarGroup.position.copy(starPos);
    this.heroStarGroup.scale.setScalar(starScale);
    if (this.starLight) {
      this.starLight.position.copy(starPos);
      this.starLight.intensity = 1.8 + (starTrailActive ? 1.2 : 0.3);
    }

    this.diorama.update({
      openProgress,
      openingTime: t,
      fadeOpacity: dioramaFade,
      elapsed,
      starWorldPos: starPos,
      starTrailActive,
    });

    // 2. Pop-up Radial Starburst Base & Circular Snow Platform (t = 1.85s .. 3.7s)
    const baseRise = smooth01(t, 1.85, 3.35);
    this.pedestalGroup.visible = baseRise > 0.005;
    this.snowMoundGroup.visible = baseRise > 0.005;

    if (baseRise > 0.005) {
      const platEase = easeOutBack(Math.min(1, smooth01(t, 2.05, 3.45)));
      const sPlat = Math.max(0.001, platEase);
      this.platformCoreGroup.scale.set(sPlat, sPlat, sPlat);
      this.snowMoundGroup.scale.set(sPlat, sPlat, sPlat);
      this.contactShadow.material.opacity = 0.82 * smooth01(t, 7.6, 8.9);

      // Fan the 16 origami starburst petals outward radially from the center fold!
      for (const p of this.starburstPetals) {
        const delay = (p.index % 8) * 0.06;
        const pProg = smooth01(t, 1.9 + delay, 3.35 + delay);
        const fan = easeOutBack(pProg);
        p.innerMount.scale.setScalar(Math.max(0.001, fan));
        // Fold upward out of spine crease then settle flat into radial sunburst skirt
        p.innerMount.rotation.x = THREE.MathUtils.lerp(-1.35, 0, pProg);
      }
    }

    // 3. Staggered Gift Boxes & Winter Village Figurines Pop-Up around the Snow Base (t = 2.4s .. 4.0s)
    for (const g of this.giftNodes) {
      const start = 2.45 + g.index * 0.09;
      const p = smooth01(t, start, start + 0.65);
      const s = p > 0.001 ? Math.max(0.001, easeOutBack(p)) : 0.0001;
      g.group.visible = p > 0.005;
      g.group.scale.setScalar(s);
    }

    for (const v of this.villageNodes) {
      const start = 2.55 + v.index * 0.12;
      const p = smooth01(t, start, start + 0.72);
      const s = p > 0.001 ? Math.max(0.001, easeOutBack(p)) : 0.0001;
      v.group.visible = p > 0.005;
      v.group.scale.setScalar(s);
    }

    // 3b. Vintage Miniature Christmas Train & Golden Circular Track (t = 2.75s .. 4.15s)
    if (this.trainSystemGroup) {
      const trainP = smooth01(t, 2.75, 4.05);
      this.trainSystemGroup.visible = trainP > 0.005;
      if (trainP > 0.005) {
        const ts = Math.max(0.001, easeOutBack(trainP));
        this.trainSystemGroup.scale.set(ts, ts, ts);
      }
    }

    // 4. Snow-Flocked 235-Bough Christmas Tree Sprouting in Spiral Phyllotaxis Waves (t = 2.60s .. 4.80s)
    const trunkP = smooth01(t, 2.75, 4.45);
    const treeVisible = smooth01(t, 2.55, 2.90) > 0.005;
    this.treeGroup.visible = treeVisible;
    this.treeTrunk.scale.set(1, Math.max(0.001, trunkP * 0.88), 1);
    this.treeTrunk.position.y = -0.88 + trunkP * 0.62;

    if (this.treeCore) {
      const coreP = smooth01(t, 2.65, 4.65);
      this.treeCore.scale.set(Math.max(0.001, coreP), Math.max(0.001, coreP), Math.max(0.001, coreP));
      this.treeCore.position.y = -0.68 + coreP * 0.93;
    }

    if (this.boughMesh && this.boughSpecs && treeVisible) {
      const d = this.boughDummy;
      for (let i = 0; i < this.boughSpecs.length; i++) {
        const sp = this.boughSpecs[i];
        const start = 2.60 + sp.tNorm * 1.48;
        const bp = smooth01(t, start, start + 0.68);
        const s = bp > 0.002 ? Math.max(0.0001, sp.scale * easeOutBack(bp)) : 0.0001;
        d.position.set(sp.px * (0.4 + 0.6 * bp), sp.y - (1 - bp) * 0.16, sp.pz * (0.4 + 0.6 * bp));
        d.rotation.order = 'YXZ';
        // Unfurl smoothly from rising green buds into arched, downward-draped snow-laden spruce boughs!
        d.rotation.set(THREE.MathUtils.lerp(0.85, sp.rotX, bp), sp.rotY, sp.rotZ);
        d.scale.set(s * 0.96, s, s);
        d.updateMatrix();
        this.boughMesh.setMatrixAt(i, d.matrix);
      }
      this.boughMesh.instanceMatrix.needsUpdate = true;
    }

    this.topperSpire.visible = smooth01(t, 4.35, 4.85) > 0.05;
    this.topperSpire.scale.setScalar(Math.max(0.001, smooth01(t, 4.35, 4.85)));

    // 5. Baubles & Helical Fairy Lights Ignite Bottom-to-Top (t = 3.6s .. 5.3s)
    for (const b of this.baubleNodes) {
      const start = 3.55 + b.tNorm * 1.05;
      const p = smooth01(t, start, start + 0.5);
      b.group.visible = p > 0.005;
      b.group.scale.setScalar(Math.max(0.001, b.baseScale * easeOutBack(p)));
    }

    const wireP = smooth01(t, 3.85, 4.85);
    this.fairyWire.visible = wireP > 0.01;
    this.fairyWire.material.opacity = wireP;

    for (const l of this.lightNodes) {
      const start = 3.95 + l.tNorm * 1.15;
      const p = smooth01(t, start, start + 0.45);
      l.bulb.visible = p > 0.01;
      l.halo.visible = p > 0.01;
      l.bulb.scale.setScalar(Math.max(0.001, p));
      l.halo.material.opacity = p * 0.56;
    }

    if (this.treeGlowLight) {
      this.treeGlowLight.intensity = 3.1 * smooth01(t, 3.8, 5.4);
    }

    // 6. Four Gold-Rimmed Circular Photo Ornaments Bloom Outward (t = 4.15s .. 5.45s)
    for (const rec of this.photoOrnaments) {
      const start = 4.15 + rec.index * 0.18;
      const p = smooth01(t, start, start + 0.72);
      rec.anchor.visible = p > 0.005;
      rec.revealScale = p > 0.005 ? Math.max(0.001, easeOutBack(p)) : 0.0001;
      rec.swayPivot.scale.setScalar(rec.revealScale);
      rec.swayPivot.rotation.y = (1 - p) * Math.PI * 0.65;
    }

    // 6b. Personal Hanging Letter Blooms Front-and-Center (when present!) (t = 4.45s .. 5.35s)
    if (this.hangingLetter) {
      if (this.hasCustomLetter) {
        const lp = smooth01(t, 4.45, 5.32);
        this.hangingLetter.anchor.visible = lp > 0.005;
        this.hangingLetter.revealScale = lp > 0.005 ? Math.max(0.001, easeOutBack(lp)) : 0.0001;
        this.hangingLetter.swayPivot.scale.setScalar(this.hangingLetter.revealScale);
        this.hangingLetter.swayPivot.rotation.y = (1 - lp) * Math.PI * 0.85;
      } else {
        this.hangingLetter.anchor.visible = false;
      }
    }

    // 7. SIGNATURE CLIMAX: Luminous Golden Ring Sweeping Upward to Form the Crystal Glass Dome! (t = 4.75s .. 6.85s)
    const glassP = smooth01(t, 4.75, 6.80);
    const minY = -0.96;
    const maxY = GLOBE_CENTER_Y + GLOBE_RADIUS + 0.05;
    const hasGlass = glassP > 0.002;

    this.innerGlass.visible = hasGlass;
    this.outerGlass.visible = hasGlass;
    this.fresnelShell.visible = hasGlass;

    if (!hasGlass) {
      this.sweepRingGroup.visible = false;
      if (this.sweepLight) this.sweepLight.intensity = 0;
    } else if (glassP < 0.995) {
      const easedSweep = easeInOutCubic(glassP);
      const revealY = THREE.MathUtils.lerp(minY, maxY, easedSweep);
      this.glassClipPlane.constant = revealY;
      this.fresnelMat.uniforms.uRevealY.value = revealY;
      this.fresnelMat.uniforms.uSweepActive.value = Math.sin(glassP * Math.PI);

      const dy = revealY - GLOBE_CENTER_Y;
      const crossR = Math.sqrt(Math.max(0.001, GLOBE_RADIUS * GLOBE_RADIUS - dy * dy));

      this.sweepRingGroup.visible = crossR > 0.06;
      this.sweepRingGroup.position.set(0, revealY, 0);
      this.sweepRingGroup.scale.set(crossR * 1.012, 1, crossR * 1.012);
      this.sweepSparks.rotation.y = elapsed * 2.8;

      const fadeCaps = Math.min(1, glassP * 7) * Math.min(1, (1 - glassP) * 6);
      this.sweepRingCore.material.opacity = 0.98 * fadeCaps;
      this.sweepRingHalo.material.opacity = 0.46 * fadeCaps;
      this.sweepSparks.material.opacity = 0.96 * fadeCaps;

      // Ride golden point light up the tree & ornaments right alongside the forming glass ring!
      if (this.sweepLight) {
        this.sweepLight.position.set(0.35, revealY, 1.05);
        this.sweepLight.intensity = 3.2 * fadeCaps;
      }
    } else {
      this.glassClipPlane.constant = 10.0;
      this.fresnelMat.uniforms.uRevealY.value = 10.0;
      this.fresnelMat.uniforms.uSweepActive.value = 0.0;
      this.sweepRingGroup.visible = false;
      if (this.sweepLight) this.sweepLight.intensity = 0;
    }

    // 8. Interior 3D Snowfall & Champagne Gold Micro-Glitter Awaken Right as Dome Seals (t = 5.95s .. 7.4s)
    if (this.snowData) {
      const snowVis = smooth01(t, 5.95, 7.35);
      this.snowData.points.visible = snowVis > 0.01;
      this.snowData.mat.uniforms.uMasterOpacity.value = snowVis;
      if (this.glitterData) {
        this.glitterData.points.visible = snowVis > 0.01;
        this.glitterData.mat.uniforms.uMasterOpacity.value = snowVis;
      }
      if (t > 6.5 && t < 7.6) {
        this.snowBurstEnergy = Math.max(this.snowBurstEnergy, 0.72 * (1 - (t - 6.5) / 1.1));
      }
    }

    // 9. Cinematic Camera Path: Overhead Closed Card -> Swoop Hero Low Angle -> Settled Front View!
    const camPos = new THREE.Vector3();
    const camTarget = new THREE.Vector3();

    const pCover = new THREE.Vector3(0.08, 4.95, 2.35);
    const tCover = new THREE.Vector3(0.0, TABLE_Y + 0.08, 0.14);

    const pOpenMid = new THREE.Vector3(-0.32, 3.65, 4.55);
    const tOpenMid = new THREE.Vector3(0.18, -0.78, 0.10);

    const pHeroLow = new THREE.Vector3(0.28, 1.08, 6.75);
    const tHeroLow = new THREE.Vector3(0.04, 0.16, 0.0);

    const pFront = FRONT_CAMERA_POS;
    const tFront = new THREE.Vector3(0, TARGET_Y, 0);

    if (t < 2.2) {
      const p = easeInOutCubic(smooth01(t, 0.2, 2.2));
      camPos.lerpVectors(pCover, pOpenMid, p);
      camTarget.lerpVectors(tCover, tOpenMid, p);
      if (t < 0.05 && !this.prefersReducedMotion) {
        camPos.x += Math.sin(elapsed * 0.45) * 0.06;
        camPos.y += Math.cos(elapsed * 0.35) * 0.04;
      }
    } else if (t < 4.55) {
      const p = easeInOutCubic(smooth01(t, 2.2, 4.55));
      camPos.lerpVectors(pOpenMid, pHeroLow, p);
      camTarget.lerpVectors(tOpenMid, tHeroLow, p);
    } else if (t < 7.45) {
      const p = easeInOutCubic(smooth01(t, 4.55, 7.45));
      camPos.lerpVectors(pHeroLow, new THREE.Vector3(-0.14, 0.78, 7.15), p);
      camTarget.lerpVectors(tHeroLow, new THREE.Vector3(0, 0.14, 0), p);
    } else {
      const p = easeInOutCubic(smooth01(t, 7.45, OPENING_DURATION));
      camPos.lerpVectors(new THREE.Vector3(-0.14, 0.78, 7.15), pFront, p);
      camTarget.lerpVectors(new THREE.Vector3(0, 0.14, 0), tFront, p);
    }

    // Scale camera distance gracefully on narrow portrait phones so card & gold sweep ring fit fully inside screen
    const aspect = this.camera.aspect || 1.5;
    if (aspect < 0.95 && t < 7.45) {
      const portraitBoost = THREE.MathUtils.clamp(0.92 / Math.max(0.45, aspect), 1.0, 1.72);
      const blendOut = 1.0 - smooth01(t, 6.9, 7.45);
      const scale = THREE.MathUtils.lerp(1.0, portraitBoost, blendOut);
      camPos.sub(camTarget).multiplyScalar(scale).add(camTarget);
    }

    this.camera.position.copy(camPos);
    this.controls.target.copy(camTarget);
    this.camera.lookAt(camTarget);

    // 10. Pixel-Exact setViewOffset Handoff into Live Docked `.globe-viewport` (t = 7.45s .. 9.0s)!
    const dockP = easeInOutCubic(smooth01(t, 7.45, OPENING_DURATION));
    if (dockP > 0.001 && this.getDockedRect && this.mode !== 'entered') {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const r = this.getDockedRect();
      if (r && r.width > 120 && r.height > 120) {
        const vx = THREE.MathUtils.lerp(0, r.left, dockP);
        const vy = THREE.MathUtils.lerp(0, r.top, dockP);
        const vw = THREE.MathUtils.lerp(W, r.width, dockP);
        const vh = THREE.MathUtils.lerp(H, r.height, dockP);
        this.camera.setViewOffset(vw, vh, -vx, -vy, W, H);
      }
    } else if (this.camera.view && this.camera.view.enabled && this.mode !== 'entered') {
      this.camera.clearViewOffset();
      const { width, height } = this._measureContainer();
      this.camera.aspect = width / Math.max(1, height);
      this.camera.updateProjectionMatrix();
    }
  }

  setLanguage(lang) {
    this.currentLang = lang;
    this.diorama?.setLanguage(lang, this.customLetter);
  }

  setCustomLetter(letter, { celebrate = false } = {}) {
    this.customLetter = letter || null;
    this.hasCustomLetter = Boolean(letter);
    this.diorama?.setLanguage(this.currentLang, this.customLetter);

    // Sync up to 4 custom hung photos directly onto the 3D Christmas tree's 4 photo ornaments!
    const customPhotos = Array.isArray(letter?.photos) ? letter.photos : letter?.photo ? [letter.photo] : [];
    for (let i = 0; i < this.photoOrnaments.length; i++) {
      const rec = this.photoOrnaments[i];
      const nextSrc = customPhotos[i] || '';
      if (nextSrc) {
        this._loadPhotoTexture(rec, nextSrc);
      } else if (rec.customApplied) {
        this._loadPhotoTexture(rec, '');
      }
    }

    if (!this.hangingLetter) return;
    const hl = this.hangingLetter;
    if (!this.hasCustomLetter) {
      hl.anchor.visible = false;
      hl.hasPhoto = false;
      hl.photoLoadToken += 1;
      if (hl.customPhotoTex) {
        hl.frontMat.map = hl.frontEnvelopeTex;
        hl.frontMat.needsUpdate = true;
        hl.customPhotoTex.dispose();
        hl.customPhotoTex = null;
      }
      this.letterCelebrateEnergy = 0;
      this.onLetterAnchorUpdate?.({ visible: false, x: 0, y: 0, facingCamera: false });
      return;
    }

    const theme = SEAL_THEMES[letter.seal] || SEAL_THEMES.crimson;
    hl.sealMat.color.setHex(theme.hex);
    hl.sealMat.emissive.setHex(theme.hex);

    // Switch front face dynamically between Sealed Wax Envelope and Gilded Hanging Photo Frame!
    const photoSrc = customPhotos[0] || '';
    const photoCount = customPhotos.length;
    hl.photoLoadToken += 1;
    const token = hl.photoLoadToken;
    if (photoSrc) {
      // Shift raised 3D wax seal to bottom-right jewel corner so photo stays 100% unobstructed!
      hl.waxDisc.position.set(0.106, -0.180, 0.018);
      hl.waxDisc.scale.setScalar(0.72);
      hl.waxStar.position.set(0.106, -0.180, 0.024);
      hl.waxStar.scale.setScalar(0.72);

      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (this.disposed || token !== hl.photoLoadToken) return;
        const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy?.() || 4;
        const nextTex = createHangingPhotoFrameTexture(img, maxAniso, photoCount);
        const oldCustom = hl.customPhotoTex;
        hl.customPhotoTex = nextTex;
        hl.frontMat.map = nextTex;
        hl.frontMat.needsUpdate = true;
        hl.hasPhoto = true;
        if (oldCustom) oldCustom.dispose();
      };
      img.src = photoSrc;
    } else {
      hl.hasPhoto = false;
      hl.waxDisc.position.set(0, -0.114, 0.018);
      hl.waxDisc.scale.setScalar(1.0);
      hl.waxStar.position.set(0, -0.114, 0.026);
      hl.waxStar.scale.setScalar(1.0);
      if (hl.customPhotoTex) {
        hl.frontMat.map = hl.frontEnvelopeTex;
        hl.frontMat.needsUpdate = true;
        hl.customPhotoTex.dispose();
        hl.customPhotoTex = null;
      }
    }

    if (this.mode === 'entered') {
      hl.anchor.visible = true;
      if (celebrate) {
        this.letterCelebrateEnergy = 1.65;
        hl.currentScale = 0.25;
        this.triggerSnowBurst(0.85);
        this.resetToFrontView(640);
        if (this.giftSparkBurst) {
          const origin = new THREE.Vector3();
          hl.hitProxy.getWorldPosition(origin);
          this.giftSparkBurst.origin.copy(origin);
          this.giftSparkBurst.age = 0;
          this.giftSparkBurst.points.visible = true;
          this.giftSparkBurst.mat.opacity = 1;
        }
      }
    }
  }

  // Public opening ceremony controls
  startOpening() {
    if (this.prefersReducedMotion) {
      this.skipOpening();
      return;
    }
    this.mode = 'opening';
    this.hasSettled = false;
    this.openingTime = 0;
    this.firedSweepCue = false;
    this.closeSecretGift();
    this.diorama.resetTrail();
    if (this.controls) this.controls.enabled = false;
  }

  pauseOpening() {
    if (this.mode === 'opening') {
      this.mode = 'paused';
    }
  }

  resumeOpening() {
    if (this.mode === 'paused') {
      this.mode = 'opening';
    }
  }

  setOpeningTime(seconds) {
    // Allows clean deterministic inspection/scrubbing of any beat in tests
    const clamped = THREE.MathUtils.clamp(seconds, 0, OPENING_DURATION);
    this.openingTime = clamped;
    if (clamped >= OPENING_DURATION) {
      this.skipOpening();
      return;
    }
    this.mode = clamped === 0 ? 'cover' : 'paused';
    if (this.controls) this.controls.enabled = false;
    this._applyOpeningChoreography(clamped, clamped);
    this.renderer.render(this.scene, this.camera);
  }

  skipOpening() {
    this.openingTime = OPENING_DURATION;
    this._finishToInteractive();
  }

  resetToCover() {
    this.mode = 'cover';
    this.hasSettled = false;
    this.openingTime = 0;
    this.firedSweepCue = false;
    this.closeSecretGift();
    this.cameraAnim = null;
    this.setAutoOrbit(false);
    this.diorama.resetTrail();
    if (this.controls) this.controls.enabled = false;
    if (this.camera.view && this.camera.view.enabled) {
      this.camera.clearViewOffset();
    }
    this._handleResize();
    this._applyOpeningChoreography(0, 0);
  }

  _finishToInteractive() {
    if (this.hasSettled && this.mode === 'entered') return;
    this.mode = 'entered';
    this.hasSettled = true;
    this.openingTime = OPENING_DURATION;

    // Ensure every interactive element is at 100% full settled state
    this._applyOpeningChoreography(OPENING_DURATION, this.timer.getElapsed());
    this.diorama.root.visible = false;
    this.sweepRingGroup.visible = false;
    this.glassClipPlane.constant = 10.0;
    this.fresnelMat.uniforms.uRevealY.value = 10.0;
    this.fresnelMat.uniforms.uSweepActive.value = 0.0;
    this.contactShadow.material.opacity = 0.82;
    this.heroStarGroup.position.set(0, 1.40, 0);
    this.heroStarGroup.scale.setScalar(1);
    if (this.trainSystemGroup) {
      this.trainSystemGroup.visible = true;
      this.trainSystemGroup.scale.setScalar(1);
    }
    for (const rec of this.photoOrnaments) {
      rec.anchor.visible = true;
      rec.revealScale = 1;
      rec.swayPivot.rotation.y = 0;
    }
    if (this.hangingLetter) {
      this.hangingLetter.anchor.visible = this.hasCustomLetter;
      this.hangingLetter.revealScale = 1;
      this.hangingLetter.swayPivot.rotation.y = 0;
      this.hangingLetter.swayPivot.scale.setScalar(1);
    }

    // Notify host UI to dock the canvas into `.globe-viewport`, then clearViewOffset synchronously on the SAME frame!
    this.onOpeningComplete?.();

    this.camera.clearViewOffset();
    this.camera.position.copy(FRONT_CAMERA_POS);
    this.controls.target.set(0, TARGET_Y, 0);
    this.camera.lookAt(this.controls.target);
    this.controls.enabled = true;
    this._handleResize();
    this.controls.update(0);
    this.triggerSnowBurst(0.75);
    this.renderer.render(this.scene, this.camera);
  }

  _setPointerNdc(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.set(
      ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
    );
  }

  _hitTestTarget(event) {
    if (this.mode !== 'entered') return null;
    this._setPointerNdc(event);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveHitMeshes, false);
    if (hits.length > 0) {
      for (const hit of hits) {
        const ud = hit.object.userData;
        if (ud.kind === 'letter') {
          if (this.hasCustomLetter) return { kind: 'letter' };
          continue;
        }
        if (ud.kind === 'photo') return { kind: 'photo', index: ud.photoIndex };
        if (ud.kind === 'gift') return { kind: 'gift', index: ud.giftIndex };
        if (ud.kind === 'star') return { kind: 'star' };
      }
    }
    return null;
  }

  triggerStarWish() {
    this.starWishEnergy = 1.6;
    if (this.wishBurst) {
      this.wishBurst.age = 0;
      this.wishBurst.points.visible = true;
      this.wishBurst.mat.opacity = 1;
    }
    this.triggerSnowBurst(0.55);
  }

  openSecretGift(giftIndex) {
    const g = this.secretGifts[giftIndex];
    if (!g) return;
    this.openGiftIndex = giftIndex;

    if (this.giftSparkBurst) {
      const origin = new THREE.Vector3();
      g.group.getWorldPosition(origin);
      origin.y += 0.14;
      this.giftSparkBurst.origin.copy(origin);
      this.giftSparkBurst.age = 0;
      this.giftSparkBurst.points.visible = true;
      this.giftSparkBurst.mat.opacity = 1;
    }
  }

  closeSecretGift() {
    this.openGiftIndex = -1;
  }

  _bindInteractions() {
    this._onPointerDown = (e) => {
      if (this.mode !== 'entered') return;
      this.activePointers.add(e.pointerId);
      if (this.activePointers.size > 1) {
        this.pointerDownInfo = null;
        return;
      }
      this.pointerDownInfo = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        time: performance.now(),
        moved: false,
      };
    };

    this._onPointerMove = (e) => {
      if (this.mode !== 'entered') {
        this.canvas.style.cursor = 'default';
        return;
      }
      if (this.pointerDownInfo && this.pointerDownInfo.pointerId === e.pointerId) {
        const dist = Math.hypot(e.clientX - this.pointerDownInfo.x, e.clientY - this.pointerDownInfo.y);
        if (dist > 6) this.pointerDownInfo.moved = true;
      }

      if (e.pointerType === 'mouse' && this.activePointers.size === 0) {
        const hit = this._hitTestTarget(e);
        this.hoveredTarget = hit;
        this.canvas.style.cursor = hit ? 'pointer' : 'grab';
      } else if (this.activePointers.size > 0) {
        this.canvas.style.cursor = 'grabbing';
      }
    };

    this._onPointerUp = (e) => {
      this.activePointers.delete(e.pointerId);
      if (this.mode !== 'entered') return;
      const info = this.pointerDownInfo;
      if (info && info.pointerId === e.pointerId) {
        const dist = Math.hypot(e.clientX - info.x, e.clientY - info.y);
        const dt = performance.now() - info.time;
        this.pointerDownInfo = null;

        if (!info.moved && dist <= 6 && dt < 450 && this.activePointers.size === 0) {
          const hit = this._hitTestTarget(e);
          if (hit) {
            if (hit.kind === 'letter') {
              this.letterCelebrateEnergy = Math.max(this.letterCelebrateEnergy, 0.9);
              this.onSelectLetter?.();
            } else if (hit.kind === 'photo') {
              this.onSelectPhoto?.(hit.index);
            } else if (hit.kind === 'star') {
              this.triggerStarWish();
              this.onSelectStar?.();
            } else if (hit.kind === 'gift') {
              this.openSecretGift(hit.index);
              this.onSelectGift?.(hit.index);
            }
          }
        }
      }
      if (e.pointerType === 'mouse') {
        const hit = this._hitTestTarget(e);
        this.hoveredTarget = hit;
        this.canvas.style.cursor = hit ? 'pointer' : 'grab';
      }
    };

    this._onPointerCancel = (e) => {
      this.activePointers.delete(e.pointerId);
      this.pointerDownInfo = null;
    };

    this._onPointerLeave = () => {
      this.hoveredTarget = null;
      this.canvas.style.cursor = this.mode === 'entered' ? 'grab' : 'default';
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointercancel', this._onPointerCancel);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
  }

  _bindResize() {
    this._handleResize = () => {
      if (this.disposed || !this.renderer) return;
      const { width, height } = this._measureContainer();
      const isCoarseMobile = window.matchMedia('(pointer: coarse)').matches;
      const maxDpr = isCoarseMobile ? 1.75 : 2.0;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      if (!this.camera.view || !this.camera.view.enabled) {
        this.camera.aspect = width / Math.max(1, height);
        this.camera.updateProjectionMatrix();
      }
      this.renderer.setSize(width, height, false);
      if (this.snowData) {
        this.snowData.mat.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
      }
      if (this.glitterData) {
        this.glitterData.mat.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
      }
    };

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this._handleResize());
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('resize', this._handleResize);
  }

  setAutoOrbit(enabled) {
    this.autoOrbitEnabled = Boolean(enabled);
    if (this.controls) {
      this.controls.autoRotate = this.autoOrbitEnabled;
    }
    return this.autoOrbitEnabled;
  }

  toggleAutoOrbit() {
    return this.setAutoOrbit(!this.autoOrbitEnabled);
  }

  _animateCameraTo(targetSpherical, durationMs = 820) {
    if (!this.camera || !this.controls) return;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const startSph = new THREE.Spherical().setFromVector3(offset);

    let dTheta = targetSpherical.theta - startSph.theta;
    while (dTheta > Math.PI) dTheta -= Math.PI * 2;
    while (dTheta < -Math.PI) dTheta += Math.PI * 2;

    if (this.prefersReducedMotion || durationMs <= 0) {
      const endPos = new THREE.Vector3()
        .setFromSphericalCoords(targetSpherical.radius, targetSpherical.phi, targetSpherical.theta)
        .add(this.controls.target);
      this.camera.position.copy(endPos);
      this.camera.lookAt(this.controls.target);
      this.controls.update(0);
      this.cameraAnim = null;
      return;
    }

    this.cameraAnim = {
      startTime: performance.now(),
      duration: durationMs,
      startSph,
      targetSph: {
        radius: targetSpherical.radius,
        phi: targetSpherical.phi,
        theta: startSph.theta + dTheta,
      },
    };
  }

  resetToFrontView(durationMs = 820) {
    const frontOffset = FRONT_CAMERA_POS.clone().sub(new THREE.Vector3(0, TARGET_Y, 0));
    const frontSph = new THREE.Spherical().setFromVector3(frontOffset);
    this._animateCameraTo(frontSph, durationMs);
  }

  setViewPreset(azimuthDeg, polarDeg = 86, distance = 7.35) {
    const sph = new THREE.Spherical(
      distance,
      THREE.MathUtils.degToRad(polarDeg),
      THREE.MathUtils.degToRad(azimuthDeg)
    );
    this._animateCameraTo(sph, 0);
  }

  triggerSnowBurst(strength = 1.0) {
    this.snowBurstEnergy = Math.min(1.6, Math.max(this.snowBurstEnergy, strength));
    if (this.snowData) {
      const { positions, count, maxR } = this.snowData;
      for (let i = 0; i < count; i++) {
        if (i % 3 === 0) {
          const y = positions[i * 3 + 1];
          if (y < GLOBE_CENTER_Y) {
            positions[i * 3 + 1] = Math.min(GLOBE_CENTER_Y + maxR * 0.85, y + 0.35 + Math.random() * 0.55);
          }
        }
      }
      this.snowData.geo.attributes.position.needsUpdate = true;
    }
  }

  getOrnamentScreenPoint(index) {
    const record = this.photoOrnaments[index];
    if (!record || !this.camera || !this.canvas) return null;
    const worldPos = new THREE.Vector3();
    record.hitProxy.getWorldPosition(worldPos);
    const projected = worldPos.clone().project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + ((projected.x + 1) / 2) * rect.width,
      y: rect.top + ((-projected.y + 1) / 2) * rect.height,
      ndcZ: projected.z,
      facingCamera: this._isOrnamentFacingCamera(record),
    };
  }

  _isOrnamentFacingCamera(record) {
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(
      record.anchor.getWorldQuaternion(new THREE.Quaternion())
    );
    const toCam = this.camera.position
      .clone()
      .sub(record.anchor.getWorldPosition(new THREE.Vector3()))
      .normalize();
    return normal.dot(toCam) > 0.15;
  }

  _projectWorldObject(obj) {
    if (!obj || !this.camera || !this.canvas) return null;
    const worldPos = new THREE.Vector3();
    obj.getWorldPosition(worldPos);
    const projected = worldPos.clone().project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + ((projected.x + 1) / 2) * rect.width,
      y: rect.top + ((-projected.y + 1) / 2) * rect.height,
      ndcZ: projected.z,
    };
  }

  getDebugSnapshot() {
    if (!this.camera || !this.controls) return { ready: false };
    const offset = this.camera.position.clone().sub(this.controls.target);
    const sph = new THREE.Spherical().setFromVector3(offset);
    return {
      ready: !this.contextLost,
      mode: this.mode,
      openingTime: Number(this.openingTime.toFixed(2)),
      cameraPos: this.camera.position.toArray().map((n) => Number(n.toFixed(3))),
      azimuthDeg: Number(THREE.MathUtils.radToDeg(sph.theta).toFixed(1)),
      polarDeg: Number(THREE.MathUtils.radToDeg(sph.phi).toFixed(1)),
      distance: Number(sph.radius.toFixed(3)),
      autoOrbit: this.autoOrbitEnabled,
      snowBurstEnergy: Number(this.snowBurstEnergy.toFixed(2)),
      trainAngle: Number(this.trainAngle.toFixed(3)),
      openGiftIndex: this.openGiftIndex,
      starWishEnergy: Number(this.starWishEnergy.toFixed(2)),
      hasCustomLetter: this.hasCustomLetter,
      hasCustomPhoto: Boolean(this.customLetter?.photos?.length),
      customPhotoCount: this.customLetter?.photos?.length || 0,
      customPhotoLoaded: Boolean(this.hangingLetter?.hasPhoto),
      customOrnamentsLoaded: this.photoOrnaments.filter((o) => o.customApplied).length,
      hangingLetterPoint:
        this.hasCustomLetter && this.hangingLetter ? this._projectWorldObject(this.hangingLetter.hitProxy) : null,
      ornamentTexturesLoaded: this.photoOrnaments.every((o) => o.loaded),
      ornaments: this.photoOrnaments.map((o) => this.getOrnamentScreenPoint(o.index)),
      starPoint: this._projectWorldObject(this.starHitProxy),
      secretGiftPoints: this.secretGifts.map((g) => this._projectWorldObject(g.hitProxy)),
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    };
  }

  _tick() {
    if (this.disposed || this.contextLost) return;
    this.timer.update();
    const dt = Math.min(0.05, this.timer.getDelta());
    const elapsed = this.timer.getElapsed();

    if (this.mode === 'cover') {
      this._applyOpeningChoreography(0, elapsed);
    } else if (this.mode === 'opening') {
      this.openingTime = Math.min(OPENING_DURATION, this.openingTime + dt);
      if (!this.firedSweepCue && this.openingTime >= 4.75) {
        this.firedSweepCue = true;
        this.onOpeningCue?.('glassSweep');
      }
      this._applyOpeningChoreography(this.openingTime, elapsed);
      if (this.openingTime >= 2.8) {
        this._updateTrainPose(dt, elapsed);
      }
      this.onOpeningProgress?.(this.openingTime / OPENING_DURATION, this.openingTime);
      if (this.openingTime >= OPENING_DURATION) {
        this._finishToInteractive();
        return;
      }
    } else if (this.mode === 'paused') {
      this._applyOpeningChoreography(this.openingTime, elapsed);
    } else {
      // Interactive 360° snowglobe mode
      if (this.cameraAnim) {
        const p = Math.min(1, (performance.now() - this.cameraAnim.startTime) / this.cameraAnim.duration);
        const ease = easeInOutCubic(p);
        const r = THREE.MathUtils.lerp(this.cameraAnim.startSph.radius, this.cameraAnim.targetSph.radius, ease);
        const phi = THREE.MathUtils.lerp(this.cameraAnim.startSph.phi, this.cameraAnim.targetSph.phi, ease);
        const theta = THREE.MathUtils.lerp(this.cameraAnim.startSph.theta, this.cameraAnim.targetSph.theta, ease);
        this.camera.position.setFromSphericalCoords(r, phi, theta).add(this.controls.target);
        this.camera.lookAt(this.controls.target);
        if (p >= 1) this.cameraAnim = null;
      }

      this.controls.update(dt);

      const motionScale = this.prefersReducedMotion ? 0.15 : 1.0;
      for (let i = 0; i < this.lightNodes.length; i++) {
        const item = this.lightNodes[i];
        const wave = 0.5 + 0.5 * Math.sin(elapsed * item.speed * motionScale + item.phase);
        item.halo.material.opacity = 0.34 + wave * 0.34;
        const s = item.baseScale * (0.88 + wave * 0.24);
        item.halo.scale.set(s, s, 1);
        item.bulbMat.emissiveIntensity = 1.6 + wave * 0.9;
      }

      // Vintage miniature Christmas train circling continuously around the golden railway
      this._updateTrainPose(dt, elapsed);

      // Tree-top star hover glow + "Make a Wish" burst energy
      this.starWishEnergy = Math.max(0, this.starWishEnergy - dt * 0.72);
      const starHovered = this.hoveredTarget?.kind === 'star';
      const starPulse = 0.5 + 0.5 * Math.sin(elapsed * 1.6 * motionScale);
      this.heroStarGroup.rotation.set(
        0,
        Math.sin(elapsed * 0.45 * motionScale) * 0.18 + this.starWishEnergy * 2.2,
        0
      );
      const targetStarScale = 1.0 + (starHovered ? 0.12 : 0) + this.starWishEnergy * 0.14;
      const curStarScale = THREE.MathUtils.lerp(this.heroStarGroup.scale.x, targetStarScale, Math.min(1, dt * 10));
      this.heroStarGroup.scale.setScalar(curStarScale);
      this.starMat.emissiveIntensity = 0.48 + (starHovered ? 0.35 : 0) + this.starWishEnergy * 0.95;
      this.starHalo.material.opacity = Math.min(1, 0.54 + starPulse * 0.26 + this.starWishEnergy * 0.42);
      const hs = 0.74 + starPulse * 0.12 + this.starWishEnergy * 0.42;
      this.starHalo.scale.set(hs, hs, 1);

      if (this.treeGlowLight) {
        this.treeGlowLight.intensity = 2.95 + Math.sin(elapsed * 1.3 * motionScale) * 0.28 + this.starWishEnergy * 0.8;
      }

      // Photo ornament hover lift & micro sway
      for (let i = 0; i < this.photoOrnaments.length; i++) {
        const rec = this.photoOrnaments[i];
        const isHover = this.hoveredTarget?.kind === 'photo' && this.hoveredTarget.index === i;
        const targetScale = isHover ? 1.08 : 1.0;
        rec.currentScale = THREE.MathUtils.lerp(rec.currentScale, targetScale, Math.min(1, dt * 10));
        rec.swayPivot.scale.setScalar(rec.currentScale);

        const targetEmissive = isHover ? 0.35 : 0.0;
        rec.bezelMat.emissive.setHex(0xe5b864);
        rec.bezelMat.emissiveIntensity = THREE.MathUtils.lerp(
          rec.bezelMat.emissiveIntensity,
          targetEmissive,
          Math.min(1, dt * 10)
        );

        if (!this.prefersReducedMotion) {
          rec.swayPivot.rotation.z = Math.sin(elapsed * 0.9 + i * 1.7) * 0.025;
        }
      }

      // Personal Hero Hanging Letter: warm breathing glow, orbiting stardust ring & live callout projection!
      if (this.hangingLetter && this.hasCustomLetter) {
        const hl = this.hangingLetter;
        hl.anchor.visible = true;
        this.letterCelebrateEnergy = Math.max(0, this.letterCelebrateEnergy - dt * 0.95);
        const isHover = this.hoveredTarget?.kind === 'letter';
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.4 * motionScale);

        const targetScale = 1.12 + (isHover ? 0.14 : 0.0) + pulse * 0.028 + this.letterCelebrateEnergy * 0.14;
        hl.currentScale = THREE.MathUtils.lerp(hl.currentScale, targetScale, Math.min(1, dt * 8.5));
        hl.swayPivot.scale.setScalar(hl.currentScale);

        if (!this.prefersReducedMotion) {
          hl.swayPivot.rotation.z = Math.sin(elapsed * 1.65) * 0.048;
          hl.swayPivot.rotation.y = Math.sin(elapsed * 1.1) * 0.065;
        }

        // Prominent radiant warm-gold halo & bezel shimmer so recipient spots it instantly (keep photo face crisp without milky wash!)
        hl.bezelMat.emissiveIntensity = 0.28 + pulse * 0.28 + (isHover ? 0.36 : 0) + this.letterCelebrateEnergy * 0.45;
        hl.frontMat.emissiveIntensity = hl.hasPhoto ? 0.0 : 0.12 + pulse * 0.10 + (isHover ? 0.14 : 0);
        hl.auraHalo.material.opacity = Math.min(1, 0.58 + pulse * 0.28 + (isHover ? 0.18 : 0) + this.letterCelebrateEnergy * 0.25);
        const haloW = 0.62 + pulse * 0.14 + this.letterCelebrateEnergy * 0.22;
        hl.auraHalo.scale.set(haloW, haloW * 0.90, 1);

        // Orbiting golden stardust particles circling the envelope
        const rPos = hl.ringPos;
        for (let i = 0; i < hl.ringCount; i++) {
          const a = (i / hl.ringCount) * Math.PI * 2 + elapsed * (this.prefersReducedMotion ? 0.25 : 1.05);
          rPos[i * 3] = Math.cos(a) * 0.205;
          rPos[i * 3 + 1] = Math.sin(a) * 0.155;
          rPos[i * 3 + 2] = Math.sin(a * 2.0 + elapsed) * 0.045;
        }
        hl.ringGeo.attributes.position.needsUpdate = true;
        hl.orbitSparks.material.opacity = 0.65 + pulse * 0.30;

        // Project callout anchor into `.globe-viewport` coordinates
        if (this.onLetterAnchorUpdate && this.canvas) {
          const worldPt = new THREE.Vector3();
          hl.calloutAnchor.getWorldPosition(worldPt);
          const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(
            hl.anchor.getWorldQuaternion(new THREE.Quaternion())
          );
          const toCam = this.camera.position.clone().sub(worldPt).normalize();
          const facingCamera = normal.dot(toCam) > 0.18;
          const projected = worldPt.clone().project(this.camera);
          const rect = this.canvas.getBoundingClientRect();
          const px = ((projected.x + 1) / 2) * rect.width;
          const py = ((-projected.y + 1) / 2) * rect.height;
          const inBounds = px > 12 && px < rect.width - 12 && py > 18 && py < rect.height - 18;
          this.onLetterAnchorUpdate({
            visible: facingCamera && inBounds,
            x: px,
            y: py,
            facingCamera,
          });
        }
      } else if (this.onLetterAnchorUpdate) {
        this.onLetterAnchorUpdate({ visible: false, x: 0, y: 0, facingCamera: false });
      }

      // Secret interactive hinged gift lids (subtle hover peek + wide spring open when selected!)
      for (const g of this.secretGifts) {
        if (!g) continue;
        const isOpen = this.openGiftIndex === g.index;
        const isHovered = this.hoveredTarget?.kind === 'gift' && this.hoveredTarget.index === g.index;
        const targetAngle = isOpen ? -1.12 : isHovered ? -0.18 : 0.0;
        g.lidAngle = THREE.MathUtils.lerp(g.lidAngle, targetAngle, Math.min(1, dt * 9));
        g.lidPivot.rotation.x = g.lidAngle;
        if (g.innerGlow) {
          const targetGlow = isOpen ? 0.78 : isHovered ? 0.22 : 0.0;
          g.innerGlow.material.opacity = THREE.MathUtils.lerp(
            g.innerGlow.material.opacity,
            targetGlow,
            Math.min(1, dt * 8)
          );
        }
      }

      // Helical golden starlight wish particle burst
      if (this.wishBurst && this.wishBurst.points.visible) {
        const wb = this.wishBurst;
        wb.age += dt;
        if (wb.age > 2.6) {
          wb.points.visible = false;
        } else {
          for (let i = 0; i < wb.count; i++) {
            const s = wb.seeds[i];
            const localT = Math.max(0, wb.age - s.delay);
            const rise = Math.sin(Math.min(1, localT * 0.72) * Math.PI * 0.85);
            const r = s.radius * (0.35 + localT * 0.95);
            const ang = s.angle + localT * 2.8 * s.speed;
            const y = Math.min(GLOBE_CENTER_Y + GLOBE_RADIUS - 0.14, 1.38 + rise * 0.42 - Math.max(0, localT - 1.1) * 0.35);
            wb.positions[i * 3] = Math.cos(ang) * r;
            wb.positions[i * 3 + 1] = y;
            wb.positions[i * 3 + 2] = Math.sin(ang) * r;
          }
          wb.geo.attributes.position.needsUpdate = true;
          wb.mat.opacity = Math.max(0, 1 - wb.age / 2.5);
        }
      }

      // Secret gift golden spark fountain
      if (this.giftSparkBurst && this.giftSparkBurst.points.visible) {
        const gb = this.giftSparkBurst;
        gb.age += dt;
        if (gb.age > 1.7) {
          gb.points.visible = false;
        } else {
          for (let i = 0; i < gb.count; i++) {
            const vel = gb.velocities[i];
            const t = gb.age;
            gb.positions[i * 3] = gb.origin.x + vel.x * t;
            gb.positions[i * 3 + 1] = gb.origin.y + vel.y * t - 0.22 * t * t;
            gb.positions[i * 3 + 2] = gb.origin.z + vel.z * t;
          }
          gb.geo.attributes.position.needsUpdate = true;
          gb.mat.opacity = Math.max(0, 1 - gb.age / 1.65);
        }
      }
    }

    // 3D falling snow physics (runs both once awakened in Act 3 and continuously in Interactive Mode)
    if (this.snowData && this.snowData.points.visible) {
      const { geo, mat, positions, velocities, count, maxR } = this.snowData;
      this.snowBurstEnergy = Math.max(0, this.snowBurstEnergy - dt * 0.28);
      const burst = this.snowBurstEnergy;
      const speedMul = this.prefersReducedMotion ? 0.25 : 1.0 + burst * 1.65;

      for (let i = 0; i < count; i++) {
        const v = velocities[i];
        let x = positions[i * 3];
        let y = positions[i * 3 + 1];
        let z = positions[i * 3 + 2];

        if (burst > 0.01 && !this.prefersReducedMotion) {
          const swirlStep = dt * burst * 2.1;
          const cosS = Math.cos(swirlStep);
          const sinS = Math.sin(swirlStep);
          const nx = x * cosS - z * sinS;
          const nz = x * sinS + z * cosS;
          x = nx;
          z = nz;
          y += Math.sin(elapsed * 2.5 + v.swirlAngle) * dt * burst * 0.45;
        }

        x += Math.sin(elapsed * v.driftSpeed + v.swirlAngle) * v.swirlRadius * dt * speedMul;
        z += Math.cos(elapsed * v.driftSpeed * 0.9 + v.swirlAngle) * v.swirlRadius * dt * speedMul;
        y -= v.fallSpeed * dt * (this.prefersReducedMotion ? 0.22 : 1.0 + burst * 0.55);

        if (y < -0.82) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * (maxR * 0.78);
          x = Math.cos(ang) * rad;
          z = Math.sin(ang) * rad;
          const maxDomeY = Math.sqrt(Math.max(0.05, maxR * maxR - rad * rad));
          y = GLOBE_CENTER_Y + maxDomeY * (0.45 + Math.random() * 0.5);
        }

        const dy = y - GLOBE_CENTER_Y;
        const d = Math.hypot(x, dy, z);
        if (d > maxR) {
          const pull = (maxR * 0.97) / d;
          x *= pull;
          y = GLOBE_CENTER_Y + dy * pull;
          z *= pull;
        }

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
      }

      geo.attributes.position.needsUpdate = true;
      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uBurst.value = Math.min(1, burst);
    }

    // Gentle drift & liquid sparkle of champagne-gold micro-glitter inside the sphere
    if (this.glitterData && this.glitterData.points.visible) {
      const gd = this.glitterData;
      const burst = this.snowBurstEnergy;
      const fallStep = dt * (this.prefersReducedMotion ? 0.025 : 0.075 + burst * 0.14);
      for (let i = 0; i < gd.count; i++) {
        let x = gd.positions[i * 3];
        let y = gd.positions[i * 3 + 1];
        let z = gd.positions[i * 3 + 2];

        if (burst > 0.02 && !this.prefersReducedMotion) {
          const sw = dt * burst * 1.9;
          const c = Math.cos(sw);
          const s = Math.sin(sw);
          const nx = x * c - z * s;
          const nz = x * s + z * c;
          x = nx;
          z = nz;
        }
        x += Math.sin(elapsed * 0.65 + i) * 0.04 * dt;
        z += Math.cos(elapsed * 0.55 + i) * 0.04 * dt;
        y -= fallStep;
        if (y < -0.78) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * (gd.maxR * 0.72);
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
          y = GLOBE_CENTER_Y + Math.sqrt(Math.max(0.05, gd.maxR * gd.maxR - r * r)) * 0.82;
        }
        const dy = y - GLOBE_CENTER_Y;
        const dist = Math.hypot(x, dy, z);
        if (dist > gd.maxR) {
          const pull = (gd.maxR * 0.96) / dist;
          x *= pull;
          y = GLOBE_CENTER_Y + dy * pull;
          z *= pull;
        }
        gd.positions[i * 3] = x;
        gd.positions[i * 3 + 1] = y;
        gd.positions[i * 3 + 2] = z;
      }
      gd.geo.attributes.position.needsUpdate = true;
      gd.mat.uniforms.uTime.value = elapsed;
      gd.mat.uniforms.uBurst.value = Math.min(1, burst);
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.timer.dispose();
    if (this.resizeObserver) this.resizeObserver.disconnect();
    window.removeEventListener('resize', this._handleResize);
    if (this.canvas) {
      this.canvas.removeEventListener('webglcontextlost', this._onContextLost);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      this.canvas.removeEventListener('pointermove', this._onPointerMove);
      this.canvas.removeEventListener('pointerup', this._onPointerUp);
      this.canvas.removeEventListener('pointercancel', this._onPointerCancel);
      this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
    }
    this.controls?.dispose();
    this.scene?.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const m of mats) {
        for (const val of Object.values(m)) {
          if (val && val.isTexture) val.dispose();
        }
        m.dispose();
      }
    });
    this.envRT?.dispose();
    this.renderer?.setAnimationLoop(null);
    this.renderer?.dispose();
  }
}
