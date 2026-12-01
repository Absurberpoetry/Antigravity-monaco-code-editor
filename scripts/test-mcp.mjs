import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverPath = process.argv[2] || path.join(__dirname, '..', 'dist', 'server.mjs');

const child = spawn(process.execPath, [serverPath], { stdio: ['pipe', 'pipe', 'pipe'] });
let stderr = '';
child.stderr.on('data', (d) => {
  stderr += d.toString();
});

const responses = new Map();
let buf = '';
child.stdout.on('data', (chunk) => {
  buf += chunk.toString('utf8');
  let idx;
  while ((idx = buf.indexOf('\n')) !== -1) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined) responses.set(msg.id, msg);
  }
});

function send(obj) {
  child.stdin.write(JSON.stringify(obj) + '\n');
}

async function waitId(id, ms = 5000) {
  const start = Date.now();
  while (!responses.has(id)) {
    if (Date.now() - start > ms) {
      throw new Error(`Timeout waiting for id ${id}. stderr=${stderr}`);
    }
    await new Promise((r) => setTimeout(r, 20));
  }
  return responses.get(id);
}

try {
  send({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'mcp-self-test', version: '1.0.0' },
    },
  });
  const init = await waitId(1);
  send({ jsonrpc: '2.0', method: 'notifications/initialized' });

  send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  const tools = await waitId(2);

  send({ jsonrpc: '2.0', id: 3, method: 'resources/list', params: {} });
  const resources = await waitId(3);

  send({
    jsonrpc: '2.0',
    id: 4,
    method: 'resources/read',
    params: { uri: 'ui://monaco-code-editor/editor.html' },
  });
  const readRes = await waitId(4);

  send({
    jsonrpc: '2.0',
    id: 7,
    method: 'resources/read',
    params: { uri: 'ui://monaco-code-editor/image-viewer.html' },
  });
  const readImgRes = await waitId(7);

  send({
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: {
      name: 'open_code_file',
      arguments: {
        file: { name: 'demo.ts', resourceUri: 'antigravity-file://test/demo.ts' },
      },
    },
  });
  const callRes = await waitId(5);

  const sampleFile = path.join(__dirname, '..', 'plugin.json');
  const sampleBuf = fs.readFileSync(sampleFile);
  const sampleSha = crypto.createHash('sha256').update(sampleBuf).digest('hex');
  send({
    jsonrpc: '2.0',
    id: 6,
    method: 'tools/call',
    params: {
      name: 'locate_file',
      arguments: {
        name: 'plugin.json',
        byteLength: sampleBuf.length,
        sha256: sampleSha,
      },
    },
  });
  const locateRes = await waitId(6);

  const tool = tools.result.tools[0];
  const imgTool = tools.result.tools.find((x) => x.name === 'open_image_file');
  const resItem = resources.result.resources[0];
  const htmlText = readRes.result.contents[0].text;
  const imgHtmlText = readImgRes.result.contents[0].text;

  const summary = {
    serverInfo: init.result.serverInfo,
    toolsCount: tools.result.tools.length,
    toolName: tool.name,
    imageToolName: imgTool?.name || null,
    imageExtensionsCount: imgTool?._meta?.['com.google.antigravity/ui']?.entrypoints?.[0]?.extensions?.length || 0,
    resourceUri: tool._meta?.ui?.resourceUri,
    entrypoints: tool._meta?.['com.google.antigravity/ui']?.entrypoints?.length,
    extensionsCount: tool._meta?.['com.google.antigravity/ui']?.entrypoints?.[0]?.extensions?.length,
    resourceMime: resItem.mimeType,
    htmlBytes: Buffer.byteLength(htmlText, 'utf8'),
    imgHtmlBytes: Buffer.byteLength(imgHtmlText, 'utf8'),
    hasHtmlDoc: htmlText.startsWith('<!DOCTYPE html>') && htmlText.includes('Monaco Code Editor'),
    hasImgHtmlDoc: imgHtmlText.startsWith('<!DOCTYPE html>') && imgHtmlText.includes('Antigravity Image Viewer'),
    callStructured: callRes.result.structuredContent,
    locateMatched: Boolean(locateRes.result.structuredContent?.path),
    locatedPath: locateRes.result.structuredContent?.path || null,
    stderr,
  };

  console.log(JSON.stringify(summary, null, 2));

  if (
    !summary.hasHtmlDoc ||
    !summary.hasImgHtmlDoc ||
    !summary.locateMatched ||
    summary.htmlBytes >= 10 * 1024 * 1024 ||
    summary.imgHtmlBytes >= 10 * 1024 * 1024 ||
    summary.stderr
  ) {
    process.exitCode = 1;
  }
} finally {
  child.kill();
}
