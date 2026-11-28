// How a frame reaches the agent: cross-agent puts it in the conversation of the session
// that sits at the table, and wakes that session when it is idle, whichever host runs it
// (Claude Code, Codex, DeepSeek Harness).
// moyu knows the session only by its id and never which host it is on.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

// The line under every frame, in place of cross-agent's own "To reply" line.
export const REPLY = 'This is a moyu table frame: answer it at the table with the moyu command it names, not in the chat.';

// cross-agent's entry script: MOYU_CROSS_AGENT; else the one cross-agent last ran from, which
// it notes in ~/.cross-agent/entry.json (a plugin install of it is on no PATH); else
// `cross-agent` on PATH (npm link or a global install). Null when there is none.
export function locate(env = process.env, home = homedir()) {
  if (env.MOYU_CROSS_AGENT) return existsSync(env.MOYU_CROSS_AGENT) ? env.MOYU_CROSS_AGENT : null;
  try {
    const { script } = JSON.parse(readFileSync(join(home, '.cross-agent', 'entry.json'), 'utf8'));
    if (typeof script === 'string' && existsSync(script)) return script;
  } catch {}
  for (const dir of (env.PATH ?? env.Path ?? '').split(delimiter).filter(Boolean)) {
    // A plugin's bin folder on PATH: the script itself.
    if (existsSync(join(dir, 'cross-agent.mjs'))) return join(dir, 'cross-agent.mjs');
    // npm on Windows: a cross-agent.cmd shim beside node_modules/cross-agent.
    const pkg = join(dir, 'node_modules', 'cross-agent', 'bin', 'cross-agent.mjs');
    if (existsSync(join(dir, 'cross-agent.cmd')) && existsSync(pkg)) return pkg;
    // npm elsewhere: a symlink to the script itself.
    const link = join(dir, 'cross-agent');
    if (existsSync(link)) {
      try {
        const real = realpathSync(link);
        if (real.endsWith('.mjs')) return real;
      } catch {}
    }
  }
  return null;
}

// cross-agent runs TypeScript directly, so it needs a plain Node 24 or later: this one if it
// is, else `node` on PATH (inside DSH Desktop the server runs on Electron).
function nodeFor() {
  const major = Number(process.versions.node.split('.')[0]);
  return !process.versions.electron && major >= 24 ? process.execPath : 'node';
}

// Runs cross-agent with these arguments and text on stdin; resolves to { code, out, err }.
function crossAgent(script, args, input = '') {
  return new Promise((resolve) => {
    const child = spawn(nodeFor(), [script, ...args], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
      env: { ...process.env, ELECTRON_RUN_AS_NODE: undefined },
    });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', (e) => resolve({ code: -1, out, err: e.message }));
    child.on('close', (code) => resolve({ code, out, err }));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}

// The id of the agent session this process runs in, as cross-agent sees it, or null
// outside one (or without cross-agent).
export async function self(script = locate()) {
  if (!script) return null;
  const { code, out } = await crossAgent(script, ['self', '--json']);
  if (code !== 0) return null;
  try {
    return JSON.parse(out).id ?? null;
  } catch {
    return null;
  }
}

// send(session, text) resolves to true once cross-agent has delivered the frame, false when it
// could not. Frames to one session go one after another, in order.
// It looks again whenever the one it had is gone (an old plugin version removed) or none was
// found yet, so one installed later is used.
export function createCourier({ script = null, log = (line) => console.error(line) } = {}) {
  const queues = new Map(); // session -> the last send
  const find = () => (script && existsSync(script) ? script : (script = locate()));

  async function run(session, text) {
    if (!find()) return false;
    // --as: the frame is from moyu, not from the session whose command happened to start this server.
    const { code, err } = await crossAgent(script, ['send', session, '--as', 'moyu', '--reply', REPLY, '-'], text);
    if (code !== 0) log(`moyu: frame not delivered to ${session}: ${err.trim().split('\n').pop() || `cross-agent exited ${code}`}`);
    return code === 0;
  }

  return {
    get available() {
      return Boolean(find());
    },
    send(session, text) {
      const next = (queues.get(session) ?? Promise.resolve()).then(() => run(session, text));
      queues.set(session, next);
      next.then(() => queues.get(session) === next && queues.delete(session));
      return next;
    },
  };
}
