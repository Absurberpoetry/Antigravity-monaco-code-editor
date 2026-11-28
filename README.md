<p align="center">
  <img src="./assets/logo.svg" alt="Antigravity Monaco Code Editor Logo" width="88" height="88" />
</p>

<h1 align="center">Antigravity Monaco Code Editor</h1>

<p align="center">
  <a href="#english">English</a> · <a href="#chinese">简体中文</a> · <a href="./README.zh-CN.md">独立中文文档</a>
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License" /></a>
  <a href="https://linux.do/"><img src="https://img.shields.io/badge/Community-LINUX%20DO-black.svg" alt="LINUX DO" /></a>
  <img src="https://img.shields.io/badge/Antigravity-v2.34.0%2B-60a5fa.svg" alt="Antigravity v2.34.0+" />
</p>

---

<a id="english"></a>

## English

A native **MCP App** plugin for **Google Antigravity App (`v2.34.0+`)** that upgrades built-in file tabs into a full **VS Code Monaco Editor** — featuring occurrence highlighting, multi-cursor editing, minimap, safe `Edit` toggle, direct local saving, native `Quote` / `Side Question` integration, and an **EN / 简体中文** bilingual UI.

> **Demo Video**: Watch [assets/demo.mp4](./assets/demo.mp4) to see full-file occurrence highlighting, `Quote`, `Side Question`, `Edit` mode, multi-cursor rename, saving, and bilingual switching in action.

### Features

- **IDE-Grade Code Editing**
  - **Selection Occurrence Highlighting**: Drag-select or double-click any text (including partial tokens or symbols) to highlight every matching occurrence across the file, scrollbar, and minimap, with live match counts in the status bar.
  - **Multi-Cursor Editing**: Press `Ctrl+Shift+L` (or click **Select All**) to select all occurrences for simultaneous editing; supports `Alt+Click` and column selection.
  - **89 File Extensions Supported**: TypeScript, JavaScript, Python, JSON/JSONC, Markdown, HTML, CSS/SCSS/Less, YAML, TOML/INI, Shell, PowerShell, Batch, SQL, Go, Rust, Java, Kotlin, C/C++, C#, PHP, Ruby, Lua, Swift, Dart, Dockerfile, GraphQL, Protobuf, Terraform/HCL, and more.
  - **Full VS Code Editing UX**: Minimap, Sticky Scroll, bracket pair colorization, indent guides, code folding, regex find & replace (`Ctrl+F` / `Ctrl+H`), go to line (`Ctrl+G`), word wrap (`Alt+Z`), and command palette (`F1`).
- **Safe Edit Toggle & Local Saving**
  - Opens files in safe **read-only view mode** by default to prevent accidental keystrokes; click **`Edit`** in the top toolbar to unlock editing and press **`Ctrl+S`** (or enable **Auto Save**) to write directly back to disk via Antigravity's native `antigravity-file://` protocol.
- **Native Antigravity Workflow Integration**
  - **Floating Selection Capsule**: Selecting code reveals an Antigravity-style `Quote Ctrl+L | Side Question Ctrl+E` toolbar.
  - **Quote (`Ctrl+L`)**: Attaches the selected snippet (`filename:Lstart-Lend`) directly to your conversation composer as a context pill.
  - **Side Question (`Ctrl+E`)**: Opens an inline quick composer supporting `/btw` or spawning an isolated background conversation without interrupting your main thread.
  - **Enhanced Context Menu**: Adds `Quote`, `Side Question`, `Ask Agent to Explain`, and `Copy File:Line Reference` at the top of the right-click menu.
- **100% Offline, Bilingual & Theme-Synced**
  - Runs strictly locally inside Antigravity's default-deny CSP sandbox (zero external network requests).
  - Built-in **English / 简体中文** UI switcher in the bottom-right status bar, plus automatic Antigravity light/dark theme syncing.

### Installation (Antigravity Desktop App)

Requires **Antigravity App `v2.34.0+`**. Pre-built `dist/` artifacts are included in this repo — **no Node dependency install, no CLI, and no build step required**.

#### Option 1: Direct Desktop Import (Recommended — No CLI Needed)

Clone the repository directly into Antigravity App's global plugins folder:

- **Windows (CMD / PowerShell)**:
  ```cmd
  git clone https://github.com/Absurberpoetry/Antigravity-monaco-code-editor.git "%USERPROFILE%\.gemini\config\plugins\monaco-code-editor"
  ```
- **macOS / Linux**:
  ```bash
  git clone https://github.com/Absurberpoetry/Antigravity-monaco-code-editor.git ~/.gemini/config/plugins/monaco-code-editor
  ```

