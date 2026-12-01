import * as esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distDir = path.join(__dirname, 'dist');
const uiOutDir = path.join(__dirname, '.tmp-ui');
const shouldInstallLocal = process.argv.includes('--install');

fs.mkdirSync(distDir, { recursive: true });
fs.rmSync(uiOutDir, { recursive: true, force: true });
fs.mkdirSync(uiOutDir, { recursive: true });

// 1. Bundle standalone MCP stdio server (zero runtime node_modules needed)
await esbuild.build({
  entryPoints: [path.join(__dirname, 'src', 'server.ts')],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  outfile: path.join(distDir, 'server.mjs'),
  banner: {
    js: `import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);`,
  },
  minify: true,
});

// 2. Bundle self-contained Monaco Editor MCP App UI (JS + CSS + inline codicon font)
await esbuild.build({
  entryPoints: [path.join(__dirname, 'src', 'editor.ts')],
  bundle: true,
  platform: 'browser',
  target: 'es2022',
  format: 'iife',
  outdir: uiOutDir,
  entryNames: 'bundle',
  minify: true,
  loader: {
    '.ttf': 'dataurl',
    '.woff': 'dataurl',
    '.woff2': 'dataurl',
    '.svg': 'dataurl',
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

const jsCode = fs.readFileSync(path.join(uiOutDir, 'bundle.js'), 'utf8');
const cssCode = fs.existsSync(path.join(uiOutDir, 'bundle.css'))
  ? fs.readFileSync(path.join(uiOutDir, 'bundle.css'), 'utf8')
  : '';

const safeJs = jsCode.replace(/<\/script>/gi, '<\\/script>');
const safeCss = cssCode.replace(/<\/style>/gi, '<\\/style>');

const html = `<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Antigravity Monaco Code Editor</title>
  <style>
${safeCss}
  </style>
</head>
<body>
  <div id="root">
    <div id="toolbar">
      <div class="tb-left">
        <span id="dirty-dot" class="dirty-dot hidden" title="有未保存的更改"></span>
        <select id="lang-select" class="tb-select" title="切换语法高亮语言"></select>
        <button id="btn-edit" class="tb-btn tb-btn-edit" type="button" title="Toggle edit mode / 切换编辑模式" disabled>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11.3 2.7a1.5 1.5 0 0 1 2.1 2.1L5.8 12.4 2.5 13.5l1.1-3.3 7.7-7.5z"/></svg>
          <span id="lbl-edit">Edit</span>
        </button>
      </div>
      <div class="tb-right">
        <button id="btn-find" class="tb-btn" title="查找 (Ctrl+F)">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>
        </button>
        <button id="btn-replace" class="tb-btn" title="替换 (Ctrl+H)">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h9l-2.5-2.5M13 11H4l2.5 2.5"/></svg>
        </button>
        <button id="btn-select-all" class="tb-btn" title="Select all matching text (Ctrl+Shift+L)">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="2.5" width="5" height="4" rx="1"/><rect x="9" y="2.5" width="5" height="4" rx="1"/><rect x="2" y="9.5" width="5" height="4" rx="1"/><rect x="9" y="9.5" width="5" height="4" rx="1"/></svg>
          <span id="lbl-select-all">全选相同</span>
        </button>
        <span class="tb-sep"></span>
        <button id="btn-wrap" class="tb-btn" title="切换自动换行 (Alt+Z)">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4h11M2.5 8h8a2.5 2.5 0 0 1 0 5H8.5m0 0 1.8-1.8M8.5 13l1.8 1.8M2.5 12h3"/></svg>
        </button>
        <button id="btn-minimap" class="tb-btn active" title="显示/隐藏右侧缩略图">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><rect x="2" y="2.5" width="12" height="11" rx="1.8"/><path d="M10.5 2.5v11"/></svg>
        </button>
        <button id="btn-autosave" class="tb-btn" title="开启后停止输入 800ms 自动保存">自动保存</button>
        <button id="btn-reload" class="tb-btn" title="从磁盘重新加载文件">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 8a5 5 0 1 1-1.3-3.4"/><path d="M13 2.5v2.8h-2.8"/></svg>
        </button>
        <button id="btn-save" class="tb-btn tb-btn-save" title="保存文件 (Ctrl+S)" disabled>保存</button>
      </div>
    </div>
    <div id="editor-wrap">
      <div id="editor-container"></div>

      <!-- Antigravity-style floating selection bar -->
      <div id="selection-popover" class="sel-popover hidden" role="toolbar">
        <button id="pop-quote" class="sel-pop-btn" type="button" title="引用选中代码到当前对话输入框 (Ctrl+L)">
          <span>Quote</span><kbd>Ctrl+L</kbd>
        </button>
        <span class="sel-pop-divider"></span>
        <button id="pop-side-q" class="sel-pop-btn" type="button" title="针对选中代码发起侧边提问 (Ctrl+E)">
          <span>Side Question</span><kbd>Ctrl+E</kbd>
        </button>
      </div>

      <!-- Side Question quick composer -->
      <div id="sq-dialog" class="sq-dialog hidden" role="dialog" aria-label="Side Question">
        <div class="sq-header">
          <div class="sq-title-wrap">
            <span class="sq-title">Side Question</span>
            <span id="sq-ref" class="sq-ref"></span>
          </div>
          <button id="sq-close" class="sq-close" type="button" title="关闭 (Esc)">&times;</button>
        </div>
        <pre id="sq-snippet" class="sq-snippet"></pre>
        <textarea id="sq-input" class="sq-input" placeholder="针对选中代码提问…（Enter 发送，Shift+Enter 换行）"></textarea>
        <div class="sq-footer">
          <div class="sq-modes" role="tablist">
            <button id="sq-mode-btw" class="sq-mode-btn active" type="button" title="发送 /btw 到当前对话（触发侧边提问）">/btw 提问</button>
            <button id="sq-mode-new" class="sq-mode-btn" type="button" title="在同项目后台开启一个独立新会话，不打扰当前主对话">独立新会话</button>
          </div>
          <button id="sq-send" class="sq-send" type="button">发送</button>
        </div>
      </div>

      <div id="loading-overlay" class="overlay">
        <div class="overlay-card">正在打开文件...</div>
      </div>

      <!-- Native Antigravity-style custom context menu -->
      <div id="ag-context-menu" class="ag-ctx-menu hidden" role="menu"></div>
    </div>
    <div id="statusbar">
      <div class="sb-left">
        <span id="sb-cursor">行 1, 列 1</span>
        <span id="sb-selection" class="sb-accent"></span>
        <span id="sb-toast" class="sb-toast"></span>
      </div>
      <div class="sb-right">
        <span id="sb-indent">空格: 2</span>
        <span id="sb-eol">LF</span>
        <span id="sb-encoding">UTF-8</span>
        <button id="sb-locale" class="sb-btn" type="button" title="Switch UI language / 切换界面语言">中文</button>
      </div>
    </div>
  </div>
  <script>
${safeJs}
  </script>
</body>
</html>
`;

const htmlOutPath = path.join(distDir, 'editor.html');
fs.writeFileSync(htmlOutPath, html, 'utf8');
fs.rmSync(uiOutDir, { recursive: true, force: true });

// 3. Bundle lightweight Image Viewer MCP App UI
const imgOutDir = path.join(__dirname, '.tmp-img-ui');
fs.rmSync(imgOutDir, { recursive: true, force: true });
fs.mkdirSync(imgOutDir, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(__dirname, 'src', 'image-viewer.ts')],
  bundle: true,
  platform: 'browser',
  target: 'es2022',
  format: 'iife',
  outdir: imgOutDir,
  entryNames: 'bundle',
  minify: true,
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

const imgJs = fs.readFileSync(path.join(imgOutDir, 'bundle.js'), 'utf8').replace(/<\/script>/gi, '<\\/script>');
const imgCss = fs.existsSync(path.join(imgOutDir, 'bundle.css'))
  ? fs.readFileSync(path.join(imgOutDir, 'bundle.css'), 'utf8').replace(/<\/style>/gi, '<\\/style>')
  : '';

const imgHtml = `<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Antigravity Image Viewer</title>
  <style>
${imgCss}
  </style>
</head>
<body>
  <div id="root">
    <div id="toolbar">
      <div class="tb-left">
        <span id="tb-meta" class="tb-meta"></span>
      </div>
      <div class="tb-right">
        <button id="btn-zoom-out" class="tb-btn" type="button" title="-">-</button>
        <span id="zoom-label" class="zoom-label">100%</span>
        <button id="btn-zoom-in" class="tb-btn" type="button" title="+">+</button>
        <button id="btn-fit" class="tb-btn" type="button">适应窗口</button>
        <button id="btn-actual" class="tb-btn" type="button">100%</button>
        <span class="tb-sep"></span>
        <button id="btn-rotate" class="tb-btn" type="button" title="顺时针旋转 90° (R)">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 8a5 5 0 1 1-1.3-3.4"/><path d="M13 2.5v2.8h-2.8"/></svg>
        </button>
        <button id="btn-checker" class="tb-btn" type="button" title="切换透明背景棋盘格">
          <svg viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="2" width="4" height="4" opacity="0.85"/><rect x="10" y="2" width="4" height="4" opacity="0.85"/><rect x="6" y="6" width="4" height="4" opacity="0.85"/><rect x="2" y="10" width="4" height="4" opacity="0.85"/><rect x="10" y="10" width="4" height="4" opacity="0.85"/></svg>
        </button>
        <button id="btn-reload" class="tb-btn" type="button" title="重新加载图片">↻</button>
      </div>
    </div>
    <div id="stage">
      <img id="preview-img" alt="Image preview" />
      <div id="loading-overlay" class="overlay">
        <div class="overlay-card">正在加载图片...</div>
      </div>
      <div id="ag-ctx-menu" class="ag-ctx-menu hidden" role="menu"></div>
    </div>
    <div id="statusbar">
      <div class="sb-left">
        <span id="sb-dim"></span>
        <span id="sb-toast" class="sb-toast"></span>
      </div>
      <div class="sb-right">
        <span id="sb-size"></span>
        <button id="sb-locale" class="sb-btn" type="button">中文</button>
      </div>
    </div>
  </div>
  <script>
${imgJs}
  </script>
</body>
</html>
`;

const imgHtmlOutPath = path.join(distDir, 'image-viewer.html');
fs.writeFileSync(imgHtmlOutPath, imgHtml, 'utf8');
fs.rmSync(imgOutDir, { recursive: true, force: true });

const serverSize = fs.statSync(path.join(distDir, 'server.mjs')).size;
const htmlSize = fs.statSync(htmlOutPath).size;
const imgHtmlSize = fs.statSync(imgHtmlOutPath).size;
console.log(`Built dist/server.mjs: ${(serverSize / 1024).toFixed(1)} KiB`);
console.log(`Built dist/editor.html: ${(htmlSize / (1024 * 1024)).toFixed(2)} MiB (${htmlSize} bytes)`);
console.log(`Built dist/image-viewer.html: ${(imgHtmlSize / 1024).toFixed(1)} KiB (${imgHtmlSize} bytes)`);

if (htmlSize >= 10 * 1024 * 1024 || imgHtmlSize >= 10 * 1024 * 1024) {
  console.error('ERROR: HTML bundle exceeds Antigravity 10 MiB limit!');
  process.exit(1);
}

if (shouldInstallLocal) {
  const targetDir = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'monaco-code-editor');
  fs.mkdirSync(path.join(targetDir, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(targetDir, 'dist'), { recursive: true });

  for (const rel of [
    'plugin.json',
    'mcp_config.json',
    'README.md',
    'README.zh-CN.md',
    'LICENSE',
    path.join('assets', 'logo.svg'),
    path.join('dist', 'server.mjs'),
    path.join('dist', 'editor.html'),
    path.join('dist', 'image-viewer.html'),
  ]) {
    const src = path.join(__dirname, rel);
    const dst = path.join(targetDir, rel);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dst);
    }
  }
  console.log(`Installed plugin bundle to: ${targetDir}`);
}
