// One fresh, isolated run: empty folder, no tools, no memory, no project notes, no saved session.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function findClaude() {
  if (process.env.CLAUDE_EXE) return process.env.CLAUDE_EXE;
  const name = process.platform === 'win32' ? 'claude.exe' : 'claude';
  for (const d of (process.env.PATH || '').split(path.delimiter)) if (d && fs.existsSync(path.join(d, name))) return path.join(d, name);
  const ext = path.join(os.homedir(), '.vscode', 'extensions');
  const found = (fs.existsSync(ext) ? fs.readdirSync(ext) : []).filter(d => d.startsWith('anthropic.claude-code-')).map(d => path.join(ext, d, 'resources', 'native-binary', name)).filter(p => fs.existsSync(p));
  found.sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs);
  if (!found.length) throw new Error('Claude Code was not found. Set CLAUDE_EXE to its full path.');
  return found.at(-1);
}

export class Stop extends Error {}

export async function ask({ model, effort, system, prompt, schema }) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'run-')), env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^CLAUDE/i.test(k)));
  const args = ['-p', '--model', model, '--effort', effort, '--output-format', 'json', '--json-schema', JSON.stringify(schema), '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--system-prompt', system];
  try {
    const { out, err } = await new Promise((resolve, reject) => {
      const p = spawn(findClaude(), args, { cwd, env, windowsHide: true }); let out = '', err = '';
      const t = setTimeout(() => p.kill(), 240000);
      p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d); p.on('error', reject);
      p.on('close', () => { clearTimeout(t); resolve({ out, err }); }); p.stdin.end(prompt);
    });
    let j; try { j = JSON.parse(out); } catch { throw new Error('no usable reply: ' + (err || out).slice(0, 200)); }
    if (j.is_error && /limit|credit|log ?in|authenticat|overloaded/i.test(String(j.result))) throw new Stop(String(j.result).slice(0, 300));
    if (j.is_error || !j.structured_output) throw new Error('no usable reply: ' + String(j.result).slice(0, 200));
    const models = Object.keys(j.modelUsage || {}); if (models.length !== 1 || !models[0].startsWith(model)) throw new Stop(`expected ${model}, got ${models.join(' and ') || 'no model name'}`);
    return { data: j.structured_output, model: models[0] };
  } finally { fs.rmSync(cwd, { recursive: true, force: true }); }
}
