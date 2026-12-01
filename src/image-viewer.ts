import './image-viewer.css';
import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
  type McpUiHostContext,
} from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';

try {
  (z as unknown as { config?: (opts: { jitless: boolean }) => void }).config?.({ jitless: true });
} catch {
  // Ignore if unsupported
}

type UiLocale = 'zh' | 'en';

const I18N = {
  zh: {
    localeToggle: '中文',
    localeToggleTitle: '切换到 English',
    fitBtn: '适应窗口',
    actualBtn: '100%',
    rotateTitle: '顺时针旋转 90° (R)',
    checkerTitle: '切换透明背景棋盘格',
    reloadTitle: '重新加载图片',
    opening: '正在加载图片...',
    missingUri: '未收到图片资源 URI，请点击工作区图片打开。',
    emptyContent: '宿主返回了空文件内容',
    loadFailed: (msg: string) => `加载图片失败：${msg}`,
    connectFailed: (msg: string) => `连接 Antigravity 宿主失败：${msg}`,
    copiedImage: '已复制图片到剪贴板',
    copyImageFailed: '当前沙箱不支持直接复制图片位图',
    copiedPath: '已复制文件路径',
    copiedName: (name: string) => `已复制文件名 ${name}`,
    pathUnavailable: '未能解析本地绝对路径',
    revealedInExplorer: '已在资源管理器中定位文件',
    revealFailed: (msg: string) => `打开资源管理器失败：${msg}`,
    addedToChat: (name: string) => `已添加 ${name} 到对话上下文`,
    addToChatCopied: (name: string) => `已复制 ${name} 引用（可直接粘贴到对话）`,
    copyFailed: '复制失败',
    ctxCopyImage: '复制图片',
    ctxFit: '适应窗口',
    ctxActual: '原始尺寸 (100%)',
    ctxRotate: '顺时针旋转 90°',
    ctxCopyPath: 'Copy File Path',
    ctxCopyName: 'Copy File Name',
    ctxReveal: '在资源管理器中打开',
    ctxAddToChat: 'Add to Chat',
  },
  en: {
    localeToggle: 'EN',
    localeToggleTitle: 'Switch to 简体中文',
    fitBtn: 'Fit',
    actualBtn: '100%',
    rotateTitle: 'Rotate 90° clockwise (R)',
    checkerTitle: 'Toggle checkerboard background',
    reloadTitle: 'Reload image',
    opening: 'Loading image...',
    missingUri: 'No image resource URI received.',
    emptyContent: 'Host returned empty file contents',
    loadFailed: (msg: string) => `Failed to load image: ${msg}`,
    connectFailed: (msg: string) => `Failed to connect to Antigravity host: ${msg}`,
    copiedImage: 'Copied image to clipboard',
    copyImageFailed: 'Direct image clipboard copy is blocked in this sandbox',
    copiedPath: 'Copied file path',
    copiedName: (name: string) => `Copied file name ${name}`,
    pathUnavailable: 'Local file path unavailable',
    revealedInExplorer: 'Revealed file in explorer',
    revealFailed: (msg: string) => `Failed to open explorer: ${msg}`,
    addedToChat: (name: string) => `Added ${name} to chat context`,
    addToChatCopied: (name: string) => `Copied ${name} reference (paste into chat)`,
    copyFailed: 'Copy failed',
    ctxCopyImage: 'Copy Image',
    ctxFit: 'Fit to Window',
    ctxActual: 'Actual Size (100%)',
    ctxRotate: 'Rotate 90° Clockwise',
    ctxCopyPath: 'Copy File Path',
    ctxCopyName: 'Copy File Name',
    ctxReveal: 'Reveal in File Explorer',
    ctxAddToChat: 'Add to Chat',
  },
} as const;

