<p align="center">
  <img src="./assets/logo.svg" alt="Antigravity Monaco Code Editor Logo" width="88" height="88" />
</p>

<h1 align="center">Antigravity Monaco Code Editor</h1>

<p align="center">
  <a href="./README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License" /></a>
  <a href="https://linux.do/"><img src="https://img.shields.io/badge/Community-LINUX%20DO-black.svg" alt="LINUX DO" /></a>
  <img src="https://img.shields.io/badge/Antigravity-v2.34.0%2B-60a5fa.svg" alt="Antigravity v2.34.0+" />
</p>

<p align="center">
  为 <strong>Google Antigravity App（<code>v2.34.0+</code>）</strong> 打造的原生 <strong>MCP App</strong> 插件：将内置文件标签页升级为完整的 <strong>VS Code Monaco 编辑器</strong>，支持拖选相同文本全文高亮、多光标编辑、缩略图、安全 <code>Edit</code> 开关、本地直接保存，以及与对话联动的 <code>Quote</code> 和 <code>Side Question</code>。
</p>

> **演示视频**：查看 [assets/demo.mp4](./assets/demo.mp4)

---

## 核心特性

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

---

## 安装与导入（Antigravity 桌面端专用）

需要 **Antigravity App 桌面端 `v2.34.0+`**。仓库已自带预构建产物 `dist/`，**不需要装 `agy` CLI、不需要装依赖、不需要编译，放进插件目录即刻生效**。

### 方式一：桌面端直接导入（推荐，无需 CLI）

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

### 方式二（可选）：如果本机也装了 Antigravity CLI（`agy`）

桌面端和 CLI 共用同一套插件目录，也可以直接用 CLI 拉取并自动同步到桌面端：

```bash
agy plugin install https://github.com/Absurberpoetry/Antigravity-monaco-code-editor
```

---

## 开始使用

1. **打开任意代码/文本文件**：在 Antigravity 里按 `Ctrl+P`、点右上角 **Overview > Files**、**Modified Files**，或直接点击对话里的文件路径链接，右侧标签页就会自动使用本插件打开。
2. **拖选高亮 & 悬浮联动**：拖拽或双击任意代码，全文相同文本同步高亮；点击上方浮出的 **`Quote`（`Ctrl+L`）** 直接挂到对话输入框，或点 **`Side Question`（`Ctrl+E`）** 发起针对性提问。
3. **解锁编辑 & 保存**：点击工具栏左侧 **`Edit`** 按钮解锁编辑（高亮变为 **`Editing`**），可用 **`全选相同`（`Ctrl+Shift+L`）** 多光标批量修改，改完按 **`Ctrl+S`** 或点右上角 **保存** 即可写回本地磁盘。
4. **切换中英文**：点击底部状态栏最右下角的 **`中文` / `EN`** 即可实时切换界面语言。

---

## 快捷键一览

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

## 二次开发与构建

```bash
npm install
npm run build          # 构建 ./dist/server.mjs 与 ./dist/editor.html
npm run install:local  # 构建并自动同步到 ~/.gemini/config/plugins/monaco-code-editor
npm run test:mcp       # 运行端到端 MCP stdio 协议自检
npm run validate       # 校验 plugin.json 与插件包规范
```

---

## 开源与社区

- 开源协议：[MIT License](./LICENSE)（基于 Microsoft [Monaco Editor](https://github.com/microsoft/monaco-editor) 与 [MCP Apps SDK](https://github.com/modelcontextprotocol/ext-apps)）
- 社区交流：[LINUX DO](https://linux.do/)
