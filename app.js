
const el = {
  detectedBadge: document.getElementById('detectedMonitorBadge'),
  nativeOption: document.getElementById('nativeOption'),
  fileInput: document.getElementById('fileInput'),
  demoImgBtn: document.getElementById('demoImgBtn'),
  downloadBtn: document.getElementById('downloadBtn'),
  shareLinkBtn: document.getElementById('shareLinkBtn'),
  shareLinkText: document.getElementById('shareLinkText'),
  offlineModalBtn: document.getElementById('offlineModalBtn'),
  installBtnLabel: document.getElementById('installBtnLabel'),
  offlineModal: document.getElementById('offlineModal'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  pwaInstallTriggerBtn: document.getElementById('pwaInstallTriggerBtn'),
  pwaInstallHint: document.getElementById('pwaInstallHint'),
  toastContainer: document.getElementById('toastContainer'),
  dropZone: document.getElementById('dropZone'),
  emptyState: document.getElementById('emptyState'),
  canvasWrapper: document.getElementById('canvasWrapper'),
  previewCanvas: document.getElementById('previewCanvas'),
  processingPill: document.getElementById('processingPill'),
  imageStats: document.getElementById('imageStats'),
  zoomInBtn: document.getElementById('zoomInBtn'),
  zoomOutBtn: document.getElementById('zoomOutBtn'),
  zoomLabel: document.getElementById('zoomLabel'),
  compareBtn: document.getElementById('compareBtn'),
  resetPanBtn: document.getElementById('resetPanBtn'),
  presetSelect: document.getElementById('presetSelect'),
  useMyMonitorBtn: document.getElementById('useMyMonitorBtn'),
  targetWidth: document.getElementById('targetWidth'),
  targetHeight: document.getElementById('targetHeight'),
  swapOrientationBtn: document.getElementById('swapOrientationBtn'),
  fitModes: document.getElementById('fitModes'),
  formatModes: document.getElementById('formatModes'),
  maxPresetBtn: document.getElementById('maxPresetBtn'),
  sharpenSlider: document.getElementById('sharpenSlider'),
  denoiseSlider: document.getElementById('denoiseSlider'),
  contrastSlider: document.getElementById('contrastSlider'),
  saturationSlider: document.getElementById('saturationSlider'),
  brightnessSlider: document.getElementById('brightnessSlider'),
  sharpenVal: document.getElementById('sharpenVal'),
  denoiseVal: document.getElementById('denoiseVal'),
  contrastVal: document.getElementById('contrastVal'),
  saturationVal: document.getElementById('saturationVal'),
  brightnessVal: document.getElementById('brightnessVal'),
};

const MIN_DIM = 64;
const MAX_DIM = 7680; // Até 8K UHD com segurança de memória

const state = {
  img: null,
  fileName: 'wallpaper',
  nativeW: 1920,
  nativeH: 1080,
  targetW: 1920,
  targetH: 1080,
  fit: 'cover',
  format: 'image/png',
  panX: 0,
  panY: 0,
  zoom: 1,
  sharpen: 65,
  denoise: 15,
  contrast: 8,
  saturation: 10,
  brightness: 0,
  comparingOriginal: false,
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0,
  startPanX: 0,
  startPanY: 0,
};
function showToast(msg, isError = false) {
  const div = document.createElement('div');
  div.className = `toast${isError ? ' error' : ''}`;
  div.textContent = msg;
  el.toastContainer.appendChild(div);
  setTimeout(() => {
    div.style.opacity = '0';
    div.style.transition = 'opacity 0.25s';
    setTimeout(() => div.remove(), 260);
  }, 2800);
}
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
if (location.protocol === 'file:') {
  el.offlineModalBtn?.classList.add('hidden');
}
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (el.installBtnLabel) el.installBtnLabel.textContent = 'Instalar App';
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  el.offlineModal.classList.add('hidden');
  showToast('Aplicativo instalado no seu aparelho!');
});

el.offlineModalBtn?.addEventListener('click', () => {
  el.offlineModal.classList.remove('hidden');
});

