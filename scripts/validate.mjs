import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];

const manifestPath = path.join(root, 'plugin.json');
if (!fs.existsSync(manifestPath)) {
  errors.push('Missing plugin.json');
} else {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(manifest.name || '')) {
    errors.push('plugin.json "name" must be lowercase kebab-case');
  }
  if (/^(antigravity|gemini|claude|cursor)\b/i.test(manifest.name || '')) {
    errors.push('plugin.json "name" must not start with Antigravity/Gemini/Claude/Cursor');
  }
  if (!manifest.displayName) {
    errors.push('Missing "displayName" (required for Marketplace)');
  } else if (/^(antigravity|gemini|claude|cursor)\b/i.test(manifest.displayName)) {
    warnings.push('Marketplace note: official Antigravity Marketplace review discourages leading "Antigravity" in displayName (fine for GitHub/local installs)');
  }
  if (!manifest.description) {
    errors.push('Missing "description"');
  } else if (manifest.description.length > 200) {
    warnings.push(`Description is ${manifest.description.length} chars (120-160 recommended)`);
  }
  if (!/^\d+\.\d+\.\d+/.test(manifest.version || '')) {
    errors.push('plugin.json "version" should follow semver (e.g. 1.0.0)');
  }
  if (!manifest.logo || !fs.existsSync(path.join(root, manifest.logo))) {
    errors.push('Bundled "logo" asset is missing');
  }
  if (!Array.isArray(manifest.suggestedPrompts) || manifest.suggestedPrompts.length === 0) {
    warnings.push('No "suggestedPrompts" declared');
  } else if (manifest.suggestedPrompts.length > 3) {
    warnings.push('More than 3 "suggestedPrompts" (extra prompts are ignored in UI)');
  }
  if (!manifest.author) {
    warnings.push('Optional before GitHub upload: add "author" and "repository" in plugin.json before Marketplace submission');
  }
}

if (!fs.existsSync(path.join(root, 'README.md'))) {
  errors.push('Missing README.md (used as Marketplace pre-install description)');
}

const mcpPath = path.join(root, 'mcp_config.json');
if (!fs.existsSync(mcpPath)) {
  errors.push('Missing mcp_config.json');
} else {
  const mcp = JSON.parse(fs.readFileSync(mcpPath, 'utf8'));
  if (!mcp.mcpServers?.editor?.command) {
    errors.push('mcp_config.json missing mcpServers.editor.command');
  }
}

const serverPath = path.join(root, 'dist', 'server.mjs');
const htmlPath = path.join(root, 'dist', 'editor.html');
if (!fs.existsSync(serverPath)) errors.push('Missing dist/server.mjs (run npm run build)');
if (!fs.existsSync(htmlPath)) {
  errors.push('Missing dist/editor.html (run npm run build)');
} else {
  const bytes = fs.statSync(htmlPath).size;
  if (bytes >= 10 * 1024 * 1024) {
    errors.push(`dist/editor.html exceeds 10 MiB limit (${bytes} bytes)`);
  }
}

console.log(
  JSON.stringify(
    {
      valid: errors.length === 0,
      errors,
      warnings,
      serverKiB: fs.existsSync(serverPath) ? +(fs.statSync(serverPath).size / 1024).toFixed(1) : 0,
      htmlMiB: fs.existsSync(htmlPath) ? +(fs.statSync(htmlPath).size / 1048576).toFixed(2) : 0,
    },
    null,
    2,
  ),
);

if (errors.length > 0) process.exit(1);