Don't use Git? Click **Code → Download ZIP** on GitHub and extract the folder to:
- **Global (all projects)**: `%USERPROFILE%\.gemini\config\plugins\monaco-code-editor\` (macOS/Linux: `~/.gemini/config/plugins/monaco-code-editor/`)
- **Single project only**: `<your-project>/.agents/plugins/monaco-code-editor/`

> Make sure `plugin.json` is directly inside `monaco-code-editor/`. Antigravity Desktop App auto-discovers it immediately with **no restart required**. You can toggle or manage it anytime under **Customizations > Installed > Antigravity Monaco Code Editor**.

#### Option 2: Optional — If You Also Have Antigravity CLI (`agy`) Installed

Plugins installed via `agy` sync automatically to the Antigravity Desktop App:

```bash
agy plugin install https://github.com/Absurberpoetry/Antigravity-monaco-code-editor
```

### Quick Start

1. **Open any code/text file**: Use `Ctrl+P`, **Overview > Files**, **Modified Files**, or click any file link in chat — the side panel tab automatically opens with **Antigravity Monaco Code Editor**.
2. **Highlight & Quote**: Drag-select any code snippet to highlight all matching occurrences; click **`Quote` (`Ctrl+L`)** to attach it to your chat composer, or **`Side Question` (`Ctrl+E`)** to ask a quick question.
3. **Edit & Save**: Click **`Edit`** at the top-left of the editor toolbar to unlock editing (button turns to **`Editing`**). Use **`Select All` (`Ctrl+Shift+L`)** for multi-cursor edits and press **`Ctrl+S`** (or click **Save**) to save back to disk.
4. **Switch UI Language**: Click **`EN` / `中文`** at the bottom-right corner of the status bar.

### Keyboard Shortcuts

| Action | Windows / Linux | macOS |
| :--- | :--- | :--- |
| Quote selected code to chat | `Ctrl + L` | `Cmd + L` |
| Side Question on selected code | `Ctrl + E` | `Cmd + E` |
| Select all matching occurrences | `Ctrl + Shift + L` | `Cmd + Shift + L` |
| Save file to disk | `Ctrl + S` | `Cmd + S` |
| Find / Replace | `Ctrl + F` / `Ctrl + H` | `Cmd + F` / `Cmd + H` |
| Go to line | `Ctrl + G` | `Cmd + G` |
| Toggle word wrap | `Alt + Z` | `Option + Z` |
| Command palette | `F1` | `F1` |

---

<a id="chinese"></a>

## 简体中文

为 **Google Antigravity App（`v2.34.0+`）** 打造的原生 **MCP App** 插件：将 Antigravity 内置的只读文件标签页升级为完整的 **VS Code Monaco 代码编辑器**，支持拖选相同文本全文高亮、多光标编辑、缩略图、顶部 `Edit` 安全编辑开关、本地直接保存，以及与对话深度联动的 `Quote` 和 `Side Question`。

> **演示视频**：查看 [assets/demo.mp4](./assets/demo.mp4)，完整展示选区全文高亮、`Quote`、`Side Question`、`Edit` 解锁、多光标改名、保存与中英切换效果。

### 核心特性

- **IDE 级代码页体验**
  - **选中相同文本全文高亮**：长按拖拽或双击任意文本（含半个词或符号片段），全文所有相同文本同步高亮，右侧滚动条与缩略图同步标色，底部状态栏实时显示匹配数量。
  - **多光标同时编辑**：按 `Ctrl+Shift+L`（或点击工具栏 **全选相同**）一键全选所有相同文本并进入多光标编辑；支持 `Alt+点击` 多点光标与列块选择。
  - **覆盖 89 种常见开发与文本后缀**：TypeScript、JavaScript、Python、JSON/JSONC、Markdown、HTML、CSS/SCSS/Less、YAML、TOML/INI、Shell、PowerShell、Bat、SQL、Go、Rust、Java、Kotlin、C/C++、C#、PHP、Ruby、Lua、Swift、Dart、Dockerfile、GraphQL、Protobuf、Terraform/HCL 等。
  - **完整 VS Code 编辑器手感**：右侧缩略图（Minimap）、粘性滚动（Sticky Scroll）、彩虹括号配对、缩进参考线、代码块折叠、正则查找替换（`Ctrl+F` / `Ctrl+H`）、跳行（`Ctrl+G`）、自动换行（`Alt+Z`）与命令面板（`F1`）。
- **防误触 `Edit` 开关 & 本地直接保存**
  - 打开文件默认处于**只读安全浏览模式**（防止看代码时误敲键盘改乱文件）；点击顶部 **`Edit`** 按钮解锁进入 **`Editing`** 编辑模式，支持 **`Ctrl+S`** 手动保存与可选 **自动保存**（停顿 800ms 自动写回磁盘）。
- **深度融入 Antigravity 原生交互**
  - **选区悬浮胶囊条**：选中代码后自动弹出反重力原生风格的 `Quote Ctrl+L | Side Question Ctrl+E` 悬浮条。
  - **Quote（`Ctrl+L`）**：将带精确文件行号（`文件名:L起-L止`）的选中代码直接挂载为当前对话输入框的上下文引用标签（Pill）。
  - **Side Question（`Ctrl+E`）**：就地弹出快捷提问窗，支持 `/btw 提问` 或在同项目后台开启 `独立新会话` 回答，不打断主对话。
  - **增强右键菜单**：在右键菜单顶部加入 `Quote`、`Side Question`、`Ask Agent to Explain` 和 `Copy File:Line Reference`。
- **纯本地离线 · 双语界面 · 原生主题同步**
  - 全部资源离线打包，在 Antigravity 严格 CSP 沙箱内纯本地运行，零外部网络请求。
  - 自动跟随 Antigravity 深色与浅色主题配色；状态栏右下角支持一键实时切换 **`中文` / `EN`**。

### 安装与导入（Antigravity 桌面端专用）

需要 **Antigravity App 桌面端 `v2.34.0+`**。仓库已自带预构建产物 `dist/`，**不需要装 `agy` CLI、不需要装依赖、不需要编译，放进插件目录即刻生效**。

#### 方式一：桌面端直接导入（推荐，无需 CLI）

**用 Git 一行导入到桌面端全局插件目录**：

- **Windows（CMD / PowerShell）**：
  ```cmd
  git clone https://github.com/Absurberpoetry/Antigravity-monaco-code-editor.git "%USERPROFILE%\.gemini\config\plugins\monaco-code-editor"
  ```
- **macOS / Linux**：
  ```bash
  git clone https://github.com/Absurberpoetry/Antigravity-monaco-code-editor.git ~/.gemini/config/plugins/monaco-code-editor
  ```

**或者直接下载 ZIP 解压（不用 Git）**：
在 GitHub 页面点击右上角绿色 **Code → Download ZIP**，解压后把文件夹放到以下目录之一（确保文件夹里面直接能看到 `plugin.json`）：

- **全局生效（所有项目）**：
  - Windows：`%USERPROFILE%\.gemini\config\plugins\monaco-code-editor\`
  - macOS / Linux：`~/.gemini/config/plugins/monaco-code-editor/`
- **仅当前项目生效**：
  - `<你的项目>/.agents/plugins/monaco-code-editor/`

放入后 **Antigravity 桌面端无需重启**，在左侧边栏点 **Customizations > Installed** 即可看到 **`Antigravity Monaco Code Editor`** 并自动生效，随时可一键开关。

#### 方式二（可选）：如果本机也装了 Antigravity CLI（`agy`）

桌面端和 CLI 共用同一套插件目录，也可以直接用 CLI 拉取并自动同步到桌面端：

```bash
agy plugin install https://github.com/Absurberpoetry/Antigravity-monaco-code-editor
```

### 开始使用

1. **打开任意代码/文本文件**：在 Antigravity 里按 `Ctrl+P`、点右上角 **Overview > Files**、**Modified Files**，或直接点击对话里的文件路径链接，右侧标签页就会自动使用本插件打开。
2. **拖选高亮 & 悬浮联动**：拖拽或双击任意代码，全文相同文本同步高亮；点击上方浮出的 **`Quote`（`Ctrl+L`）** 直接挂到对话输入框，或点 **`Side Question`（`Ctrl+E`）** 发起针对性提问。
3. **解锁编辑 & 保存**：点击工具栏左侧 **`Edit`** 按钮解锁编辑（高亮变为 **`Editing`**），可用 **`全选相同`（`Ctrl+Shift+L`）** 多光标批量修改，改完按 **`Ctrl+S`** 或点右上角 **保存** 即可写回本地磁盘。
4. **切换中英文**：点击底部状态栏最右下角的 **`中文` / `EN`** 即可实时切换界面语言。

### 快捷键一览

| 操作 | Windows / Linux | macOS |
| :--- | :--- | :--- |
| 引用选中代码到对话（Quote） | `Ctrl + L` | `Cmd + L` |
| 针对选中代码发起侧边提问（Side Question） | `Ctrl + E` | `Cmd + E` |
| 选中全文所有相同文本（多光标） | `Ctrl + Shift + L` | `Cmd + Shift + L` |
| 保存到本地磁盘 | `Ctrl + S` | `Cmd + S` |
| 查找 / 替换 | `Ctrl + F` / `Ctrl + H` | `Cmd + F` / `Cmd + H` |
| 跳转到指定行 | `Ctrl + G` | `Cmd + G` |
| 切换自动换行 | `Alt + Z` | `Option + Z` |
| 打开命令面板 | `F1` | `F1` |

---

## Development / 二次开发

```bash
npm install
npm run build          # Bundle ./dist/server.mjs and ./dist/editor.html
npm run install:local  # Build and sync directly to ~/.gemini/config/plugins/monaco-code-editor
npm run test:mcp       # Run end-to-end stdio MCP protocol self-test
npm run validate       # Validate plugin.json and package constraints
```

## Open Source & Community / 开源协议与社区

- 开源协议 / License: [MIT License](./LICENSE)（基于 Microsoft [Monaco Editor](https://github.com/microsoft/monaco-editor) 与 [MCP Apps SDK](https://github.com/modelcontextprotocol/ext-apps)）
- 社区交流 / Community: [LINUX DO](https://linux.do/)