el.closeModalBtn?.addEventListener('click', () => {
  el.offlineModal.classList.add('hidden');
});

el.offlineModal?.addEventListener('click', (e) => {
  if (e.target === el.offlineModal) el.offlineModal.classList.add('hidden');
});

el.pwaInstallTriggerBtn?.addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
  } else {
    el.pwaInstallHint.innerHTML =
      '<strong>Como instalar neste navegador:</strong> clique no menu <strong>⋮</strong> (ou ícone de instalar na barra de endereço lá em cima) e escolha <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.';
    showToast('Veja a dica acima ou baixe o .ZIP na opção 2!');
  }
});
const STANDARD_RESOLUTIONS = [
  [1920, 1080], [2560, 1440], [3840, 2160], [1366, 768], [1600, 900],
  [1280, 720],  [1920, 1200], [2560, 1600], [2560, 1080], [3440, 1440],
  [5120, 1440], [1440, 900],  [2880, 1800], [2880, 1620], [3200, 1800],
  [1080, 1920], [1440, 2560], [2160, 3840], [7680, 4320],
];

function snapStandardResolution(rawW, rawH) {
  for (const [sw, sh] of STANDARD_RESOLUTIONS) {
    if (Math.abs(rawW - sw) <= 4 && Math.abs(rawH - sh) <= 4) {
      return [sw, sh];
    }
  }
  return [rawW, rawH];
}

function getFriendlyAspectRatio(w, h) {
  const r = w / h;
  const known = [
    [16 / 9, '16:9'],
    [16 / 10, '16:10'],
    [21 / 9, '21:9'],
    [64 / 27, '21:9'],
    [43 / 18, '21:9'],
    [32 / 9, '32:9'],
    [4 / 3, '4:3'],
    [3 / 2, '3:2'],
    [9 / 16, '9:16'],
    [10 / 16, '10:16'],
    [1, '1:1'],
  ];
  for (const [val, label] of known) {
    if (Math.abs(r - val) < 0.035) return label;
  }
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(w, h);
  return `${Math.round(w / d)}:${Math.round(h / d)}`;
}

function detectMonitor() {
  const dpr = window.devicePixelRatio || 1;
  const rawW = Math.round(window.screen.width * dpr);
  const rawH = Math.round(window.screen.height * dpr);
  const [w, h] = snapStandardResolution(rawW, rawH);

  state.nativeW = w;
  state.nativeH = h;

  const ratio = getFriendlyAspectRatio(w, h);
  el.detectedBadge.textContent = `Sua Tela: ${w} × ${h}px (${ratio})`;
  el.nativeOption.textContent = `Meu Monitor (${w} × ${h})`;

  if (el.presetSelect.value === 'native') {
    state.targetW = w;
    state.targetH = h;
    el.targetWidth.value = w;
    el.targetHeight.value = h;
  }
}

