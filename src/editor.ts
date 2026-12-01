import './editor.css';

// Core Monaco editor API + VS Code editing contribs (no heavy language workers needed)
import * as monaco from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/basic-languages/monaco.contribution.js';
import '../node_modules/monaco-editor/esm/vs/base/browser/ui/codicons/codicon/codicon.css';
import '../node_modules/monaco-editor/esm/vs/base/browser/ui/codicons/codicon/codicon-modifiers.css';
import 'monaco-editor/editor/browser/coreCommands.js';
import 'monaco-editor/editor/browser/widget/codeEditor/codeEditorWidget.js';
import 'monaco-editor/editor/contrib/anchorSelect/browser/anchorSelect.js';
import 'monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching.js';
import 'monaco-editor/editor/contrib/caretOperations/browser/caretOperations.js';
import 'monaco-editor/editor/contrib/caretOperations/browser/transpose.js';
import 'monaco-editor/editor/contrib/clipboard/browser/clipboard.js';
import 'monaco-editor/editor/contrib/comment/browser/comment.js';
import 'monaco-editor/editor/contrib/contextmenu/browser/contextmenu.js';
import 'monaco-editor/editor/contrib/cursorUndo/browser/cursorUndo.js';
import 'monaco-editor/editor/contrib/dnd/browser/dnd.js';
import 'monaco-editor/editor/contrib/find/browser/findController.js';
import 'monaco-editor/editor/contrib/folding/browser/folding.js';
import 'monaco-editor/editor/contrib/fontZoom/browser/fontZoom.js';
import 'monaco-editor/editor/contrib/indentation/browser/indentation.js';
import 'monaco-editor/editor/contrib/lineSelection/browser/lineSelection.js';
import 'monaco-editor/editor/contrib/linesOperations/browser/linesOperations.js';
import 'monaco-editor/editor/contrib/linkedEditing/browser/linkedEditing.js';
import 'monaco-editor/editor/contrib/links/browser/links.js';
import 'monaco-editor/editor/contrib/longLinesHelper/browser/longLinesHelper.js';
import 'monaco-editor/editor/contrib/multicursor/browser/multicursor.js';
import 'monaco-editor/editor/contrib/smartSelect/browser/smartSelect.js';
import 'monaco-editor/editor/contrib/stickyScroll/browser/stickyScrollContribution.js';
import 'monaco-editor/editor/contrib/toggleTabFocusMode/browser/toggleTabFocusMode.js';
import 'monaco-editor/editor/contrib/unicodeHighlighter/browser/unicodeHighlighter.js';
import 'monaco-editor/editor/contrib/unusualLineTerminators/browser/unusualLineTerminators.js';
import 'monaco-editor/editor/contrib/wordHighlighter/browser/wordHighlighter.js';
import 'monaco-editor/editor/contrib/wordOperations/browser/wordOperations.js';
import 'monaco-editor/editor/contrib/wordPartOperations/browser/wordPartOperations.js';
import 'monaco-editor/editor/standalone/browser/quickAccess/standaloneCommandsQuickAccess.js';
import 'monaco-editor/editor/standalone/browser/quickAccess/standaloneGotoLineQuickAccess.js';

import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
  type McpUiHostContext,
} from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';

// Ensure strict CSP compatibility (no Function/eval in Zod)
try {
  (z as unknown as { config?: (opts: { jitless: boolean }) => void }).config?.({ jitless: true });
} catch {
  // Ignore if unsupported
}

// Disable external web workers cleanly inside default-deny CSP iframe
(window as unknown as { MonacoEnvironment?: unknown }).MonacoEnvironment = {
  getWorker() {
    const noop = () => {};
    return {
      postMessage: noop,
      terminate: noop,
      addEventListener: noop,
      removeEventListener: noop,
      dispatchEvent: () => false,
      onmessage: null,
      onerror: null,
    };
  },
};

// Built-in i18n dictionary (简体中文 / English)
type UiLocale = 'zh' | 'en';