function detectInitialLocale(raw?: string): UiLocale {
  return (raw || navigator.language || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

let uiLocale: UiLocale = detectInitialLocale();
let localeManuallySet = false;
const t = () => I18N[uiLocale];

const EXT_TO_MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
};

function guessImageMime(fileName: string): string {
  const lower = fileName.toLowerCase();
  const idx = lower.lastIndexOf('.');
  if (idx !== -1 && EXT_TO_MIME[lower.slice(idx)]) {
    return EXT_TO_MIME[lower.slice(idx)];
  }
  return 'image/png';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Hex(bytes: Uint8Array): string {
  const len = bytes.length;
  const bitLen = len * 8;
  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

// DOM refs
const elMeta = document.getElementById('tb-meta') as HTMLSpanElement;
const elBtnZoomOut = document.getElementById('btn-zoom-out') as HTMLButtonElement;
const elZoomLabel = document.getElementById('zoom-label') as HTMLSpanElement;
const elBtnZoomIn = document.getElementById('btn-zoom-in') as HTMLButtonElement;
const elBtnFit = document.getElementById('btn-fit') as HTMLButtonElement;
const elBtnActual = document.getElementById('btn-actual') as HTMLButtonElement;
const elBtnRotate = document.getElementById('btn-rotate') as HTMLButtonElement;
const elBtnChecker = document.getElementById('btn-checker') as HTMLButtonElement;
const elBtnReload = document.getElementById('btn-reload') as HTMLButtonElement;
const elStage = document.getElementById('stage') as HTMLDivElement;
const elImg = document.getElementById('preview-img') as HTMLImageElement;
const elOverlay = document.getElementById('loading-overlay') as HTMLDivElement;
const elCtxMenu = document.getElementById('ag-ctx-menu') as HTMLDivElement;
const elSbDim = document.getElementById('sb-dim') as HTMLSpanElement;
const elSbToast = document.getElementById('sb-toast') as HTMLSpanElement;
const elSbSize = document.getElementById('sb-size') as HTMLSpanElement;
const elSbLocale = document.getElementById('sb-locale') as HTMLButtonElement;

// Viewer state
let currentFileName = '';
let currentResourceUri = '';
let resolvedFilePath = '';
let currentObjectUrl = '';
let currentByteSize = 0;
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let rotation = 0;
let isFitMode = true;
let checkerboard = false;
let dragging = false;
let dragStartX = 0;
let dragStartY = 0;
let toastTimer: number | null = null;

function showToast(msg: string, isError = false) {
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  elSbToast.textContent = msg;
  elSbToast.classList.toggle('error', isError);
  toastTimer = window.setTimeout(() => {
    elSbToast.textContent = '';
    elSbToast.classList.remove('error');
  }, 3200);
}

function showOverlay(msg: string, isError = false) {
  const card = elOverlay.querySelector('.overlay-card') as HTMLDivElement;
  card.textContent = msg;
  card.classList.toggle('error', isError);
  elOverlay.classList.remove('hidden');
}

function hideOverlay() {
  elOverlay.classList.add('hidden');
}

function applyTransform() {
  elImg.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale}) rotate(${rotation}deg)`;
  elImg.classList.toggle('pixelated', scale >= 4);
  elZoomLabel.textContent = `${Math.round(scale * 100)}%`;
}

function fitToWindow() {
  if (!elImg.naturalWidth || !elImg.naturalHeight) return;
  const rect = elStage.getBoundingClientRect();
  const pad = 32;
  const rotated = rotation % 180 !== 0;
  const imgW = rotated ? elImg.naturalHeight : elImg.naturalWidth;
  const imgH = rotated ? elImg.naturalWidth : elImg.naturalHeight;
  const fitScale = Math.min(1, (rect.width - pad) / imgW, (rect.height - pad) / imgH);
  scale = Math.max(0.05, fitScale);
  offsetX = 0;
  offsetY = 0;
  isFitMode = true;
  applyTransform();
}

function setActualSize() {
  scale = 1;
  offsetX = 0;
  offsetY = 0;
  isFitMode = false;
  applyTransform();
}

function zoomBy(factor: number, centerX?: number, centerY?: number) {
  const next = Math.max(0.1, Math.min(8, scale * factor));
  if (centerX !== undefined && centerY !== undefined) {
    const rect = elStage.getBoundingClientRect();
    const dx = centerX - (rect.left + rect.width / 2);
    const dy = centerY - (rect.top + rect.height / 2);
    const ratio = next / scale;
    offsetX = dx - (dx - offsetX) * ratio;
    offsetY = dy - (dy - offsetY) * ratio;
  }
  scale = next;
  isFitMode = false;
  applyTransform();
}

function applyUiLocale() {
  const s = t();
  document.documentElement.lang = uiLocale === 'zh' ? 'zh-CN' : 'en';
  elBtnFit.textContent = s.fitBtn;
  elBtnActual.textContent = s.actualBtn;
  elBtnRotate.title = s.rotateTitle;
  elBtnChecker.title = s.checkerTitle;
  elBtnReload.title = s.reloadTitle;
  elSbLocale.textContent = s.localeToggle;
  elSbLocale.title = s.localeToggleTitle;
}

const app = new App(
  { name: 'Antigravity Image Viewer', version: '1.2.0' },
  {},
  { autoResize: false },
);

const ReadResourceSchema = z
  .object({
    contents: z
      .array(
        z
          .object({
            uri: z.string().optional(),
            mimeType: z.string().optional(),
            text: z.string().optional(),
            blob: z.string().optional(),
          })
          .passthrough(),
      )
      .optional(),
  })
  .passthrough();

async function resolveLocalFilePath(fileName: string, rawBytes: Uint8Array) {
  resolvedFilePath = '';
  const caps = app.getHostCapabilities();
  if (!caps?.serverTools || !fileName) return;
  try {
    const sha256 = sha256Hex(rawBytes);
    const res = await app.callServerTool({
      name: 'locate_file',
      arguments: { name: fileName, byteLength: rawBytes.length, sha256 },
    });
    const sc = res?.structuredContent as { path?: string | null } | undefined;
    if (typeof sc?.path === 'string' && sc.path.length > 0 && fileName === currentFileName) {
      resolvedFilePath = sc.path;
    }
  } catch {
    // Non-fatal
  }
}

async function copyImageBitmap() {
  const s = t();
  try {
    if (!elImg.naturalWidth || !navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
      throw new Error('unsupported');
    }
    const canvas = document.createElement('canvas');
    canvas.width = elImg.naturalWidth;
    canvas.height = elImg.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no-2d');
    ctx.drawImage(elImg, 0, 0);
    const blob: Blob = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
    );
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showToast(s.copiedImage);
  } catch {
    showToast(s.copyImageFailed, true);
  }
}

async function handleCopyFilePath() {
  const s = t();
  if (!resolvedFilePath) {
    showToast(s.pathUnavailable, true);
    return;
  }
  const ok = await copyTextToClipboard(resolvedFilePath);
  showToast(ok ? s.copiedPath : s.copyFailed, !ok);
}

async function handleCopyFileName() {
  if (!currentFileName) return;
  const s = t();
  const ok = await copyTextToClipboard(currentFileName);
  showToast(ok ? s.copiedName(currentFileName) : s.copyFailed, !ok);
}

async function handleRevealInExplorer() {
  const s = t();
  if (!resolvedFilePath) {
    showToast(s.pathUnavailable, true);
    return;
  }
  try {
    const res = await app.callServerTool({
      name: 'reveal_in_explorer',
      arguments: { path: resolvedFilePath },
    });
    if (res?.isError) {
      const msg = (res.content?.[0] as { text?: string } | undefined)?.text || 'error';
      throw new Error(msg);
    }
    showToast(s.revealedInExplorer);
  } catch (err) {
    showToast(s.revealFailed(err instanceof Error ? err.message : String(err)), true);
  }
}

async function handleAddToChat() {
  const s = t();
  const ref = resolvedFilePath || currentFileName;
  if (!ref) return;
  const text = `Image file: \`${ref}\``;
  const caps = app.getHostCapabilities();
  if (caps?.updateModelContext) {
    try {
      await app.updateModelContext({ content: [{ type: 'text', text }] });
      showToast(s.addedToChat(currentFileName));
      return;
    } catch {
      // Fallback below
    }
  }
  const ok = await copyTextToClipboard(ref);
  showToast(ok ? s.addToChatCopied(currentFileName) : s.copyFailed, !ok);
}

type CtxEntry =
  | { type: 'sep' }
  | { type: 'item'; label: string; kbd?: string; enabled: boolean; run: () => void };

function closeContextMenu() {
  elCtxMenu.classList.add('hidden');
  elCtxMenu.innerHTML = '';
}

function openContextMenu(clientX: number, clientY: number) {
  const s = t();
  const hasImage = Boolean(elImg.naturalWidth > 0);
  const hasLocalPath = Boolean(resolvedFilePath);
  const hasFile = Boolean(currentFileName);

  const entries: CtxEntry[] = [
    { type: 'item', label: s.ctxCopyImage, enabled: hasImage, run: () => void copyImageBitmap() },
    { type: 'item', label: s.ctxFit, kbd: '0', enabled: hasImage, run: () => fitToWindow() },
    { type: 'item', label: s.ctxActual, kbd: '1', enabled: hasImage, run: () => setActualSize() },
    {
      type: 'item',
      label: s.ctxRotate,
      kbd: 'R',
      enabled: hasImage,
      run: () => {
        rotation = (rotation + 90) % 360;
        if (isFitMode) fitToWindow();
        else applyTransform();
      },
    },
    { type: 'sep' },
    { type: 'item', label: s.ctxCopyPath, enabled: hasLocalPath, run: () => void handleCopyFilePath() },
    { type: 'item', label: s.ctxCopyName, enabled: hasFile, run: () => void handleCopyFileName() },
    { type: 'item', label: s.ctxReveal, enabled: hasLocalPath, run: () => void handleRevealInExplorer() },
    { type: 'item', label: s.ctxAddToChat, enabled: hasFile, run: () => void handleAddToChat() },
  ];

  elCtxMenu.innerHTML = '';
  for (const entry of entries) {
    if (entry.type === 'sep') {
      const sep = document.createElement('div');
      sep.className = 'ag-ctx-sep';
      elCtxMenu.appendChild(sep);
      continue;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = entry.enabled ? 'ag-ctx-item' : 'ag-ctx-item disabled';
    btn.disabled = !entry.enabled;

    const lbl = document.createElement('span');
    lbl.textContent = entry.label;
    btn.appendChild(lbl);

    if (entry.kbd) {
      const kbd = document.createElement('span');
      kbd.className = 'ag-ctx-kbd';
      kbd.textContent = entry.kbd;
      btn.appendChild(kbd);
    }

    if (entry.enabled) {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        closeContextMenu();
        entry.run();
      });
    }
    elCtxMenu.appendChild(btn);
  }

  elCtxMenu.classList.remove('hidden');
  const rect = elCtxMenu.getBoundingClientRect();
  const left = Math.max(8, Math.min(clientX, window.innerWidth - rect.width - 8));
  const top = Math.max(8, Math.min(clientY, window.innerHeight - rect.height - 8));
  elCtxMenu.style.left = `${Math.round(left)}px`;
  elCtxMenu.style.top = `${Math.round(top)}px`;
}