detectMonitor();
window.addEventListener('resize', detectMonitor);
function processPixelsCore(src, width, height, params) {
  const { sharpen, denoise, brightness, contrast, saturation } = params;
  const total = src.length;
  const hasColor = brightness !== 0 || contrast !== 0 || saturation !== 0;
  const work = new Uint8ClampedArray(src);

  if (hasColor) {
    const bFactor = 1 + brightness / 100;
    const cVal = (contrast / 100) * 128;
    const cFactor = (259 * (cVal + 255)) / (255 * (259 - cVal));
    const sFactor = 1 + saturation / 100;

    for (let i = 0; i < total; i += 4) {
      let r = work[i] * bFactor;
      let g = work[i + 1] * bFactor;
      let b = work[i + 2] * bFactor;

      if (contrast !== 0) {
        r = cFactor * (r - 128) + 128;
        g = cFactor * (g - 128) + 128;
        b = cFactor * (b - 128) + 128;
      }

      if (saturation !== 0) {
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = lum + (r - lum) * sFactor;
        g = lum + (g - lum) * sFactor;
        b = lum + (b - lum) * sFactor;
      }

      work[i] = r;
      work[i + 1] = g;
      work[i + 2] = b;
    }
  }

  if (sharpen <= 0 && denoise <= 0) {
    return work;
  }
  const out = new Uint8ClampedArray(work);
  const temp = new Float32Array(total);
  const blur = new Float32Array(total);

  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    for (let x = 0; x < width; x++) {
      const xm1 = Math.max(0, x - 1) * 4 + row;
      const x0 = x * 4 + row;
      const xp1 = Math.min(width - 1, x + 1) * 4 + row;

      temp[x0]     = (work[xm1]     + work[x0] * 2     + work[xp1]) * 0.25;
      temp[x0 + 1] = (work[xm1 + 1] + work[x0 + 1] * 2 + work[xp1 + 1]) * 0.25;
      temp[x0 + 2] = (work[xm1 + 2] + work[x0 + 2] * 2 + work[xp1 + 2]) * 0.25;
    }
  }

  const stride = width * 4;
  for (let y = 0; y < height; y++) {
    const ym1 = Math.max(0, y - 1) * stride;
    const y0 = y * stride;
    const yp1 = Math.min(height - 1, y + 1) * stride;

    for (let x = 0; x < stride; x += 4) {
      blur[y0 + x]     = (temp[ym1 + x]     + temp[y0 + x] * 2     + temp[yp1 + x]) * 0.25;
      blur[y0 + x + 1] = (temp[ym1 + x + 1] + temp[y0 + x + 1] * 2 + temp[yp1 + x + 1]) * 0.25;
      blur[y0 + x + 2] = (temp[ym1 + x + 2] + temp[y0 + x + 2] * 2 + temp[yp1 + x + 2]) * 0.25;
    }
  }

  const amount = (sharpen / 100) * 1.45;
  const denoiseMix = (denoise / 100) * 0.65;
  const edgeThreshold = 6 + denoise * 0.22;

  for (let i = 0; i < total; i += 4) {
    const r = work[i];
    const g = work[i + 1];
    const b = work[i + 2];

    const br = blur[i];
    const bg = blur[i + 1];
    const bb = blur[i + 2];

    const diffR = r - br;
    const diffG = g - bg;
    const diffB = b - bb;

    const mag = (Math.abs(diffR) + Math.abs(diffG) + Math.abs(diffB)) / 3;

    if (mag < edgeThreshold && denoiseMix > 0) {
      out[i]     = r + (br - r) * denoiseMix;
      out[i + 1] = g + (bg - g) * denoiseMix;
      out[i + 2] = b + (bb - b) * denoiseMix;
    } else if (amount > 0) {
      const boost = mag < edgeThreshold ? amount * (mag / edgeThreshold) : amount;
      out[i]     = r + diffR * boost;
      out[i + 1] = g + diffG * boost;
      out[i + 2] = b + diffB * boost;
    }
    out[i + 3] = 255;
  }

  return out;
}
let pixelWorker = null;
let currentJobId = 0;
let pendingResolve = null;