const I18N = {
  zh: {
    localeToggle: '中文',
    localeToggleTitle: '切换到 English',
    dirtyTitle: '有未保存的更改',
    langTitle: '切换语法高亮语言',
    editBtn: 'Edit',
    editingBtn: 'Editing',
    editTitleEnable: '进入编辑模式',
    editTitleDisable: '切换回只读浏览模式（防误触）',
    editReadOnlyTitle: '当前文件仅支持只读浏览',
    editModeOn: '已进入编辑模式',
    editModeOff: '已切回只读浏览模式',
    readOnly: '只读',
    findTitle: '查找 (Ctrl+F)',
    replaceTitle: '替换 (Ctrl+H)',
    selectAll: '全选相同',
    selectAllTitle: '选中全部相同文本进入多光标编辑 (Ctrl+Shift+L)',
    wrapTitle: '切换自动换行 (Alt+Z)',
    minimapTitle: '显示/隐藏右侧缩略图',
    autoSave: '自动保存',
    autoSaveTitle: '开启后停止输入 800ms 自动保存',
    reloadTitle: '从磁盘重新加载文件',
    save: '保存',
    saving: '保存中...',
    saveTitle: '保存文件 (Ctrl+S)',
    quoteTitle: '引用选中代码到当前对话输入框 (Ctrl+L)',
    sideQTitle: '针对选中代码发起侧边提问 (Ctrl+E)',
    sqPlaceholder: '针对选中代码提问…（Enter 发送，Shift+Enter 换行）',
    sqCloseTitle: '关闭 (Esc)',
    sqModeBtw: '/btw 提问',
    sqModeBtwTitle: '发送 /btw 到当前对话（触发侧边提问）',
    sqModeNew: '独立新会话',
    sqModeNewTitle: '在同项目后台开启一个独立新会话，不打扰当前主对话',
    sqSend: '发送',
    opening: '正在打开文件...',
    loadingFile: (name: string) => `正在加载 ${name}...`,
    missingUri: '未收到文件资源 URI，请点击工作区文件打开。',
    emptyContent: '宿主返回了空的文件内容',
    loadFailed: (msg: string) => `加载文件失败：${msg}`,
    connectFailed: (msg: string) => `连接 Antigravity 宿主失败：${msg}`,
    savedAt: (ts: string) => `已保存 ${ts}`,
    saveFailed: (msg: string) => `保存失败：${msg}`,
    autoSaveOn: '已开启自动保存',
    autoSaveOff: '已关闭自动保存',
    quotedToChat: (ref: string) => `已 Quote ${ref} 到对话输入框`,
    quotedCopied: (ref: string) => `已复制引用 ${ref}（可直接粘贴到对话）`,
    quoteUnsupported: '当前视图不支持上下文引用',
    sqSentNew: (ref: string) => `已针对 ${ref} 开启独立新会话提问`,
    sqSentBtw: (ref: string) => `已发送 Side Question (${ref})`,
    sqFallbackCopied: (msg: string) => `发送受限，已复制提问到剪贴板 (${msg})`,
    hostRejected: '宿主拒绝了消息请求',
    explainPrompt: (ref: string, quoteMd: string) => `请解释这段代码（${ref}）：\n\n${quoteMd}`,
    explainSent: (ref: string) => `已发送 ${ref} 让 Agent 解释`,
    explainCopied: (ref: string) => `已复制提问到剪贴板 (${ref})`,
    copiedRef: (ref: string) => `已复制位置引用 ${ref}`,
    copiedPath: '已复制文件路径',
    copiedName: (name: string) => `已复制文件名 ${name}`,
    pathUnavailable: '未能解析本地绝对路径',
    revealedInExplorer: '已在资源管理器中定位文件',
    revealFailed: (msg: string) => `打开资源管理器失败：${msg}`,
    pasteHint: '请按 Ctrl+V 粘贴',
    copyFailed: '复制失败',
    ctxQuote: 'Quote',
    ctxSideQ: 'Side Question',
    ctxExplain: '让 Agent 解释',
    ctxCut: '剪切',
    ctxCopy: '复制',
    ctxPaste: '粘贴',
    ctxSelectAll: '选中全部相同文本',
    ctxSave: '保存文件',
    ctxCopyPath: 'Copy File Path',
    ctxCopyName: 'Copy File Name',
    ctxReveal: '在资源管理器中打开',
    ctxCopyRef: '复制文件行号引用',
    ctxPalette: '命令面板',
    cursorSingle: (ln: number, col: number) => `行 ${ln}, 列 ${col}`,
    cursorMulti: (count: number, ln: number, col: number) => `${count} 个光标 · 行 ${ln}, 列 ${col}`,
    selectedOnly: (chars: number) => `已选 ${chars} 字符`,
    selectedMatches: (chars: number, count: number) => `已选 ${chars} 字符 · 共 ${count} 处相同`,
    indentSpaces: (size: number) => `空格: ${size}`,
    indentTabs: (size: number) => `Tab: ${size}`,
    moreLines: (n: number) => `… (+${n} 行)`,
  },
  en: {
    localeToggle: 'EN',
    localeToggleTitle: 'Switch to 简体中文',
    dirtyTitle: 'Unsaved changes',
    langTitle: 'Change syntax highlighting language',
    editBtn: 'Edit',
    editingBtn: 'Editing',
    editTitleEnable: 'Enable edit mode',
    editTitleDisable: 'Switch back to read-only view',
    editReadOnlyTitle: 'This file is read-only',
    editModeOn: 'Edit mode enabled',
    editModeOff: 'Switched to read-only view',
    readOnly: 'Read-only',
    findTitle: 'Find (Ctrl+F)',
    replaceTitle: 'Replace (Ctrl+H)',
    selectAll: 'Select All',
    selectAllTitle: 'Select all matching occurrences for multi-cursor editing (Ctrl+Shift+L)',
    wrapTitle: 'Toggle word wrap (Alt+Z)',
    minimapTitle: 'Toggle minimap',
    autoSave: 'Auto Save',
    autoSaveTitle: 'Automatically save 800ms after editing stops',
    reloadTitle: 'Reload file from disk',
    save: 'Save',
    saving: 'Saving...',
    saveTitle: 'Save file (Ctrl+S)',
    quoteTitle: 'Quote selected code to conversation composer (Ctrl+L)',
    sideQTitle: 'Ask a Side Question about selected code (Ctrl+E)',
    sqPlaceholder: 'Ask about the selected code… (Enter to send, Shift+Enter for newline)',
    sqCloseTitle: 'Close (Esc)',
    sqModeBtw: '/btw',
    sqModeBtwTitle: 'Send /btw to the active conversation',
    sqModeNew: 'New Chat',
    sqModeNewTitle: 'Start an isolated background conversation in the same project',
    sqSend: 'Send',
    opening: 'Opening file...',
    loadingFile: (name: string) => `Loading ${name}...`,
    missingUri: 'No file resource URI received. Open a workspace file to view it.',
    emptyContent: 'Host returned empty file contents',
    loadFailed: (msg: string) => `Failed to load file: ${msg}`,
    connectFailed: (msg: string) => `Failed to connect to Antigravity host: ${msg}`,
    savedAt: (ts: string) => `Saved ${ts}`,
    saveFailed: (msg: string) => `Save failed: ${msg}`,
    autoSaveOn: 'Auto Save enabled',
    autoSaveOff: 'Auto Save disabled',
    quotedToChat: (ref: string) => `Quoted ${ref} to chat composer`,
    quotedCopied: (ref: string) => `Copied quote ${ref} (paste into chat)`,
    quoteUnsupported: 'Context quoting is unavailable on this view',
    sqSentNew: (ref: string) => `Started a new conversation for ${ref}`,
    sqSentBtw: (ref: string) => `Sent Side Question (${ref})`,
    sqFallbackCopied: (msg: string) => `Copied question to clipboard (${msg})`,
    hostRejected: 'Host rejected message request',
    explainPrompt: (ref: string, quoteMd: string) => `Please explain this code (${ref}):\n\n${quoteMd}`,
    explainSent: (ref: string) => `Asked agent to explain ${ref}`,
    explainCopied: (ref: string) => `Copied prompt to clipboard (${ref})`,
    copiedRef: (ref: string) => `Copied reference ${ref}`,
    copiedPath: 'Copied file path',
    copiedName: (name: string) => `Copied file name ${name}`,
    pathUnavailable: 'Local file path unavailable',
    revealedInExplorer: 'Revealed file in explorer',
    revealFailed: (msg: string) => `Failed to open explorer: ${msg}`,
    pasteHint: 'Press Ctrl+V to paste',
    copyFailed: 'Copy failed',
    ctxQuote: 'Quote',
    ctxSideQ: 'Side Question',
    ctxExplain: 'Ask Agent to Explain',
    ctxCut: 'Cut',
    ctxCopy: 'Copy',
    ctxPaste: 'Paste',
    ctxSelectAll: 'Select All Matching Text',
    ctxSave: 'Save File',
    ctxCopyPath: 'Copy File Path',
    ctxCopyName: 'Copy File Name',
    ctxReveal: 'Reveal in File Explorer',
    ctxCopyRef: 'Copy File:Line Reference',
    ctxPalette: 'Command Palette',
    cursorSingle: (ln: number, col: number) => `Ln ${ln}, Col ${col}`,
    cursorMulti: (count: number, ln: number, col: number) => `${count} cursors · Ln ${ln}, Col ${col}`,
    selectedOnly: (chars: number) => `${chars} selected`,
    selectedMatches: (chars: number, count: number) => `${chars} selected · ${count} matches`,
    indentSpaces: (size: number) => `Spaces: ${size}`,
    indentTabs: (size: number) => `Tab: ${size}`,
    moreLines: (n: number) => `… (+${n} lines)`,
  },
} as const;

function detectInitialLocale(rawLocale?: string): UiLocale {
  const candidate = (rawLocale || navigator.language || 'en').toLowerCase();
  return candidate.startsWith('zh') ? 'zh' : 'en';
}

let uiLocale: UiLocale = detectInitialLocale();
let localeManuallySet = false;
const t = () => I18N[uiLocale];

