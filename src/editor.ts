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
    copyFailed: '复制失败',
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
    copyFailed: 'Copy failed',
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

function decodeBase64Utf8(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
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

// Register Antigravity actions in Monaco's native right-click context menu
editor.addAction({
  id: 'antigravity.quote',
  label: 'Quote',
  keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyL],
  contextMenuGroupId: '0_antigravity',
  contextMenuOrder: 1,
  run: () => {
    void handleQuoteSelection();
  },
});

editor.addAction({
  id: 'antigravity.sideQuestion',
  label: 'Side Question',
  keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyE],
  contextMenuGroupId: '0_antigravity',
  contextMenuOrder: 2,
  run: () => {
    openSideQuestionDialog();
  },
});

editor.addAction({
  id: 'antigravity.askExplain',
  label: 'Ask Agent to Explain',
  contextMenuGroupId: '0_antigravity',
  contextMenuOrder: 3,
  run: () => {
    void handleAskExplain();
  },
});

editor.addAction({
  id: 'antigravity.copyReference',
  label: 'Copy File:Line Reference',
  contextMenuGroupId: '0_antigravity',
  contextMenuOrder: 4,
  run: () => {
    void handleCopyReference();
  },
});

editor.addAction({
  id: 'antigravity.saveFile',
  label: 'Save File',
  keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS],
  contextMenuGroupId: '9_cutcopypaste',
  contextMenuOrder: 9,
  run: () => {
    void saveCurrentFile();
  },
});

editor.addAction({
  id: 'antigravity.selectAllMatches',
  label: 'Select All Matching Text',
  keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyL],
  contextMenuGroupId: '1_modification',
  contextMenuOrder: 1.5,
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
});

window.addEventListener('mouseup', () => {
  if (isPointerDown) {
    isPointerDown = false;
    window.setTimeout(updateSelectionPopover, 16);
  }
});

editor.onDidScrollChange(() => {
  hideSelectionPopover();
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
    if (typeof item.text === 'string') {
      text = item.text;
    } else if (typeof item.blob === 'string') {
      text = decodeBase64Utf8(item.blob);
    }

    const lang = detectLanguage(currentFileName);
    const oldModel = editor.getModel();
    const newModel = monaco.editor.createModel(text, lang);
    editor.setModel(newModel);
    if (oldModel) oldModel.dispose();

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