function initPixelWorker() {
  try {
    const workerSrc = `
      ${processPixelsCore.toString()}
      self.onmessage = function(e) {
        const { jobId, width, height, buffer, params } = e.data;
        const src = new Uint8ClampedArray(buffer);
        const result = processPixelsCore(src, width, height, params);
        self.postMessage({ jobId, width, height, buffer: result.buffer }, [result.buffer]);
      };
    `;
    const blob = new Blob([workerSrc], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    pixelWorker = new Worker(url);

    pixelWorker.onmessage = (e) => {
      const { jobId, width, height, buffer } = e.data;
      if (jobId !== currentJobId) return; // Ignora cálculos antigos se o usuário mexeu rápido no slider

      if (!state.comparingOriginal && el.previewCanvas.width === width && el.previewCanvas.height === height) {
        const ctx = el.previewCanvas.getContext('2d');
        const imgData = new ImageData(new Uint8ClampedArray(buffer), width, height);
        ctx.putImageData(imgData, 0, 0);
      }
      el.processingPill.classList.add('hidden');
      if (pendingResolve) {
        const r = pendingResolve;
        pendingResolve = null;
        r();
      }
    };

    pixelWorker.onerror = () => {
      pixelWorker = null;
      el.processingPill.classList.add('hidden');
    };
  } catch {
    pixelWorker = null;
  }
}

initPixelWorker();
function setLoadedImage(img, name) {
  state.img = img;
  state.fileName = name || 'wallpaper';
  state.panX = 0;
  state.panY = 0;
  state.zoom = 1;
  updateZoomLabel();

  el.emptyState.classList.add('hidden');
  el.canvasWrapper.classList.remove('hidden');
  el.downloadBtn.disabled = false;
  cachedStepCanvas = null;
  cachedStepKey = '';

  scheduleRender(true);
}

function loadImageFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast('Arquivo inválido! Escolha uma imagem (PNG, JPG, WebP, BMP ou GIF).', true);
    return;
  }
  const cleanName = file.name.replace(/\.[^/.]+$/, '') || 'wallpaper';
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    if (img.naturalWidth < 4 || img.naturalHeight < 4) {
      showToast('Essa imagem parece corrompida ou vazia.', true);
      return;
    }
    setLoadedImage(img, cleanName);
    showToast(`Imagem carregada (${img.naturalWidth}×${img.naturalHeight}px)`);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    showToast('Não foi possível abrir essa imagem. Tente outro arquivo.', true);
  };
  img.src = url;
}

el.fileInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (file) loadImageFile(file);
  el.fileInput.value = '';
});
el.demoImgBtn?.addEventListener('click', () => {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 720;
  const x = c.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#090d1f');
  sky.addColorStop(0.45, '#2b1954');
  sky.addColorStop(0.75, '#9b2c6b');
  sky.addColorStop(1, '#f97316');
  x.fillStyle = sky;
  x.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 160; i++) {
    const sx = (i * 173) % 1280;
    const sy = (i * 97) % 380;
    x.fillStyle = i % 3 === 0 ? '#ffffff' : '#c7d2fe';
    x.fillRect(sx, sy, i % 5 === 0 ? 2.2 : 1.3, i % 5 === 0 ? 2.2 : 1.3);
  }
  const sun = x.createLinearGradient(0, 230, 0, 470);
  sun.addColorStop(0, '#fde047');
  sun.addColorStop(1, '#f43f5e');
  x.fillStyle = sun;
  x.beginPath();
  x.arc(640, 360, 120, 0, Math.PI * 2);
  x.fill();
  const drawMountain = (baseY, amp, seed, color) => {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(0, 720);
    for (let px = 0; px <= 1280; px += 32) {
      const py = baseY - Math.abs(Math.sin(px * 0.004 + seed) * amp + Math.cos(px * 0.011 + seed) * (amp * 0.4));
      x.lineTo(px, py);
    }
    x.lineTo(1280, 720);
    x.closePath();
    x.fill();
  };

  drawMountain(500, 115, 1.2, '#1e163b');
  drawMountain(560, 85, 2.7, '#120e29');
  drawMountain(625, 55, 4.1, '#080714');

  const demoImg = new Image();
  demoImg.onload = () => {
    setLoadedImage(demoImg, 'exemplo_paisagem');
    showToast('Imagem de exemplo (1280×720) ampliada para o seu monitor!');
  };
  demoImg.src = c.toDataURL('image/png');
});

window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items || [];
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      loadImageFile(item.getAsFile());
      break;
    }
  }
});

['dragenter', 'dragover'].forEach((evt) => {
  el.dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    el.dropZone.classList.add('drag-over');
  });
});

['dragleave', 'drop'].forEach((evt) => {
  el.dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    el.dropZone.classList.remove('drag-over');
  });
});

el.dropZone.addEventListener('drop', (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) loadImageFile(file);
});
let cachedStepCanvas = null;
let cachedStepKey = '';

