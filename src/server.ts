import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const APP_RESOURCE_URI = 'ui://monaco-code-editor/editor.html';
const IMAGE_RESOURCE_URI = 'ui://monaco-code-editor/image-viewer.html';
const APP_MIME_TYPE = 'text/html;profile=mcp-app';

const IMAGE_EXTENSIONS = [
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.ico', '.svg',
];

const SUPPORTED_EXTENSIONS = [
  '.js', '.jsx', '.mjs', '.cjs',
  '.ts', '.tsx', '.mts', '.cts',
  '.py', '.pyw', '.pyi',
  '.json', '.jsonc', '.json5',
  '.md', '.markdown', '.mdx', '.txt',
  '.html', '.htm', '.xml',
  '.css', '.scss', '.sass', '.less',
  '.vue', '.svelte',
  '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf', '.env', '.properties',
  '.sh', '.bash', '.zsh', '.fish', '.ps1', '.psm1', '.bat', '.cmd',
  '.sql', '.graphql', '.gql',
  '.go', '.rs', '.java', '.kt', '.kts', '.scala',
  '.c', '.h', '.cpp', '.cc', '.cxx', '.hpp', '.hh',
  '.cs', '.fs', '.php', '.rb', '.lua', '.pl', '.r',
  '.swift', '.dart', '.zig', '.ex', '.exs', '.clj',
  '.dockerfile', '.gitignore', '.gitattributes', '.editorconfig',
  '.npmrc', '.prettierrc', '.eslintrc',
  '.log', '.csv', '.tsv', '.proto', '.tf', '.tfvars', '.hcl',
  '.cmake', '.gradle', '.tex',
];

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.venv',
  'venv',
  '__pycache__',
  '.next',
  '.nuxt',
  'target',
  '.cache',
  '.turbo',
  'AppData',
]);

// Track verified resolved paths in this process so reveal_in_explorer only opens validated files
const verifiedPaths = new Set<string>();

function getHtmlPath(): string {
  if (process.env.MONACO_EDITOR_HTML) {
    return process.env.MONACO_EDITOR_HTML;
  }
  return path.join(__dirname, 'editor.html');
}

function getImageHtmlPath(): string {
  if (process.env.MONACO_IMAGE_VIEWER_HTML) {
    return process.env.MONACO_IMAGE_VIEWER_HTML;
  }
  return path.join(__dirname, 'image-viewer.html');
}

function sha256Buffer(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function getSearchRoots(): Array<{ dir: string; maxDepth: number }> {
  const home = os.homedir();
  const candidates: Array<{ dir: string; maxDepth: number }> = [
    { dir: process.cwd(), maxDepth: 6 },
    { dir: path.join(home, '.gemini', 'config', 'plugins'), maxDepth: 5 },
    { dir: path.join(home, '.gemini', 'config'), maxDepth: 3 },
    { dir: path.join(home, '.gemini', 'antigravity', 'brain'), maxDepth: 3 },
    { dir: path.join(home, 'Desktop'), maxDepth: 5 },
    { dir: path.join(home, 'Documents'), maxDepth: 4 },
    { dir: path.join(home, 'Projects'), maxDepth: 5 },
    { dir: path.join(home, 'workspace'), maxDepth: 5 },
    { dir: path.join(home, 'code'), maxDepth: 5 },
  ];

  const seen = new Set<string>();
  const valid: Array<{ dir: string; maxDepth: number }> = [];
  for (const item of candidates) {
    try {
      const resolved = path.resolve(item.dir);
      const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
      if (seen.has(key)) continue;
      if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
        seen.add(key);
        valid.push({ dir: resolved, maxDepth: item.maxDepth });
      }
    } catch {
      // Ignore inaccessible dirs
    }
  }
  return valid;
}

