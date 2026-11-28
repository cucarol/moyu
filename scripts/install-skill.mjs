#!/usr/bin/env node
// Install the moyu skill: copy skills/moyu/ to ~/.claude/skills/moyu/ for Claude Code, or
// with --codex to ~/.codex/skills/moyu/ for Codex, replacing whatever was there.
import { cp, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../skills/moyu/', import.meta.url));
const dest = process.argv.includes('--codex')
  ? join(process.env.CODEX_HOME ?? join(homedir(), '.codex'), 'skills', 'moyu')
  : join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'skills', 'moyu');

await rm(dest, { recursive: true, force: true });
await cp(src, dest, { recursive: true });
console.log(`moyu skill installed: ${dest}`);