function getSteppedSource(sourceImg, destW, destH) {
  const key = `${destW}x${destH}`;
  if (cachedStepCanvas && cachedStepKey === key) {
    return cachedStepCanvas;
  }

  let curW = sourceImg.naturalWidth || sourceImg.width;
  let curH = sourceImg.naturalHeight || sourceImg.height;
  let currentSource = sourceImg;

  while (curW * 1.6 < destW || curH * 1.6 < destH) {
    const nextW = Math.min(destW, Math.round(curW * 1.5));
    const nextH = Math.min(destH, Math.round(curH * 1.5));
    const stepCanvas = document.createElement('canvas');
    stepCanvas.width = nextW;
    stepCanvas.height = nextH;
    const sctx = stepCanvas.getContext('2d');
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(currentSource, 0, 0, nextW, nextH);
    currentSource = stepCanvas;
    curW = nextW;
    curH = nextH;
  }

  while (curW * 0.5 > destW && curH * 0.5 > destH) {
    const nextW = Math.max(destW, Math.round(curW * 0.5));
    const nextH = Math.max(destH, Math.round(curH * 0.5));
    const stepCanvas = document.createElement('canvas');
    stepCanvas.width = nextW;
    stepCanvas.height = nextH;
    const sctx = stepCanvas.getContext('2d');
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(currentSource, 0, 0, nextW, nextH);
    currentSource = stepCanvas;
    curW = nextW;
    curH = nextH;
  }

  cachedStepCanvas = currentSource;
  cachedStepKey = key;
  return currentSource;
}
const offscreenBase = document.createElement('canvas');
let renderTimer = null;

