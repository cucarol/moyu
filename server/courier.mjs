// How a frame reaches the agent: cross-agent puts it in the conversation of the session
// that sits at the table, and wakes that session when it is idle, whichever host runs it
// (Claude Code, Codex, DeepSeek Harness).
// moyu knows the session only by its id and never which host it is on.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// The line under every frame, in place of cross-agent's own "To reply" line.
export const REPLY = 'This is a moyu table frame: answer it at the table with the moyu command it names, then end your turn. Write nothing about the game in the chat.';

// moyu carries its own cross-agent, built into server/cross-agent.mjs by
// scripts/build-cross-agent.mjs, so installing moyu is enough. MOYU_CROSS_AGENT names another
// script (the tests' fake).
export function locate(env = process.env) {
  return env.MOYU_CROSS_AGENT || fileURLToPath(new URL('./cross-agent.mjs', import.meta.url));
}

// Runs cross-agent with this Node, with these arguments and text on stdin; resolves to
// { code, out, err }. Inside DSH Desktop the server runs on Electron, whose executable runs a
// script as Node only when told to.
function crossAgent(script, args, input = '') {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [script, ...args], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
      env: process.versions.electron ? { ...process.env, ELECTRON_RUN_AS_NODE: '1' } : process.env,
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

// The id of the agent session this process runs in, as cross-agent sees it, or null outside one.
export async function self(script = locate()) {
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
export function createCourier({ script = locate(), log = (line) => console.error(line) } = {}) {
  const queues = new Map(); // session -> the last send

  async function run(session, text) {
    // --as: the frame is from moyu, not from the session whose command happened to start this server.
    const { code, err } = await crossAgent(script, ['send', session, '--as', 'moyu', '--reply', REPLY, '-'], text);
    if (code !== 0) log(`moyu: frame not delivered to ${session}: ${err.trim().split('\n').pop() || `cross-agent exited ${code}`}`);
    return code === 0;
  }

  return {
    send(session, text) {
      const next = (queues.get(session) ?? Promise.resolve()).then(() => run(session, text));
      queues.set(session, next);
      next.then(() => queues.get(session) === next && queues.delete(session));
      return next;
    },
  };
}
