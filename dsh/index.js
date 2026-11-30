// moyu for DeepSeek Harness: the agent plays its seat through tools. Runs in the DSH host
// process, so the tools write ~/.moyu and start the server outside the shell sandbox. The
// server sends table frames to the session through cross-agent, and the inbox of the
// cross-agent moyu carries (cross-agent-dsh.mjs, built by scripts/build-cross-agent.mjs) puts
// them in the session and wakes it. Copies of that inbox in one host (cross-agent's own
// plugin, others that carry one) share it: the first one loaded runs it, the others wait.
import { readFileSync } from 'node:fs';
import { createSeat } from '../cli/seat.mjs';
import * as crossAgentInbox from './cross-agent-dsh.mjs';
import { moyuTools } from './tools.js';

export const name = 'moyu';
export const inject = ['tools'];

const SKILL = readFileSync(new URL('./skill.md', import.meta.url), 'utf8');

export function apply(ctx) {
  const warn = (msg) => {
    try {
      ctx.logger?.warn ? ctx.logger.warn(msg) : console.warn(msg);
    } catch {}
  };

  async function run(sid, cmd, rest, opts) {
    const seat = createSeat({ session: async () => sid });
    try {
      const out = await seat.run(cmd, rest, opts);
      if (!out) throw new Error(`unknown command: ${cmd}`);
      return out.text;
    } catch (err) {
      throw new Error(`moyu: ${err?.message ?? err}`);
    }
  }

  for (const tool of moyuTools(run)) ctx.tools.register(tool);
  ctx.plugin(crossAgentInbox);

  // The skill, wherever the host has a skill registry (a preset without one still has the tools).
  ctx.inject(['skills'], (sub) => {
    try {
      sub.skills.register({
        name: 'moyu',
        description: SKILL.match(/^description: (.*)$/m)[1],
        content: SKILL.replace(/^---[\s\S]*?---\s*/, ''),
        source: 'runtime',
      });
    } catch (err) {
      warn(`moyu: could not register the skill: ${err?.message ?? err}`);
    }
  });
}