function locateExactLocalFile(fileName: string, byteLength: number, expectedSha256: string): string | null {
  const targetBase = path.basename(fileName);
  if (!targetBase || !expectedSha256) return null;

  const targetLower = targetBase.toLowerCase();
  const roots = getSearchRoots();
  const deadline = Date.now() + 450; // Hard cap 450ms so UI never stalls
  let visitedDirs = 0;
  const maxDirs = 2500;
  const seenFiles = new Set<string>();

  for (const root of roots) {
    const queue: Array<{ dir: string; depth: number }> = [{ dir: root.dir, depth: 0 }];
    while (queue.length > 0) {
      if (Date.now() > deadline || visitedDirs > maxDirs) return null;
      const cur = queue.shift()!;
      visitedDirs++;

      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(cur.dir, { withFileTypes: true });
      } catch {
        continue;
      }

      for (const entry of entries) {
        const full = path.join(cur.dir, entry.name);
        if (entry.isDirectory()) {
          if (cur.depth < root.maxDepth && !SKIP_DIRS.has(entry.name)) {
            queue.push({ dir: full, depth: cur.depth + 1 });
          }
          continue;
        }
        if (!entry.isFile()) continue;

        const nameMatch =
          process.platform === 'win32'
            ? entry.name.toLowerCase() === targetLower
            : entry.name === targetBase;
        if (!nameMatch) continue;

        const normKey = process.platform === 'win32' ? full.toLowerCase() : full;
        if (seenFiles.has(normKey)) continue;
        seenFiles.add(normKey);

        try {
          const stat = fs.statSync(full);
          if (byteLength >= 0 && stat.size !== byteLength) continue;
          if (stat.size > 10 * 1024 * 1024) continue;
          const content = fs.readFileSync(full);
          if (sha256Buffer(content) === expectedSha256) {
            verifiedPaths.add(full);
            return full;
          }
        } catch {
          // Skip unreadable files
        }
      }
    }
  }
  return null;
}