async function loadFile(name: string, resourceUri: string, forceReload = false) {
  const s = t();
  if (!resourceUri) {
    showOverlay(s.missingUri, true);
    return;
  }
  if (!forceReload && resourceUri === currentResourceUri && currentObjectUrl) return;

  currentFileName = name || resourceUri.split('/').pop() || 'image';
  currentResourceUri = resourceUri;
  rotation = 0;
  closeContextMenu();
  showOverlay(s.opening);

  try {
    const res = await app.request(
      { method: 'resources/read', params: { uri: resourceUri } },
      ReadResourceSchema,
    );
    const item = res.contents?.[0];
    if (!item) throw new Error(s.emptyContent);

    let rawBytes: Uint8Array;
    if (typeof item.blob === 'string') {
      rawBytes = base64ToBytes(item.blob);
    } else if (typeof item.text === 'string') {
      rawBytes = new TextEncoder().encode(item.text);
    } else {
      throw new Error(s.emptyContent);
    }

    currentByteSize = rawBytes.length;
    const mime = guessImageMime(currentFileName);
    const blob = new Blob([rawBytes], { type: mime });
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = URL.createObjectURL(blob);

    // Enable checkerboard automatically for transparent formats
    const isTransparentFmt = /\.(png|svg|webp|gif|ico)$/i.test(currentFileName);
    checkerboard = isTransparentFmt;
    elStage.classList.toggle('checkerboard', checkerboard);
    elBtnChecker.classList.toggle('active', checkerboard);

    await new Promise<void>((resolve, reject) => {
      elImg.onload = () => resolve();
      elImg.onerror = () => reject(new Error('Invalid or unsupported image format'));
      elImg.src = currentObjectUrl;
    });

    const dimStr = `${elImg.naturalWidth} × ${elImg.naturalHeight}`;
    const sizeStr = formatBytes(currentByteSize);
    elMeta.textContent = `${dimStr} · ${sizeStr}`;
    elSbDim.textContent = dimStr;
    elSbSize.textContent = sizeStr;

    hideOverlay();
    fitToWindow();
    void resolveLocalFilePath(currentFileName, rawBytes);
  } catch (err) {
    showOverlay(s.loadFailed(err instanceof Error ? err.message : String(err)), true);
  }
}