function clampDim(val, fallback) {
  const n = parseInt(val, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.max(MIN_DIM, Math.min(MAX_DIM, n));
}

function drawSceneGeometry(targetCanvas, applyQuickCssColor) {
  const W = clampDim(state.targetW, state.nativeW);
  const H = clampDim(state.targetH, state.nativeH);

  if (targetCanvas.width !== W || targetCanvas.height !== H) {
    targetCanvas.width = W;
    targetCanvas.height = H;
  }

  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const imgW = state.img.naturalWidth;
  const imgH = state.img.naturalHeight;

  if (state.fit === 'blur') {
    ctx.save();
    const bgScale = Math.max(W / imgW, H / imgH) * 1.14;
    const bgW = imgW * bgScale;
    const bgH = imgH * bgScale;
    if (typeof ctx.filter === 'string') {
      ctx.filter = `blur(${Math.max(12, Math.round(Math.max(W, H) * 0.026))}px) brightness(58%) saturate(125%)`;
    } else {
      ctx.globalAlpha = 0.45;
    }
    ctx.drawImage(state.img, (W - bgW) / 2, (H - bgH) / 2, bgW, bgH);
    ctx.restore();
  }

  let drawW, drawH, drawX, drawY;
  if (state.fit === 'stretch') {
    drawW = W;
    drawH = H;
    drawX = 0;
    drawY = 0;
  } else if (state.fit === 'contain' || state.fit === 'blur') {
    const scale = Math.min(W / imgW, H / imgH) * state.zoom;
    drawW = Math.max(1, Math.round(imgW * scale));
    drawH = Math.max(1, Math.round(imgH * scale));
    drawX = Math.round((W - drawW) / 2 + state.panX * (W * 0.4));
    drawY = Math.round((H - drawH) / 2 + state.panY * (H * 0.4));
  } else {
    const scale = Math.max(W / imgW, H / imgH) * state.zoom;
    drawW = Math.max(1, Math.round(imgW * scale));
    drawH = Math.max(1, Math.round(imgH * scale));
    const maxOffsetX = Math.max(0, (drawW - W) / 2);
    const maxOffsetY = Math.max(0, (drawH - H) / 2);
    drawX = Math.round((W - drawW) / 2 + state.panX * maxOffsetX);
    drawY = Math.round((H - drawH) / 2 + state.panY * maxOffsetY);
  }

  const sourceToDraw = state.comparingOriginal
    ? state.img
    : getSteppedSource(state.img, drawW, drawH);

  if (applyQuickCssColor && !state.comparingOriginal && typeof ctx.filter === 'string') {
    ctx.filter = `brightness(${100 + state.brightness}%) contrast(${100 + state.contrast}%) saturate(${100 + state.saturation}%)`;
  } else {
    ctx.filter = 'none';
  }

  ctx.drawImage(sourceToDraw, drawX, drawY, drawW, drawH);
  ctx.restore();

  const scaleRatio = Math.sqrt((W * H) / (imgW * imgH));
  const badge = scaleRatio > 1.05 ? `Upscale ${scaleRatio.toFixed(1)}x HD` : 'Resolução Nativa';
  el.imageStats.textContent = `Original: ${imgW}×${imgH}px  ->  Saída: ${W}×${H}px (${badge})`;

  return { W, H, ctx };
}

function runFullQualityPass() {
  if (!state.img) return Promise.resolve();

  if (state.comparingOriginal) {
    drawSceneGeometry(el.previewCanvas, false);
    el.processingPill.classList.add('hidden');
    return Promise.resolve();
  }

  const needsPixelWork =
    state.sharpen > 0 ||
    state.denoise > 0 ||
    state.brightness !== 0 ||
    state.contrast !== 0 ||
    state.saturation !== 0;

  if (!needsPixelWork) {
    drawSceneGeometry(el.previewCanvas, false);
    el.processingPill.classList.add('hidden');
    return Promise.resolve();
  }
  const { W, H, ctx: offCtx } = drawSceneGeometry(offscreenBase, false);
  const imgData = offCtx.getImageData(0, 0, W, H);

  const params = {
    sharpen: state.sharpen,
    denoise: state.denoise,
    brightness: state.brightness,
    contrast: state.contrast,
    saturation: state.saturation,
  };

  if (pixelWorker) {
    currentJobId++;
    el.processingPill.classList.remove('hidden');
    return new Promise((resolve) => {
      pendingResolve = resolve;
      pixelWorker.postMessage(
        { jobId: currentJobId, width: W, height: H, buffer: imgData.data.buffer, params },
        [imgData.data.buffer]
      );
    });
  }
  const result = processPixelsCore(imgData.data, W, H, params);
  if (el.previewCanvas.width !== W || el.previewCanvas.height !== H) {
    el.previewCanvas.width = W;
    el.previewCanvas.height = H;
  }
  const pCtx = el.previewCanvas.getContext('2d');
  pCtx.putImageData(new ImageData(result, W, H), 0, 0);
  el.processingPill.classList.add('hidden');
  return Promise.resolve();
}

function scheduleRender(fullQuality = true) {
  if (!state.img) return;
  clearTimeout(renderTimer);
  currentJobId++; // Cancela qualquer worker antigo em andamento
  drawSceneGeometry(el.previewCanvas, true);

  if (fullQuality) {
    el.processingPill.classList.remove('hidden');
    renderTimer = setTimeout(() => {
      runFullQualityPass();
    }, 80);
  } else {
    el.processingPill.classList.add('hidden');
  }
}
function updateZoomLabel() {
  if (el.zoomLabel) {
    el.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
  }
}

function changeZoom(delta) {
  if (!state.img) return;
  state.zoom = Math.max(1, Math.min(3.5, Math.round((state.zoom + delta) * 100) / 100));
  updateZoomLabel();
  cachedStepCanvas = null;
  scheduleRender(true);
}

el.zoomInBtn?.addEventListener('click', () => changeZoom(0.15));
el.zoomOutBtn?.addEventListener('click', () => changeZoom(-0.15));

el.previewCanvas.addEventListener('pointerdown', (e) => {
  if (!state.img || state.fit === 'stretch') return;
  state.isDragging = true;
  state.dragStartX = e.clientX;
  state.dragStartY = e.clientY;
  state.startPanX = state.panX;
  state.startPanY = state.panY;
  try { el.previewCanvas.setPointerCapture(e.pointerId); } catch {}
});

el.previewCanvas.addEventListener('pointermove', (e) => {
  if (!state.isDragging) return;
  const rect = el.previewCanvas.getBoundingClientRect();
  const dx = (e.clientX - state.dragStartX) / Math.max(1, rect.width * 0.45);
  const dy = (e.clientY - state.dragStartY) / Math.max(1, rect.height * 0.45);

  state.panX = Math.max(-1, Math.min(1, state.startPanX + dx));
  state.panY = Math.max(-1, Math.min(1, state.startPanY + dy));
  scheduleRender(false);
});

['pointerup', 'pointercancel'].forEach((evt) => {
  el.previewCanvas.addEventListener(evt, () => {
    if (!state.isDragging) return;
    state.isDragging = false;
    scheduleRender(true);
  });
});

el.previewCanvas.addEventListener('wheel', (e) => {
  if (!state.img) return;
  e.preventDefault();
  changeZoom(e.deltaY < 0 ? 0.08 : -0.08);
}, { passive: false });

el.resetPanBtn.addEventListener('click', () => {
  state.panX = 0;
  state.panY = 0;
  state.zoom = 1;
  updateZoomLabel();
  cachedStepCanvas = null;
  scheduleRender(true);
});

el.compareBtn.addEventListener('pointerdown', () => {
  state.comparingOriginal = true;
  drawSceneGeometry(el.previewCanvas, false);
});

['pointerup', 'pointerleave', 'pointercancel'].forEach((evt) => {
  el.compareBtn.addEventListener(evt, () => {
    if (!state.comparingOriginal) return;
    state.comparingOriginal = false;
    scheduleRender(true);
  });
});
el.presetSelect.addEventListener('change', () => {
  const val = el.presetSelect.value;
  if (val === 'native') {
    state.targetW = state.nativeW;
    state.targetH = state.nativeH;
  } else if (val !== 'custom') {
    const [w, h] = val.split('x').map(Number);
    state.targetW = w;
    state.targetH = h;
  }
  el.targetWidth.value = state.targetW;
  el.targetHeight.value = state.targetH;
  cachedStepCanvas = null;
  scheduleRender(true);
});

el.useMyMonitorBtn.addEventListener('click', () => {
  detectMonitor();
  el.presetSelect.value = 'native';
  state.targetW = state.nativeW;
  state.targetH = state.nativeH;
  el.targetWidth.value = state.targetW;
  el.targetHeight.value = state.targetH;
  cachedStepCanvas = null;
  scheduleRender(true);
  showToast(`Ajustado para sua tela: ${state.nativeW}×${state.nativeH}px`);
});

[el.targetWidth, el.targetHeight].forEach((inp) => {
  inp.addEventListener('input', () => {
    el.presetSelect.value = 'custom';
    state.targetW = clampDim(el.targetWidth.value, state.nativeW);
    state.targetH = clampDim(el.targetHeight.value, state.nativeH);
    cachedStepCanvas = null;
    scheduleRender(true);
  });
  inp.addEventListener('blur', () => {
    el.targetWidth.value = clampDim(el.targetWidth.value, state.nativeW);
    el.targetHeight.value = clampDim(el.targetHeight.value, state.nativeH);
  });
});

el.swapOrientationBtn.addEventListener('click', () => {
  const tmp = state.targetW;
  state.targetW = state.targetH;
  state.targetH = tmp;
  el.targetWidth.value = state.targetW;
  el.targetHeight.value = state.targetH;
  el.presetSelect.value = 'custom';
  cachedStepCanvas = null;
  scheduleRender(true);
});

el.fitModes.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  el.fitModes.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  state.fit = btn.dataset.fit;
  cachedStepCanvas = null;
  scheduleRender(true);
});