function revealInSystemExplorer(filePath: string): { ok: boolean; error?: string } {
  if (!filePath || !verifiedPaths.has(filePath) || !fs.existsSync(filePath)) {
    return { ok: false, error: 'File path is not verified or does not exist' };
  }

  try {
    if (process.platform === 'win32') {
      const child = spawn('explorer.exe', [`/select,${filePath}`], {
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
      });
      child.unref();
    } else if (process.platform === 'darwin') {
      const child = spawn('open', ['-R', filePath], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    } else {
      const child = spawn('xdg-open', [path.dirname(filePath)], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

const server = new Server(
  {
    name: 'monaco-code-editor',
    version: '1.2.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  },
);

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: APP_RESOURCE_URI,
        name: 'Antigravity Monaco Code Editor',
        description: 'Interactive VS Code Monaco code editor UI for Antigravity file tabs',
        mimeType: APP_MIME_TYPE,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
      {
        uri: IMAGE_RESOURCE_URI,
        name: 'Antigravity Image Viewer',
        description: 'Lightweight zoomable image viewer with Antigravity-native context menu',
        mimeType: APP_MIME_TYPE,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri === APP_RESOURCE_URI) {
    const html = fs.readFileSync(getHtmlPath(), 'utf8');
    return {
      contents: [
        {
          uri: APP_RESOURCE_URI,
          mimeType: APP_MIME_TYPE,
          text: html,
          _meta: { ui: { prefersBorder: false } },
        },
      ],
    };
  }
  if (request.params.uri === IMAGE_RESOURCE_URI) {
    const html = fs.readFileSync(getImageHtmlPath(), 'utf8');
    return {
      contents: [
        {
          uri: IMAGE_RESOURCE_URI,
          mimeType: APP_MIME_TYPE,
          text: html,
          _meta: { ui: { prefersBorder: false } },
        },
      ],
    };
  }
  throw new Error(`Unknown resource URI: ${request.params.uri}`);
});

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'open_code_file',
        title: 'Antigravity Monaco Code Editor',
        description: 'Open and edit a workspace code or text file in Antigravity Monaco Code Editor.',
        inputSchema: {
          type: 'object',
          properties: {
            file: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                resourceUri: { type: 'string' },
              },
            },
          },
        },
        _meta: {
          ui: {
            resourceUri: APP_RESOURCE_URI,
            visibility: ['app'],
          },
          'com.google.antigravity/ui': {
            entrypoints: [
              {
                type: 'file',
                title: 'Antigravity Monaco Code Editor',
                extensions: SUPPORTED_EXTENSIONS,
              },
            ],
          },
        },
      },
      {
        name: 'open_image_file',
        title: 'Antigravity Image Viewer',
        description: 'View images with zoom, pan, rotate, Copy File Path, Copy File Name, and Reveal in Explorer.',
        inputSchema: {
          type: 'object',
          properties: {
            file: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                resourceUri: { type: 'string' },
              },
            },
          },
        },
        _meta: {
          ui: {
            resourceUri: IMAGE_RESOURCE_URI,
            visibility: ['app'],
          },
          'com.google.antigravity/ui': {
            entrypoints: [
              {
                type: 'file',
                title: 'Image Viewer',
                extensions: IMAGE_EXTENSIONS,
              },
            ],
          },
        },
      },
      {
        name: 'locate_file',
        title: 'Locate Opened File Path',
        description: 'App-only helper to resolve the exact local filesystem path of the opened file by name, size, and SHA-256 hash.',
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            byteLength: { type: 'number' },
            sha256: { type: 'string' },
          },
          required: ['name', 'sha256'],
        },
        _meta: {
          ui: {
            visibility: ['app'],
          },
        },
      },
      {
        name: 'reveal_in_explorer',
        title: 'Reveal File in System Explorer',
        description: 'App-only helper to reveal a verified opened file in Windows Explorer / macOS Finder / Linux File Manager.',
        inputSchema: {
          type: 'object',
          properties: {
            path: { type: 'string' },
          },
          required: ['path'],
        },
        _meta: {
          ui: {
            visibility: ['app'],
          },
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: rawArgs } = request.params;
  const args = (rawArgs ?? {}) as Record<string, unknown>;

  if (name === 'open_code_file' || name === 'open_image_file') {
    const file = (args.file ?? {}) as { name?: string; resourceUri?: string };
    const fileName = typeof file.name === 'string' ? file.name : 'Untitled';
    const resourceUri = typeof file.resourceUri === 'string' ? file.resourceUri : '';
    const viewerLabel = name === 'open_image_file' ? 'Antigravity Image Viewer' : 'Antigravity Monaco Code Editor';

    return {
      content: [
        {
          type: 'text',
          text: resourceUri
            ? `Opened ${fileName} in ${viewerLabel}.`
            : `Opened ${viewerLabel}.`,
        },
      ],
      structuredContent: {
        file: {
          name: fileName,
          resourceUri,
        },
      },
    };
  }

  if (name === 'locate_file') {
    const fileName = typeof args.name === 'string' ? args.name : '';
    const byteLength = typeof args.byteLength === 'number' ? args.byteLength : -1;
    const sha256 = typeof args.sha256 === 'string' ? args.sha256 : '';
    const resolvedPath = locateExactLocalFile(fileName, byteLength, sha256);
    return {
      content: [{ type: 'text', text: resolvedPath || '' }],
      structuredContent: { path: resolvedPath },
    };
  }

  if (name === 'reveal_in_explorer') {
    const targetPath = typeof args.path === 'string' ? args.path : '';
    const res = revealInSystemExplorer(targetPath);
    return {
      content: [{ type: 'text', text: res.ok ? 'ok' : res.error || 'failed' }],
      structuredContent: res,
      isError: !res.ok,
    };
  }

  throw new Error(`Unknown tool: ${name}`);
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  process.stderr.write(`[monaco-code-editor] Fatal error: ${err?.stack || err}\n`);
  process.exit(1);
});