function applyThemeFromContext(ctx?: McpUiHostContext | null) {
  if (!ctx) return;
  if (ctx.theme) {
    applyDocumentTheme(ctx.theme);
    document.documentElement.setAttribute('data-theme', ctx.theme === 'light' ? 'light' : 'dark');
  }
  if (!localeManuallySet && typeof ctx.locale === 'string' && ctx.locale.length > 0) {
    uiLocale = detectInitialLocale(ctx.locale);
    applyUiLocale();
  }
  if (ctx.styles?.variables) {
    applyHostStyleVariables(ctx.styles.variables);
  }
}

// Mouse wheel zoom & drag pan
elStage.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    closeContextMenu();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    zoomBy(factor, e.clientX, e.clientY);
  },
  { passive: false },
);

elStage.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  closeContextMenu();
  dragging = true;
  dragStartX = e.clientX - offsetX;
  dragStartY = e.clientY - offsetY;
  elStage.classList.add('dragging');
});

window.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  offsetX = e.clientX - dragStartX;
  offsetY = e.clientY - dragStartY;
  isFitMode = false;
  applyTransform();
});

window.addEventListener('mouseup', () => {
  if (!dragging) return;
  dragging = false;
  elStage.classList.remove('dragging');
});

elStage.addEventListener('dblclick', () => {
  if (isFitMode) setActualSize();
  else fitToWindow();
});