el.formatModes.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  el.formatModes.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  state.format = btn.dataset.fmt;
});
const QUALITY_PRESETS = {
  ultra: { sharpen: 65, denoise: 15, contrast: 8,  saturation: 10, brightness: 0 },
  vivid: { sharpen: 75, denoise: 12, contrast: 14, saturation: 24, brightness: 2 },
  clean: { sharpen: 45, denoise: 45, contrast: 6,  saturation: 12, brightness: 0 },
  raw:   { sharpen: 0,  denoise: 0,  contrast: 0,  saturation: 0,  brightness: 0 },
};

function applyQualityPreset(name) {
  const p = QUALITY_PRESETS[name];
  if (!p) return;
  state.sharpen = p.sharpen;
  state.denoise = p.denoise;
  state.contrast = p.contrast;
  state.saturation = p.saturation;
  state.brightness = p.brightness;

  el.sharpenSlider.value = p.sharpen;
  el.denoiseSlider.value = p.denoise;
  el.contrastSlider.value = p.contrast;
  el.saturationSlider.value = p.saturation;
  el.brightnessSlider.value = p.brightness;

  updateSliderLabels();
  document.querySelectorAll('.pill').forEach((b) => {
    b.classList.toggle('active', b.dataset.qpreset === name);
  });
  scheduleRender(true);
}