// Register lightweight Monarch JSON / JSONC tokenizer (zero worker dependency)
function registerJsonLanguage() {
  const existing = monaco.languages.getLanguages().some((l) => l.id === 'json');
  if (!existing) {
    monaco.languages.register({
      id: 'json',
      extensions: ['.json', '.jsonc', '.json5', '.prettierrc', '.eslintrc'],
      aliases: ['JSON', 'json', 'JSONC'],
      mimetypes: ['application/json'],
    });
  }
  monaco.languages.setLanguageConfiguration('json', {
    comments: { lineComment: '//', blockComment: ['/*', '*/'] },
    brackets: [
      ['{', '}'],
      ['[', ']'],
    ],
    autoClosingPairs: [
      { open: '{', close: '}' },
      { open: '[', close: ']' },
      { open: '"', close: '"' },
    ],
    surroundingPairs: [
      { open: '{', close: '}' },
      { open: '[', close: ']' },
      { open: '"', close: '"' },
    ],
  });
  monaco.languages.setMonarchTokensProvider('json', {
    tokenizer: {
      root: [
        [/[ \t\r\n]+/, 'white'],
        [/\/\/.*$/, 'comment'],
        [/\/\*/, 'comment', '@comment'],
        [/"([^"\\]|\\.)*"(?=\s*:)/, 'type.identifier'],
        [/"([^"\\]|\\.)*"/, 'string'],
        [/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/, 'number'],
        [/\b(?:true|false|null)\b/, 'keyword'],
        [/[{}[\],:]/, 'delimiter'],
      ],
      comment: [
        [/[^/*]+/, 'comment'],
        [/\*\//, 'comment', '@pop'],
        [/[/*]/, 'comment'],
      ],
    },
  });
}

registerJsonLanguage();

const EXT_TO_LANG: Record<string, string> = {
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.mts': 'typescript',
  '.cts': 'typescript',
  '.py': 'python',
  '.pyw': 'python',
  '.pyi': 'python',
  '.json': 'json',
  '.jsonc': 'json',
  '.json5': 'json',
  '.prettierrc': 'json',
  '.eslintrc': 'json',
  '.md': 'markdown',
  '.markdown': 'markdown',
  '.mdx': 'mdx',
  '.txt': 'plaintext',
  '.log': 'plaintext',
  '.csv': 'plaintext',
  '.tsv': 'plaintext',
  '.html': 'html',
  '.htm': 'html',
  '.vue': 'html',
  '.svelte': 'html',
  '.xml': 'xml',
  '.css': 'css',
  '.scss': 'scss',
  '.sass': 'scss',
  '.less': 'less',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.toml': 'ini',
  '.ini': 'ini',
  '.cfg': 'ini',
  '.conf': 'ini',
  '.env': 'ini',
  '.properties': 'ini',
  '.editorconfig': 'ini',
  '.npmrc': 'ini',
  '.gitignore': 'ini',
  '.gitattributes': 'ini',
  '.sh': 'shell',
  '.bash': 'shell',
  '.zsh': 'shell',
  '.fish': 'shell',
  '.ps1': 'powershell',
  '.psm1': 'powershell',
  '.bat': 'bat',
  '.cmd': 'bat',
  '.sql': 'sql',
  '.graphql': 'graphql',
  '.gql': 'graphql',
  '.go': 'go',
  '.rs': 'rust',
  '.java': 'java',
  '.gradle': 'java',
  '.kt': 'kotlin',
  '.kts': 'kotlin',
  '.scala': 'scala',
  '.c': 'c',
  '.h': 'cpp',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.cxx': 'cpp',
  '.hpp': 'cpp',
  '.hh': 'cpp',
  '.cs': 'csharp',
  '.fs': 'fsharp',
  '.php': 'php',
  '.rb': 'ruby',
  '.lua': 'lua',
  '.pl': 'perl',
  '.r': 'r',
  '.swift': 'swift',
  '.dart': 'dart',
  '.ex': 'elixir',
  '.exs': 'elixir',
  '.clj': 'clojure',
  '.dockerfile': 'dockerfile',
  '.proto': 'protobuf',
  '.tf': 'hcl',
  '.tfvars': 'hcl',
  '.hcl': 'hcl',
  '.zig': 'rust',
  '.cmake': 'shell',
  '.tex': 'plaintext',
};

function detectLanguage(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower === 'dockerfile' || lower.endsWith('/dockerfile')) return 'dockerfile';
  const dotIdx = lower.lastIndexOf('.');
  if (dotIdx !== -1) {
    const ext = lower.slice(dotIdx);
    if (EXT_TO_LANG[ext]) return EXT_TO_LANG[ext];
  }
  return 'plaintext';
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeUtf8Bytes(bytes: Uint8Array): string {
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

// Pure-JS SHA-256 so hashing works reliably even in opaque-origin CSP iframes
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

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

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

function cssColorToHex(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed)) return trimmed;
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  }
  const probe = document.createElement('span');
  probe.style.color = trimmed;
  document.body.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  const match = computed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
  if (!match) return fallback;
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  const hex = `#${toHex(Number(match[1]))}${toHex(Number(match[2]))}${toHex(Number(match[3]))}`;
  if (match[4] !== undefined) {
    const alpha = Math.round(parseFloat(match[4]) * 255);
    if (alpha < 255) return `${hex}${toHex(alpha)}`;
  }
  return hex;
}

function readHostVarHex(varName: string, fallback: string): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return cssColorToHex(raw, fallback);
}

// DOM references
const elDirtyDot = document.getElementById('dirty-dot') as HTMLSpanElement;
const elBtnEdit = document.getElementById('btn-edit') as HTMLButtonElement;
const elLblEdit = document.getElementById('lbl-edit') as HTMLSpanElement;
const elLangSelect = document.getElementById('lang-select') as HTMLSelectElement;
const elBtnFind = document.getElementById('btn-find') as HTMLButtonElement;
const elBtnReplace = document.getElementById('btn-replace') as HTMLButtonElement;
const elBtnSelectAll = document.getElementById('btn-select-all') as HTMLButtonElement;
const elLblSelectAll = document.getElementById('lbl-select-all') as HTMLSpanElement;
const elBtnWrap = document.getElementById('btn-wrap') as HTMLButtonElement;
const elBtnMinimap = document.getElementById('btn-minimap') as HTMLButtonElement;
const elBtnAutosave = document.getElementById('btn-autosave') as HTMLButtonElement;
const elBtnReload = document.getElementById('btn-reload') as HTMLButtonElement;
const elBtnSave = document.getElementById('btn-save') as HTMLButtonElement;
const elEditorWrap = document.getElementById('editor-wrap') as HTMLDivElement;
const elEditorContainer = document.getElementById('editor-container') as HTMLDivElement;
const elLoadingOverlay = document.getElementById('loading-overlay') as HTMLDivElement;
const elCtxMenu = document.getElementById('ag-context-menu') as HTMLDivElement;
const elSbCursor = document.getElementById('sb-cursor') as HTMLSpanElement;
const elSbSelection = document.getElementById('sb-selection') as HTMLSpanElement;
const elSbToast = document.getElementById('sb-toast') as HTMLSpanElement;
const elSbIndent = document.getElementById('sb-indent') as HTMLSpanElement;
const elSbEol = document.getElementById('sb-eol') as HTMLSpanElement;
const elSbLocale = document.getElementById('sb-locale') as HTMLButtonElement;

// Floating selection capsule & Side Question dialog refs
const elSelPopover = document.getElementById('selection-popover') as HTMLDivElement;
const elPopQuote = document.getElementById('pop-quote') as HTMLButtonElement;
const elPopSideQ = document.getElementById('pop-side-q') as HTMLButtonElement;
const elSqDialog = document.getElementById('sq-dialog') as HTMLDivElement;
const elSqRef = document.getElementById('sq-ref') as HTMLSpanElement;
const elSqSnippet = document.getElementById('sq-snippet') as HTMLPreElement;
const elSqInput = document.getElementById('sq-input') as HTMLTextAreaElement;
const elSqClose = document.getElementById('sq-close') as HTMLButtonElement;
const elSqModeBtw = document.getElementById('sq-mode-btw') as HTMLButtonElement;
const elSqModeNew = document.getElementById('sq-mode-new') as HTMLButtonElement;
const elSqSend = document.getElementById('sq-send') as HTMLButtonElement;

// Populate language dropdown
const COMMON_LANGS = [
  'plaintext', 'typescript', 'javascript', 'python', 'json', 'markdown',
  'html', 'css', 'scss', 'less', 'yaml', 'xml', 'sql', 'shell', 'powershell',
  'bat', 'go', 'rust', 'java', 'kotlin', 'cpp', 'c', 'csharp', 'php', 'ruby',
  'lua', 'swift', 'dart', 'ini', 'dockerfile', 'graphql', 'protobuf', 'hcl',
];
for (const lang of COMMON_LANGS) {
  const opt = document.createElement('option');
  opt.value = lang;
  opt.textContent = lang;
  elLangSelect.appendChild(opt);
}

// Build Monaco theme seamlessly matched to Antigravity's live palette (including context menu)
function applyAntigravityMonacoTheme(mode: 'dark' | 'light') {
  const isLight = mode === 'light';
  const bg = readHostVarHex('--color-background-primary', isLight ? '#ffffff' : '#0b0b0c');
  const surface = readHostVarHex('--color-background-secondary', isLight ? '#f7f7f8' : '#141417');
  const fg = readHostVarHex('--color-text-primary', isLight ? '#18181b' : '#e4e4e7');
  const muted = readHostVarHex('--color-text-secondary', isLight ? '#71717a' : '#6e6e73');
  const border = readHostVarHex('--color-border-primary', isLight ? '#e4e4e7' : '#26262b');

  if (isLight) {
    monaco.editor.defineTheme('ag-sync', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '8e8e93', fontStyle: 'italic' },
        { token: 'keyword', foreground: '7c3aed' },
        { token: 'string', foreground: '0f766e' },
        { token: 'number', foreground: 'b45309' },
        { token: 'type.identifier', foreground: '1d4ed8' },
      ],
      colors: {
        'editor.background': bg,
        'editor.foreground': fg,
        'editorGutter.background': bg,
        'editorLineNumber.foreground': '#a1a1aa',
        'editorLineNumber.activeForeground': fg,
        'editor.lineHighlightBackground': '#00000009',
        'editor.lineHighlightBorder': '#00000000',
        'editor.selectionBackground': '#2563eb26',
        'editor.inactiveSelectionBackground': '#2563eb14',
        'editor.selectionHighlightBackground': '#2563eb18',
        'editor.selectionHighlightBorder': '#2563eb55',
        'editor.wordHighlightBackground': '#2563eb18',
        'editor.wordHighlightStrongBackground': '#2563eb2a',
        'editor.findMatchBackground': '#f59e0b55',
        'editor.findMatchHighlightBackground': '#f59e0b2a',
        'editorIndentGuide.background1': '#00000010',
        'editorIndentGuide.activeBackground1': '#00000028',
        'editorCursor.foreground': fg,
        'editorWidget.background': surface,
        'editorWidget.border': border,
        'menu.background': '#ffffff',
        'menu.foreground': fg,
        'menu.selectionBackground': '#0000000e',
        'menu.selectionForeground': fg,
        'menu.separatorBackground': '#00000014',
        'menu.border': border,
        'input.background': bg,
        'input.border': border,
        'minimap.background': bg,
        'editorStickyScroll.background': bg,
        'editorStickyScrollHover.background': surface,
        'scrollbarSlider.background': '#0000001a',
        'scrollbarSlider.hoverBackground': '#00000030',
        'scrollbarSlider.activeBackground': '#00000045',
      },
    });
  } else {
    monaco.editor.defineTheme('ag-sync', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'c4b5fd' },
        { token: 'string', foreground: '86efac' },
        { token: 'number', foreground: 'fcd34d' },
        { token: 'type', foreground: '93c5fd' },
        { token: 'type.identifier', foreground: '93c5fd' },
        { token: 'identifier', foreground: 'e4e4e7' },
        { token: 'delimiter', foreground: 'a1a1aa' },
      ],
      colors: {
        'editor.background': bg,
        'editor.foreground': fg,
        'editorGutter.background': bg,
        'editorLineNumber.foreground': muted,
        'editorLineNumber.activeForeground': fg,
        'editor.lineHighlightBackground': '#ffffff08',
        'editor.lineHighlightBorder': '#00000000',
        'editor.selectionBackground': '#60a5fa33',
        'editor.inactiveSelectionBackground': '#60a5fa1a',
        'editor.selectionHighlightBackground': '#93c5fd22',
        'editor.selectionHighlightBorder': '#93c5fd66',
        'editor.wordHighlightBackground': '#93c5fd1c',
        'editor.wordHighlightStrongBackground': '#93c5fd30',
        'editor.findMatchBackground': '#fbbf2444',
        'editor.findMatchHighlightBackground': '#fbbf2424',
        'editorIndentGuide.background1': '#ffffff0c',
        'editorIndentGuide.activeBackground1': '#ffffff24',
        'editorBracketMatch.background': '#ffffff14',
        'editorBracketMatch.border': '#ffffff38',
        'editorCursor.foreground': '#f4f4f5',
        'editorWidget.background': surface,
        'editorWidget.border': border,
        'editorHoverWidget.background': surface,
        'editorHoverWidget.border': border,
        'menu.background': '#161619',
        'menu.foreground': fg,
        'menu.selectionBackground': '#ffffff14',
        'menu.selectionForeground': '#ffffff',
        'menu.separatorBackground': '#ffffff14',
        'menu.border': border,
        'input.background': bg,
        'input.border': border,
        'minimap.background': bg,
        'editorStickyScroll.background': bg,
        'editorStickyScrollHover.background': surface,
        'scrollbarSlider.background': '#ffffff16',
        'scrollbarSlider.hoverBackground': '#ffffff28',
        'scrollbarSlider.activeBackground': '#ffffff3a',
        'editorOverviewRuler.border': '#00000000',
      },
    });
  }
  monaco.editor.setTheme('ag-sync');
}

applyAntigravityMonacoTheme('dark');

// Editor state
let currentThemeMode: 'dark' | 'light' = 'dark';
let currentFileName = '';
let currentResourceUri = '';
let resolvedFilePath = '';
let canWrite = false;
let isEditMode = false;
let isDirty = false;
let isSaving = false;
let savedVersionId = 0;
let autoSaveEnabled = false;
let autoSaveTimer: number | null = null;
let wordWrapEnabled = false;
let minimapEnabled = true;
let toastTimer: number | null = null;
let matchHighlightTimer: number | null = null;
let isPointerDown = false;
let sqMode: 'btw' | 'new' = 'btw';
let pendingSqSnippet: { ref: string; code: string; lang: string } | null = null;

// Create Monaco Editor instance
const editor = monaco.editor.create(elEditorContainer, {
  value: '',
  language: 'plaintext',
  theme: 'ag-sync',
  automaticLayout: true,
  readOnly: true,
  contextmenu: false,
  fontSize: 13,
  lineHeight: 20,
  fontFamily: '"Cascadia Code", "JetBrains Mono", "Fira Code", Consolas, ui-monospace, SFMono-Regular, Menlo, monospace',
  fontLigatures: true,
  minimap: { enabled: true, showSlider: 'mouseover', renderCharacters: false, scale: 1 },
  smoothScrolling: true,
  cursorBlinking: 'smooth',
  cursorSmoothCaretAnimation: 'on',
  renderWhitespace: 'selection',
  renderLineHighlight: 'line',
  bracketPairColorization: { enabled: true },
  guides: { bracketPairs: true, indentation: true },
  folding: true,
  foldingHighlight: true,
  selectionHighlight: true,
  occurrencesHighlight: 'singleFile',
  matchBrackets: 'always',
  multiCursorModifier: 'alt',
  stickyScroll: { enabled: true, maxLineCount: 4 },
  overviewRulerBorder: false,
  hideCursorInOverviewRuler: true,
  find: {
    addExtraSpaceOnTop: true,
    autoFindInSelection: 'multiline',
    seedSearchStringFromSelection: 'always',
  },
  wordWrap: 'off',
  scrollBeyondLastLine: true,
  tabSize: 2,
  insertSpaces: true,
  padding: { top: 8, bottom: 12 },
});

const matchDecorations = editor.createDecorationsCollection([]);

function applyUiLocale() {
  const s = t();
  document.documentElement.lang = uiLocale === 'zh' ? 'zh-CN' : 'en';
  elDirtyDot.title = s.dirtyTitle;
  elLangSelect.title = s.langTitle;
  elBtnFind.title = s.findTitle;
  elBtnReplace.title = s.replaceTitle;
  elLblSelectAll.textContent = s.selectAll;
  elBtnSelectAll.title = s.selectAllTitle;
  elBtnWrap.title = s.wrapTitle;
  elBtnMinimap.title = s.minimapTitle;
  elBtnAutosave.textContent = s.autoSave;
  elBtnAutosave.title = s.autoSaveTitle;
  elBtnReload.title = s.reloadTitle;
  elBtnSave.title = s.saveTitle;
  elPopQuote.title = s.quoteTitle;
  elPopSideQ.title = s.sideQTitle;
  elSqInput.placeholder = s.sqPlaceholder;
  elSqClose.title = s.sqCloseTitle;
  elSqModeBtw.textContent = s.sqModeBtw;
  elSqModeBtw.title = s.sqModeBtwTitle;
  elSqModeNew.textContent = s.sqModeNew;
  elSqModeNew.title = s.sqModeNewTitle;
  elSqSend.textContent = s.sqSend;
  elSbLocale.textContent = s.localeToggle;
  elSbLocale.title = s.localeToggleTitle;
  updateEditButtonState();
  updateSaveButtonState();
  updateStatusBarMeta();
  updateSelectionMatches();
}

function showToast(msg: string, isError = false) {
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  elSbToast.textContent = msg;
  elSbToast.classList.toggle('error', isError);
  toastTimer = window.setTimeout(() => {
    elSbToast.textContent = '';
    elSbToast.classList.remove('error');
  }, 3400);
}

function showOverlay(msg: string, isError = false) {
  const card = elLoadingOverlay.querySelector('.overlay-card') as HTMLDivElement;
  card.textContent = msg;
  card.classList.toggle('error', isError);
  elLoadingOverlay.classList.remove('hidden');
}

function hideOverlay() {
  elLoadingOverlay.classList.add('hidden');
}

function updateEditButtonState() {
  const s = t();
  const active = canWrite && isEditMode;
  editor.updateOptions({ readOnly: !active });
  elBtnEdit.disabled = !canWrite;
  elBtnEdit.classList.toggle('active', active);
  if (!canWrite) {
    elLblEdit.textContent = s.readOnly;
    elBtnEdit.title = s.editReadOnlyTitle;
  } else if (active) {
    elLblEdit.textContent = s.editingBtn;
    elBtnEdit.title = s.editTitleDisable;
  } else {
    elLblEdit.textContent = s.editBtn;
    elBtnEdit.title = s.editTitleEnable;
  }
}

function syncWriteCapability(ctx?: McpUiHostContext | null) {
  const raw = ctx as Record<string, unknown> | null | undefined;
  const resCap = raw?.['com.google.antigravity/resources'] as { write?: boolean } | undefined;
  canWrite = Boolean(resCap?.write);
  if (!canWrite) {
    isEditMode = false;
  }
  updateEditButtonState();
  updateSaveButtonState();
}

function applyThemeFromContext(ctx?: McpUiHostContext | null) {
  if (!ctx) return;
  if (ctx.theme) {
    currentThemeMode = ctx.theme === 'light' ? 'light' : 'dark';
    applyDocumentTheme(ctx.theme);
    document.documentElement.setAttribute('data-theme', currentThemeMode);
  }
  if (!localeManuallySet && typeof ctx.locale === 'string' && ctx.locale.length > 0) {
    uiLocale = detectInitialLocale(ctx.locale);
    applyUiLocale();
  }
  if (ctx.styles?.variables) {
    applyHostStyleVariables(ctx.styles.variables);
  }
  requestAnimationFrame(() => {
    applyAntigravityMonacoTheme(currentThemeMode);
  });
  syncWriteCapability(ctx);
}

function updateSaveButtonState() {
  const s = t();
  elDirtyDot.classList.toggle('hidden', !isDirty);
  elBtnSave.disabled = !canWrite || !currentResourceUri || isSaving || !isDirty;
  elBtnSave.classList.toggle('has-changes', canWrite && isDirty && !isSaving);
  elBtnSave.textContent = isSaving ? s.saving : s.save;
}

function updateStatusBarMeta() {
  const model = editor.getModel();
  if (!model) return;
  const s = t();
  const opts = model.getOptions();
  elSbIndent.textContent = opts.insertSpaces ? s.indentSpaces(opts.tabSize) : s.indentTabs(opts.tabSize);
  elSbEol.textContent = model.getEOL() === '\r\n' ? 'CRLF' : 'LF';
  const langId = model.getLanguageId();
  if ([...elLangSelect.options].some((o) => o.value === langId)) {
    elLangSelect.value = langId;
  }
}

function getActiveCodeExcerpt(): { ref: string; code: string; lang: string; startLine: number; endLine: number } | null {
  const model = editor.getModel();
  const sel = editor.getSelection();
  if (!model || !sel) return null;

  const lang = model.getLanguageId() || 'text';
  const fileName = currentFileName || 'file';

  let startLine = sel.startLineNumber;
  let endLine = sel.endLineNumber;
  let code = '';

  if (sel.isEmpty()) {
    code = model.getLineContent(startLine);
  } else {
    code = model.getValueInRange(sel);
    if (sel.endColumn === 1 && endLine > startLine) {
      endLine -= 1;
    }
  }

  const ref = startLine === endLine ? `${fileName}:L${startLine}` : `${fileName}:L${startLine}-L${endLine}`;
  return { ref, code, lang, startLine, endLine };
}

function formatCodeQuoteMarkdown(excerpt: { ref: string; code: string; lang: string }): string {
  const fence = excerpt.code.includes('```') ? '~~~~' : '```';
  return `Quoted from \`${excerpt.ref}\`:\n${fence}${excerpt.lang}\n${excerpt.code}\n${fence}`;
}

function hideSelectionPopover() {
  elSelPopover.classList.add('hidden');
}

function updateSelectionPopover() {
  if (isPointerDown || !elSqDialog.classList.contains('hidden')) {
    hideSelectionPopover();
    return;
  }
  const model = editor.getModel();
  const sel = editor.getSelection();
  if (!model || !sel || sel.isEmpty()) {
    hideSelectionPopover();
    return;
  }

  const selectedText = model.getValueInRange(sel);
  if (!selectedText || selectedText.trim().length === 0) {
    hideSelectionPopover();
    return;
  }

  const startPos = editor.getScrolledVisiblePosition(sel.getStartPosition());
  const endPos = editor.getScrolledVisiblePosition(sel.getEndPosition());
  const anchor = startPos || endPos;
  if (!anchor) {
    hideSelectionPopover();
    return;
  }

  elSelPopover.classList.remove('hidden');
  const wrapRect = elEditorWrap.getBoundingClientRect();
  const popRect = elSelPopover.getBoundingClientRect();
  const popW = popRect.width || 245;
  const popH = popRect.height || 30;

  let top = anchor.top - popH - 8;
  if (top < 6) {
    const bottomAnchor = endPos || startPos;
    top = (bottomAnchor ? bottomAnchor.top + bottomAnchor.height : anchor.top + anchor.height) + 8;
  }
  top = Math.max(6, Math.min(wrapRect.height - popH - 6, top));

  let left = anchor.left;
  left = Math.max(8, Math.min(wrapRect.width - popW - 8, left));

  elSelPopover.style.top = `${Math.round(top)}px`;
  elSelPopover.style.left = `${Math.round(left)}px`;
}

// MCP Apps client setup
const app = new App(
  { name: 'Antigravity Monaco Code Editor', version: '1.0.0' },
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

const GenericResultSchema = z.object({}).passthrough();

async function handleQuoteSelection() {
  const excerpt = getActiveCodeExcerpt();
  if (!excerpt) return;
  hideSelectionPopover();

  const s = t();
  const quoteMd = formatCodeQuoteMarkdown(excerpt);
  const caps = app.getHostCapabilities();

  if (caps?.updateModelContext) {
    try {
      await app.updateModelContext({
        content: [{ type: 'text', text: quoteMd }],
      });
      showToast(s.quotedToChat(excerpt.ref));
      return;
    } catch {
      // Fallback below
    }
  }

  const copied = await copyTextToClipboard(quoteMd);
  if (copied) {
    showToast(s.quotedCopied(excerpt.ref));
  } else {
    showToast(s.quoteUnsupported, true);
  }
}

function openSideQuestionDialog() {
  const excerpt = getActiveCodeExcerpt();
  if (!excerpt) return;

  pendingSqSnippet = excerpt;
  hideSelectionPopover();

  elSqRef.textContent = excerpt.ref;
  const lines = excerpt.code.split(/\r?\n/);
  elSqSnippet.textContent =
    lines.length > 4 ? `${lines.slice(0, 4).join('\n')}\n${t().moreLines(lines.length - 4)}` : excerpt.code;
  elSqInput.value = '';
  elSqSend.disabled = false;

  elSqDialog.classList.remove('hidden');
  const wrapRect = elEditorWrap.getBoundingClientRect();
  const dlgRect = elSqDialog.getBoundingClientRect();
  const sel = editor.getSelection();
  const visPos = sel ? editor.getScrolledVisiblePosition(sel.getEndPosition()) : null;

  let top = visPos ? visPos.top + visPos.height + 10 : 24;
  if (top + dlgRect.height > wrapRect.height - 10) {
    top = Math.max(12, wrapRect.height - dlgRect.height - 12);
  }
  const left = Math.max(12, Math.min(wrapRect.width - dlgRect.width - 12, (wrapRect.width - dlgRect.width) / 2));
  elSqDialog.style.top = `${Math.round(top)}px`;
  elSqDialog.style.left = `${Math.round(left)}px`;

  requestAnimationFrame(() => elSqInput.focus());
}

function closeSideQuestionDialog() {
  elSqDialog.classList.add('hidden');
  pendingSqSnippet = null;
  editor.focus();
}

async function sendSideQuestion() {
  const excerpt = pendingSqSnippet;
  if (!excerpt) return;
  const question = elSqInput.value.trim();
  if (!question) {
    elSqInput.focus();
    return;
  }

  const s = t();
  const quoteMd = formatCodeQuoteMarkdown(excerpt);
  const textPayload =
    sqMode === 'btw' ? `/btw ${question}\n\n${quoteMd}` : `${question}\n\n${quoteMd}`;

  elSqSend.disabled = true;
  try {
    if (sqMode === 'new') {
      await app.request(
        {
          method: 'ui/message',
          params: {
            role: 'user',
            content: [{ type: 'text', text: textPayload }],
            _meta: {
              'com.google.antigravity/message': { target: 'new' },
            },
          },
        },
        GenericResultSchema,
      );
      closeSideQuestionDialog();
      showToast(s.sqSentNew(excerpt.ref));
    } else {
      const res = await app.sendMessage({
        role: 'user',
        content: [{ type: 'text', text: textPayload }],
      });
      if (res?.isError) {
        throw new Error(s.hostRejected);
      }
      closeSideQuestionDialog();
      showToast(s.sqSentBtw(excerpt.ref));
    }
  } catch (err) {
    await copyTextToClipboard(textPayload);
    const msg = err instanceof Error ? err.message : String(err);
    showToast(s.sqFallbackCopied(msg), true);
    elSqSend.disabled = false;
  }
}

async function handleAskExplain() {
  const excerpt = getActiveCodeExcerpt();
  if (!excerpt) return;
  hideSelectionPopover();
  const s = t();
  const payload = s.explainPrompt(excerpt.ref, formatCodeQuoteMarkdown(excerpt));
  try {
    const res = await app.sendMessage({
      role: 'user',
      content: [{ type: 'text', text: payload }],
    });
    if (res?.isError) throw new Error(s.hostRejected);
    showToast(s.explainSent(excerpt.ref));
  } catch {
    await copyTextToClipboard(payload);
    showToast(s.explainCopied(excerpt.ref));
  }
}

async function handleCopyReference() {
  const excerpt = getActiveCodeExcerpt();
  if (!excerpt) return;
  const s = t();
  const ok = await copyTextToClipboard(excerpt.ref);
  showToast(ok ? s.copiedRef(excerpt.ref) : s.copyFailed, !ok);
}

async function handleCopyFileName() {
  if (!currentFileName) return;
  const s = t();
  const ok = await copyTextToClipboard(currentFileName);
  showToast(ok ? s.copiedName(currentFileName) : s.copyFailed, !ok);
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
    const msg = err instanceof Error ? err.message : String(err);
    showToast(s.revealFailed(msg), true);
  }
}

async function resolveLocalFilePath(fileName: string, rawBytes: Uint8Array) {
  resolvedFilePath = '';
  const caps = app.getHostCapabilities();
  if (!caps?.serverTools || !fileName) return;
  try {
    const sha256 = sha256Hex(rawBytes);
    const res = await app.callServerTool({
      name: 'locate_file',
      arguments: {
        name: fileName,
        byteLength: rawBytes.length,
        sha256,
      },
    });
    const sc = res?.structuredContent as { path?: string | null } | undefined;
    const found = typeof sc?.path === 'string' && sc.path.length > 0 ? sc.path : '';
    if (found && fileName === currentFileName) {
      resolvedFilePath = found;
    }
  } catch {
    // Non-fatal: Copy File Path & Reveal remain gracefully disabled
  }
}

async function handleCopySelection() {
  const model = editor.getModel();
  const sel = editor.getSelection();
  if (!model || !sel || sel.isEmpty()) return;
  const txt = model.getValueInRange(sel);
  if (!txt) return;
  await copyTextToClipboard(txt);
}

async function handleCutSelection() {
  if (!canWrite || !isEditMode) return;
  const model = editor.getModel();
  const sel = editor.getSelection();
  if (!model || !sel || sel.isEmpty()) return;
  const txt = model.getValueInRange(sel);
  if (!txt) return;
  await copyTextToClipboard(txt);
  editor.executeEdits('contextmenu-cut', [{ range: sel, text: '' }]);
  editor.focus();
}

async function handlePasteClipboard() {
  if (!canWrite || !isEditMode) return;
  const sel = editor.getSelection();
  if (!sel) return;
  try {
    if (navigator.clipboard?.readText) {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        editor.executeEdits('contextmenu-paste', [{ range: sel, text: clip }]);
        editor.focus();
        return;
      }
    }
  } catch {
    // Clipboard read may be blocked in sandboxed iframe
  }
  editor.focus();
  editor.trigger('contextmenu', 'editor.action.clipboardPasteAction', null);
  showToast(t().pasteHint);
}

// Antigravity-native rounded custom context menu (replaces Monaco's square VS Code menu)
type CtxMenuEntry =
  | { type: 'sep' }
  | { type: 'item'; label: string; kbd?: string; enabled: boolean; run: () => void };

function closeContextMenu() {
  elCtxMenu.classList.add('hidden');
  elCtxMenu.innerHTML = '';
}

function openContextMenu(clientX: number, clientY: number) {
  hideSelectionPopover();
  const s = t();
  const model = editor.getModel();
  const sel = editor.getSelection();
  const hasSelection = Boolean(model && sel && !sel.isEmpty() && model.getValueInRange(sel).length > 0);
  const canEditNow = canWrite && isEditMode;
  const hasWordOrSel = Boolean(
    hasSelection || (model && sel && model.getWordAtPosition(sel.getPosition())),
  );
  const hasFile = Boolean(currentFileName);
  const hasLocalPath = Boolean(resolvedFilePath);

  const entries: CtxMenuEntry[] = [
    {
      type: 'item',
      label: s.ctxQuote,
      kbd: 'Ctrl+L',
      enabled: hasSelection,
      run: () => void handleQuoteSelection(),
    },
    {
      type: 'item',
      label: s.ctxSideQ,
      kbd: 'Ctrl+E',
      enabled: hasSelection,
      run: () => openSideQuestionDialog(),
    },
    {
      type: 'item',
      label: s.ctxExplain,
      enabled: hasSelection,
      run: () => void handleAskExplain(),
    },
    { type: 'sep' },
    {
      type: 'item',
      label: s.ctxCut,
      kbd: 'Ctrl+X',
      enabled: canEditNow && hasSelection,
      run: () => void handleCutSelection(),
    },
    {
      type: 'item',
      label: s.ctxCopy,
      kbd: 'Ctrl+C',
      enabled: hasSelection,
      run: () => void handleCopySelection(),
    },
    {
      type: 'item',
      label: s.ctxPaste,
      kbd: 'Ctrl+V',
      enabled: canEditNow,
      run: () => void handlePasteClipboard(),
    },
    {
      type: 'item',
      label: s.ctxSelectAll,
      kbd: 'Ctrl+Shift+L',
      enabled: hasWordOrSel,
      run: () => selectAllMatches(),
    },
    {
      type: 'item',
      label: s.ctxSave,
      kbd: 'Ctrl+S',
      enabled: canWrite && isDirty && !isSaving,
      run: () => void saveCurrentFile(),
    },
    { type: 'sep' },
    {
      type: 'item',
      label: s.ctxCopyPath,
      enabled: hasLocalPath,
      run: () => void handleCopyFilePath(),
    },
    {
      type: 'item',
      label: s.ctxCopyName,
      enabled: hasFile,
      run: () => void handleCopyFileName(),
    },
    {
      type: 'item',
      label: s.ctxReveal,
      enabled: hasLocalPath,
      run: () => void handleRevealInExplorer(),
    },
    {
      type: 'item',
      label: s.ctxCopyRef,
      enabled: Boolean(model && sel),
      run: () => void handleCopyReference(),
    },
    { type: 'sep' },
    {
      type: 'item',
      label: s.ctxPalette,
      kbd: 'F1',
      enabled: Boolean(model),
      run: () => {
        editor.focus();
        editor.trigger('contextmenu', 'editor.action.quickCommand', null);
      },
    },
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
    btn.setAttribute('role', 'menuitem');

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
  const menuRect = elCtxMenu.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const left = Math.max(8, Math.min(clientX, vw - menuRect.width - 8));
  const top = Math.max(8, Math.min(clientY, vh - menuRect.height - 8));
  elCtxMenu.style.left = `${Math.round(left)}px`;
  elCtxMenu.style.top = `${Math.round(top)}px`;
}

// Keep keyboard shortcuts registered on Monaco (contextmenu itself is handled by our native-style menu)
editor.addAction({
  id: 'antigravity.quote',
  label: 'Quote',
  keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyL],
  run: () => {
    void handleQuoteSelection();
  },
});

editor.addAction({
  id: 'antigravity.sideQuestion',
  label: 'Side Question',
  keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyE],
  run: () => {
    openSideQuestionDialog();
  },
});

editor.addAction({
  id: 'antigravity.saveFile',
  label: 'Save File',
  keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS],
  run: () => {
    void saveCurrentFile();
  },
});

editor.addAction({
  id: 'antigravity.selectAllMatches',
  label: 'Select All Matching Text',
  keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyL],
  run: () => {
    selectAllMatches();
  },
});

// Highlight all exact matches of dragged/selected text across file, scrollbar, and minimap
function updateSelectionMatches() {
  const model = editor.getModel();
  if (!model) return;
  const s = t();

  const selections = editor.getSelections() ?? [];
  const primary = editor.getSelection();
  if (!primary) return;

  elSbCursor.textContent =
    selections.length > 1
      ? s.cursorMulti(selections.length, primary.positionLineNumber, primary.positionColumn)
      : s.cursorSingle(primary.positionLineNumber, primary.positionColumn);

  if (selections.length !== 1 || primary.isEmpty()) {
    matchDecorations.clear();
    elSbSelection.textContent = '';
    hideSelectionPopover();
    return;
  }

  const selectedText = model.getValueInRange(primary);
  const charCount = selectedText.length;

  if (selectedText.trim().length === 0 || charCount > 300) {
    matchDecorations.clear();
    elSbSelection.textContent = s.selectedOnly(charCount);
    updateSelectionPopover();
    return;
  }

  const matches = model.findMatches(selectedText, false, false, true, null, false, 2000);
  const rulerColor = currentThemeMode === 'light' ? '#2563eb99' : '#93c5fdb3';

  const decos: monaco.editor.IModelDeltaDecoration[] = [];
  for (const m of matches) {
    if (m.range.equalsRange(primary)) continue;
    decos.push({
      range: m.range,
      options: {
        className: 'ag-match-highlight',
        stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
        overviewRuler: {
          color: rulerColor,
          position: monaco.editor.OverviewRulerLane.Center,
        },
        minimap: {
          color: rulerColor,
          position: monaco.editor.MinimapPosition.Inline,
        },
      },
    });
  }

  matchDecorations.set(decos);
  elSbSelection.textContent =
    matches.length > 1 ? s.selectedMatches(charCount, matches.length) : s.selectedOnly(charCount);

  updateSelectionPopover();
}

editor.onMouseDown(() => {
  isPointerDown = true;
  hideSelectionPopover();
  closeContextMenu();
});

window.addEventListener('mouseup', () => {
  if (isPointerDown) {
    isPointerDown = false;
    window.setTimeout(updateSelectionPopover, 16);
  }
});

// Trigger native-style context menu anywhere inside the file viewer area
elEditorWrap.addEventListener('contextmenu', (e) => {
  if (!elSqDialog.classList.contains('hidden') && elSqDialog.contains(e.target as Node)) {
    return;
  }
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

window.addEventListener('blur', () => {
  closeContextMenu();
});

editor.onDidScrollChange(() => {
  hideSelectionPopover();
  closeContextMenu();
});

editor.onDidChangeCursorSelection(() => {
  if (matchHighlightTimer !== null) window.clearTimeout(matchHighlightTimer);
  matchHighlightTimer = window.setTimeout(updateSelectionMatches, 40);
});

editor.onDidChangeModelContent(() => {
  hideSelectionPopover();
  const model = editor.getModel();
  if (!model) return;
  isDirty = model.getAlternativeVersionId() !== savedVersionId;
  updateSaveButtonState();

  if (isDirty && autoSaveEnabled && canWrite && currentResourceUri) {
    if (autoSaveTimer !== null) window.clearTimeout(autoSaveTimer);
    autoSaveTimer = window.setTimeout(() => {
      void saveCurrentFile();
    }, 800);
  }
});

async function loadFile(name: string, resourceUri: string, forceReload = false) {
  const s = t();
  if (!resourceUri) {
    showOverlay(s.missingUri, true);
    return;
  }
  if (!forceReload && resourceUri === currentResourceUri && editor.getModel()) {
    return;
  }

  currentFileName = name || resourceUri.split('/').pop() || 'Untitled';
  currentResourceUri = resourceUri;
  hideSelectionPopover();
  closeSideQuestionDialog();
  showOverlay(s.loadingFile(currentFileName));

  try {
    const res = await app.request(
      {
        method: 'resources/read',
        params: { uri: resourceUri },
      },
      ReadResourceSchema,
    );

    const item = res.contents?.[0];
    if (!item) {
      throw new Error(s.emptyContent);
    }

    let text = '';
    let rawBytes: Uint8Array;
    if (typeof item.blob === 'string') {
      rawBytes = base64ToBytes(item.blob);
      text = decodeUtf8Bytes(rawBytes);
    } else if (typeof item.text === 'string') {
      text = item.text;
      rawBytes = new TextEncoder().encode(text);
    } else {
      rawBytes = new Uint8Array(0);
    }

    const lang = detectLanguage(currentFileName);
    const oldModel = editor.getModel();
    const newModel = monaco.editor.createModel(text, lang);
    editor.setModel(newModel);
    if (oldModel) oldModel.dispose();

    // Resolve exact local filesystem path in background for Copy File Path & Reveal in Explorer
    void resolveLocalFilePath(currentFileName, rawBytes);

    savedVersionId = newModel.getAlternativeVersionId();
    isDirty = false;
    matchDecorations.clear();
    updateSaveButtonState();
    updateStatusBarMeta();
    updateSelectionMatches();
    hideOverlay();
    editor.focus();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    showOverlay(s.loadFailed(message), true);
  }
}

async function saveCurrentFile() {
  if (!canWrite || !currentResourceUri || isSaving) return;
  const model = editor.getModel();
  if (!model) return;

  const s = t();
  isSaving = true;
  updateSaveButtonState();

  try {
    const text = model.getValue();
    const versionAtSave = model.getAlternativeVersionId();
    await app.request(
      {
        method: 'com.google.antigravity/resources/write',
        params: {
          uri: currentResourceUri,
          text,
        },
      },
      GenericResultSchema,
    );

    savedVersionId = versionAtSave;
    isDirty = model.getAlternativeVersionId() !== savedVersionId;
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    showToast(s.savedAt(ts));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    showToast(s.saveFailed(message), true);
  } finally {
    isSaving = false;
    updateSaveButtonState();
  }
}

function selectAllMatches() {
  const model = editor.getModel();
  const primary = editor.getSelection();
  if (!model || !primary) return;

  let query = model.getValueInRange(primary);
  if (!query) {
    const word = model.getWordAtPosition(primary.getPosition());
    if (!word) return;
    query = word.word;
  }

  const matches = model.findMatches(query, false, false, true, null, false, 1000);
  if (matches.length === 0) return;

  hideSelectionPopover();
  editor.setSelections(
    matches.map(
      (m) =>
        new monaco.Selection(
          m.range.startLineNumber,
          m.range.startColumn,
          m.range.endLineNumber,
          m.range.endColumn,
        ),
    ),
  );
  editor.focus();
}

editor.addCommand(monaco.KeyMod.Alt | monaco.KeyCode.KeyZ, () => {
  wordWrapEnabled = !wordWrapEnabled;
  editor.updateOptions({ wordWrap: wordWrapEnabled ? 'on' : 'off' });
  elBtnWrap.classList.toggle('active', wordWrapEnabled);
});

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'escape') {
    if (!elCtxMenu.classList.contains('hidden')) {
      e.preventDefault();
      closeContextMenu();
      return;
    }
    if (!elSqDialog.classList.contains('hidden')) {
      e.preventDefault();
      closeSideQuestionDialog();
      return;
    }
    hideSelectionPopover();
    return;
  }
  if (e.ctrlKey || e.metaKey) {
    if (key === 's') {
      e.preventDefault();
      void saveCurrentFile();
    } else if (key === 'l' && !e.shiftKey) {
      e.preventDefault();
      void handleQuoteSelection();
    } else if (key === 'e' && !e.shiftKey) {
      e.preventDefault();
      openSideQuestionDialog();
    }
  }
});

// Edit mode toggle in toolbar
elBtnEdit.addEventListener('click', () => {
  if (!canWrite) return;
  isEditMode = !isEditMode;
  updateEditButtonState();
  showToast(isEditMode ? t().editModeOn : t().editModeOff);
  editor.focus();
});

// Language switcher in status bar
elSbLocale.addEventListener('click', () => {
  localeManuallySet = true;
  uiLocale = uiLocale === 'zh' ? 'en' : 'zh';
  applyUiLocale();
  editor.focus();
});

// Floating capsule clicks
elSelPopover.addEventListener('mousedown', (e) => {
  e.preventDefault();
});

elPopQuote.addEventListener('click', () => {
  void handleQuoteSelection();
});

elPopSideQ.addEventListener('click', () => {
  openSideQuestionDialog();
});

// Side Question dialog interactions
elSqClose.addEventListener('click', () => {
  closeSideQuestionDialog();
});

elSqModeBtw.addEventListener('click', () => {
  sqMode = 'btw';
  elSqModeBtw.classList.add('active');
  elSqModeNew.classList.remove('active');
  elSqInput.focus();
});

elSqModeNew.addEventListener('click', () => {
  sqMode = 'new';
  elSqModeNew.classList.add('active');
  elSqModeBtw.classList.remove('active');
  elSqInput.focus();
});

elSqSend.addEventListener('click', () => {
  void sendSideQuestion();
});

elSqInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    void sendSideQuestion();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeSideQuestionDialog();
  }
});

// Toolbar actions
elLangSelect.addEventListener('change', () => {
  const model = editor.getModel();
  if (!model) return;
  monaco.editor.setModelLanguage(model, elLangSelect.value);
  updateStatusBarMeta();
  editor.focus();
});

elBtnFind.addEventListener('click', () => {
  editor.focus();
  void editor.getAction('actions.find')?.run();
});

elBtnReplace.addEventListener('click', () => {
  editor.focus();
  void editor.getAction('editor.action.startFindReplaceAction')?.run();
});

elBtnSelectAll.addEventListener('click', () => {
  selectAllMatches();
});

elBtnWrap.addEventListener('click', () => {
  wordWrapEnabled = !wordWrapEnabled;
  editor.updateOptions({ wordWrap: wordWrapEnabled ? 'on' : 'off' });
  elBtnWrap.classList.toggle('active', wordWrapEnabled);
  editor.focus();
});

elBtnMinimap.addEventListener('click', () => {
  minimapEnabled = !minimapEnabled;
  editor.updateOptions({ minimap: { enabled: minimapEnabled } });
  elBtnMinimap.classList.toggle('active', minimapEnabled);
  editor.focus();
});

elBtnAutosave.addEventListener('click', () => {
  autoSaveEnabled = !autoSaveEnabled;
  elBtnAutosave.classList.toggle('active', autoSaveEnabled);
  showToast(autoSaveEnabled ? t().autoSaveOn : t().autoSaveOff);
  if (autoSaveEnabled && isDirty && canWrite) {
    void saveCurrentFile();
  }
  editor.focus();
});

elBtnReload.addEventListener('click', () => {
  if (!currentResourceUri) return;
  void loadFile(currentFileName, currentResourceUri, true);
});

elBtnSave.addEventListener('click', () => {
  void saveCurrentFile();
});

function extractFileInfo(obj: unknown): { name: string; resourceUri: string } | null {
  if (!obj || typeof obj !== 'object') return null;
  const rec = obj as Record<string, unknown>;
  const file = (rec.file && typeof rec.file === 'object' ? rec.file : rec) as Record<string, unknown>;
  if (typeof file.resourceUri === 'string' && file.resourceUri.length > 0) {
    return {
      name: typeof file.name === 'string' ? file.name : '',
      resourceUri: file.resourceUri,
    };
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
    if (connected) {
      void loadFile(info.name, info.resourceUri);
    } else {
      pendingFile = info;
    }
  }
};

app.ontoolresult = (result) => {
  const info = extractFileInfo(result.structuredContent);
  if (info) {
    if (connected) {
      void loadFile(info.name, info.resourceUri);
    } else {
      pendingFile = info;
    }
  }
};

app.onhostcontextchanged = (ctx) => {
  applyThemeFromContext(ctx);
};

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
    const message = err instanceof Error ? err.message : String(err);
    showOverlay(t().connectFailed(message), true);
  }
}

void bootstrap();
