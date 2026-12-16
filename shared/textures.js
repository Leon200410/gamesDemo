import * as THREE from 'three';

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function createWoodPlankTexture() {
  if (cache.has('wood')) return cache.get('wood');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#331c12';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let y = 0; y < 512; y += plankH) {
    const shade = (y / plankH) % 2 === 0 ? '#3c2115' : '#2e1810';
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, 512, plankH - 2);
    // Subtle wood grain lines
    ctx.strokeStyle = 'rgba(20, 8, 4, 0.25)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g += 1) {
      const gy = y + 8 + g * 9;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (g % 2 ? 3 : -3), 340, gy + (g % 2 ? -2 : 2), 512, gy);
      ctx.stroke();
    }
    ctx.fillStyle = '#180c07';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('wood', tex);
  return tex;
}

export function createCasinoFeltTexture() {
  if (cache.has('felt')) return cache.get('felt');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 320);
  grad.addColorStop(0, '#13312b');
  grad.addColorStop(0.7, '#0c201e');
  grad.addColorStop(1, '#071112');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle fabric weave noise
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let i = 0; i < 4000; i += 1) {
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }

  // Gold inlay casino arcs
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 196, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('felt', tex);
  return tex;
}

export function createMarbleStageTexture() {
  if (cache.has('marble')) return cache.get('marble');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(256, 256, 18, 256, 256, 260);
  grad.addColorStop(0, '#22183a');
  grad.addColorStop(0.65, '#130e24');
  grad.addColorStop(1, '#090712');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Delicate gold marble veins
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.18)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 14; i += 1) {
    ctx.beginPath();
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s += 1) {
      x += (Math.random() - 0.5) * 140;
      y += (Math.random() - 0.5) * 140;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('marble', tex);
  return tex;
}

export function createRooftopTileTexture() {
  if (cache.has('rooftop')) return cache.get('rooftop');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let x = 0; x < 512; x += step) {
    for (let y = 0; y < 512; y += step) {
      const alt = ((x + y) / step) % 2 === 0;
      ctx.fillStyle = alt ? '#243146' : '#1b2537';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('rooftop', tex);
  return tex;
}

export function createSkylineWindowTexture() {
  if (cache.has('skylineWin')) return cache.get('skylineWin');
  const c = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#09101f';
  ctx.fillRect(0, 0, 256, 512);
  for (let y = 18; y < 490; y += 22) {
    for (let x = 16; x < 236; x += 26) {
      const r = Math.random();
      if (r < 0.34) {
        ctx.fillStyle = r < 0.14 ? '#fbbf24' : r < 0.26 ? '#38bdf8' : '#f472b6';
        ctx.globalAlpha = 0.45 + Math.random() * 0.45;
        ctx.fillRect(x, y, 14, 10);
      }
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set('skylineWin', tex);
  return tex;
}

export function createOrbSurfaceTexture({ color = '#F59E0B', accent = '#FDE047', tierNum = 1, icon = '✦' } = {}) {
  const key = `orb_${tierNum}_${color}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, accent);
  grad.addColorStop(0.5, color);
  grad.addColorStop(1, '#120b10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Equatorial gold filigree band so 3D rotation is clearly legible
  ctx.fillStyle = 'rgba(255, 248, 220, 0.22)';
  ctx.fillRect(0, 108, 512, 40);
  ctx.strokeStyle = 'rgba(255, 225, 140, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 108);
  ctx.lineTo(512, 108);
  ctx.moveTo(0, 148);
  ctx.lineTo(512, 148);
  ctx.stroke();

  // Front & back jewel crests
  [128, 384].forEach((cx) => {
    ctx.beginPath();
    ctx.arc(cx, 128, 42, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(12, 8, 12, 0.48)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fde68a';
    ctx.stroke();

    ctx.fillStyle = '#fffbeb';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, cx, 122);
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(`T${tierNum}`, cx, 152);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function createGlowSpriteTexture(colorHex = '#ffffff') {
  const key = `glow_${colorHex}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, colorHex);
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

/**
 * Loads a dark-background portrait PNG and generates a seamlessly edge-feathered
 * transparent CanvasTexture so 3D planes never show hard rectangular card edges.
 */
export function loadFeatheredPortraitTexture(url, { fadeStart = 0.56, fadeEnd = 0.96, keyDark = true } = {}) {
  const tex = new THREE.Texture();
  tex.colorSpace = THREE.SRGBColorSpace;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const w = img.naturalWidth || 512;
    const h = img.naturalHeight || 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);

    if (keyDark) {
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      const cx = w * 0.5;
      const cy = h * 0.48;
      for (let y = 0; y < h; y += 1) {
        const ny = (y - cy) / (h * 0.5);
        for (let x = 0; x < w; x += 1) {
          const idx = (y * w + x) * 4;
          const nx = (x - cx) / (w * 0.5);
          const radial = Math.hypot(nx, ny);
          const edgeAlpha =
            radial <= fadeStart ? 1 : radial >= fadeEnd ? 0 : 1 - (radial - fadeStart) / (fadeEnd - fadeStart);
          const lum = d[idx] * 0.299 + d[idx + 1] * 0.587 + d[idx + 2] * 0.114;
          const darkAlpha = lum < 16 ? Math.max(0, (lum - 4) / 12) : 1;
          // Keep bottom softly faded too
          const bottomFade = y > h * 0.86 ? Math.max(0, 1 - (y - h * 0.86) / (h * 0.14)) : 1;
          d[idx + 3] = Math.round(d[idx + 3] * edgeAlpha * darkAlpha * bottomFade);
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    tex.image = c;
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}