document.querySelectorAll('.pill').forEach((btn) => {
  btn.addEventListener('click', () => applyQualityPreset(btn.dataset.qpreset));
});

el.maxPresetBtn.addEventListener('click', () => applyQualityPreset('ultra'));

function updateSliderLabels() {
  el.sharpenVal.textContent = `${state.sharpen}%`;
  el.denoiseVal.textContent = `${state.denoise}%`;
  el.contrastVal.textContent = `${state.contrast > 0 ? '+' : ''}${state.contrast}%`;
  el.saturationVal.textContent = `${state.saturation > 0 ? '+' : ''}${state.saturation}%`;
  el.brightnessVal.textContent = `${state.brightness > 0 ? '+' : ''}${state.brightness}%`;
}

function bindSlider(sliderEl, key) {
  sliderEl.addEventListener('input', () => {
    state[key] = parseInt(sliderEl.value, 10);
    updateSliderLabels();
    document.querySelectorAll('.pill').forEach((b) => b.classList.remove('active'));
    scheduleRender(true);
  });
}

bindSlider(el.sharpenSlider, 'sharpen');
bindSlider(el.denoiseSlider, 'denoise');
bindSlider(el.contrastSlider, 'contrast');
bindSlider(el.saturationSlider, 'saturation');
bindSlider(el.brightnessSlider, 'brightness');
el.shareLinkBtn?.addEventListener('click', async () => {
  const url = window.location.href.startsWith('http')
    ? window.location.href
    : 'https://fox0-dev.github.io/monitor-studio/';
  try {
    await navigator.clipboard.writeText(url);
    el.shareLinkText.textContent = 'Copiado!';
    showToast('Link copiado! É só colar e mandar pra quem quiser.');
    setTimeout(() => { el.shareLinkText.textContent = 'Compartilhar'; }, 2000);
  } catch {
    prompt('Copie o link abaixo:', url);
  }
});
el.downloadBtn.addEventListener('click', async () => {
  if (!state.img) return;
  el.downloadBtn.disabled = true;
  clearTimeout(renderTimer);
  state.comparingOriginal = false;

  await runFullQualityPass();

  const extMap = {
    'image/png': 'png',
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
  };

  const triggerDownload = (blob, mime) => {
    const ext = extMap[mime] || 'png';
    const outName = `${state.fileName}_${el.previewCanvas.width}x${el.previewCanvas.height}_MAX.${ext}`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = outName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    el.downloadBtn.disabled = false;
    showToast(`Imagem salva em ${el.previewCanvas.width}×${el.previewCanvas.height}px!`);
  };

  el.previewCanvas.toBlob(
    (blob) => {
      if (blob) {
        triggerDownload(blob, state.format);
      } else {
        el.previewCanvas.toBlob((pngBlob) => {
          if (pngBlob) triggerDownload(pngBlob, 'image/png');
          else el.downloadBtn.disabled = false;
        }, 'image/png', 1.0);
      }
    },
    state.format,
    1.0
  );
});