// Right-click anywhere in stage opens Antigravity-native context menu
elStage.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  e.stopPropagation();
  openContextMenu(e.clientX, e.clientY);
});

elCtxMenu.addEventListener('mousedown', (e) => {
  e.preventDefault();
  e.stopPropagation();
});

window.addEventListener('mousedown', (e) => {
  if (!elCtxMenu.classList.contains('hidden') && !elCtxMenu.contains(e.target as Node)) {
    closeContextMenu();
  }
});

window.addEventListener('blur', () => closeContextMenu());
window.addEventListener('resize', () => {
  if (isFitMode) fitToWindow();
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    closeContextMenu();
  } else if (k === '0') {
    fitToWindow();
  } else if (k === '1') {
    setActualSize();
  } else if (k === 'r') {
    rotation = (rotation + 90) % 360;
    if (isFitMode) fitToWindow();
    else applyTransform();
  } else if (k === '+' || k === '=') {
    zoomBy(1.2);
  } else if (k === '-') {
    zoomBy(1 / 1.2);
  }
});

// Toolbar events
elBtnZoomOut.addEventListener('click', () => zoomBy(1 / 1.2));
elBtnZoomIn.addEventListener('click', () => zoomBy(1.2));
elBtnFit.addEventListener('click', () => fitToWindow());
elBtnActual.addEventListener('click', () => setActualSize());
elBtnRotate.addEventListener('click', () => {
  rotation = (rotation + 90) % 360;
  if (isFitMode) fitToWindow();
  else applyTransform();
});
elBtnChecker.addEventListener('click', () => {
  checkerboard = !checkerboard;
  elStage.classList.toggle('checkerboard', checkerboard);
  elBtnChecker.classList.toggle('active', checkerboard);
});
elBtnReload.addEventListener('click', () => {
  if (currentResourceUri) void loadFile(currentFileName, currentResourceUri, true);
});
elSbLocale.addEventListener('click', () => {
  localeManuallySet = true;
  uiLocale = uiLocale === 'zh' ? 'en' : 'zh';
  applyUiLocale();
});

function extractFileInfo(obj: unknown): { name: string; resourceUri: string } | null {
  if (!obj || typeof obj !== 'object') return null;
  const rec = obj as Record<string, unknown>;
  const file = (rec.file && typeof rec.file === 'object' ? rec.file : rec) as Record<string, unknown>;
  if (typeof file.resourceUri === 'string' && file.resourceUri.length > 0) {
    return { name: typeof file.name === 'string' ? file.name : '', resourceUri: file.resourceUri };
  }
  return null;
}

let pendingFile: { name: string; resourceUri: string } | null = null;
let connected = false;

applyUiLocale();
showOverlay(t().opening);

app.ontoolinput = ({ arguments: args }) => {
  const info = extractFileInfo(args);
  if (info) {
    if (connected) void loadFile(info.name, info.resourceUri);
    else pendingFile = info;
  }
};

app.ontoolresult = (result) => {
  const info = extractFileInfo(result.structuredContent);
  if (info) {
    if (connected) void loadFile(info.name, info.resourceUri);
    else pendingFile = info;
  }
};

app.onhostcontextchanged = (ctx) => applyThemeFromContext(ctx);

async function bootstrap() {
  try {
    await app.connect();
    connected = true;
    applyThemeFromContext(app.getHostContext());
    if (pendingFile) {
      const f = pendingFile;
      pendingFile = null;
      await loadFile(f.name, f.resourceUri);
    }
  } catch (err) {
    showOverlay(t().connectFailed(err instanceof Error ? err.message : String(err)), true);
  }
}

void bootstrap();
