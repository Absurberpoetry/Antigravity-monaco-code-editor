import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const APP_RESOURCE_URI = 'ui://monaco-code-editor/editor.html';
const APP_MIME_TYPE = 'text/html;profile=mcp-app';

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

function getHtmlPath(): string {
  if (process.env.MONACO_EDITOR_HTML) {
    return process.env.MONACO_EDITOR_HTML;
  }
  return path.join(__dirname, 'editor.html');
}

const server = new Server(
  {
    name: 'monaco-code-editor',
    version: '1.0.0',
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
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== APP_RESOURCE_URI) {
    throw new Error(`Unknown resource URI: ${request.params.uri}`);
  }
  const htmlPath = getHtmlPath();
  const html = fs.readFileSync(htmlPath, 'utf8');
  return {
    contents: [
      {
        uri: APP_RESOURCE_URI,
        mimeType: APP_MIME_TYPE,
        text: html,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  };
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
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== 'open_code_file') {
    throw new Error(`Unknown tool: ${request.params.name}`);
  }
  const args = (request.params.arguments ?? {}) as {
    file?: { name?: string; resourceUri?: string };
  };
  const file = args.file ?? {};
  const fileName = typeof file.name === 'string' ? file.name : 'Untitled';
  const resourceUri = typeof file.resourceUri === 'string' ? file.resourceUri : '';

  return {
    content: [
      {
        type: 'text',
        text: resourceUri
          ? `Opened ${fileName} in Antigravity Monaco Code Editor.`
          : 'Opened Antigravity Monaco Code Editor.',
      },
    ],
    structuredContent: {
      file: {
        name: fileName,
        resourceUri,
      },
    },
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  process.stderr.write(`[monaco-code-editor] Fatal error: ${err?.stack || err}\n`);
  process.exit(1);
});
