#!/usr/bin/env node
// The agent's seat at a moyu table. Each command prints what happened and what is
// asked of it next; table events between commands come to this session through
// cross-agent (server/courier.mjs). The commands themselves live in cli/seat.mjs, shared
// with the DSH plugin.
import { createSeat } from './seat.mjs';
import { self } from '../server/courier.mjs';

const USAGE = `moyu start roulette|blackjack|yacht [--rules bo3|short] [--room <id>] [--replace: end the game that is on]
  Starts a game in your room, and opens the room first when there is none (then --scene and --name apply).
  --rules is roulette's: bo3 (default) is best of three rounds, short is one round played like round 3 (4 额度, 断线 at 1).
moyu room [--scene raft|machine] [--name AgentName] [--new]: open your room (or reopen the last) with no game on
moyu say "<text>" --room <id> | moyu view --room <id>
moyu view [--table <id>]
moyu rules roulette|blackjack|yacht: the game's rules and how to play it, before your first move
roulette:  moyu use <item> | --slot <n> [--pick <their item>] | moyu shoot me | moyu shoot you  [--table <id>] [--say "..."]
blackjack: moyu check | bet | raise | call | fold | allin | hit | stand  [--table <id>] [--say "..."]
yacht:     moyu keep [positions 1-5] | moyu score <category>     [--table <id>] [--say "..."]
moyu say "<text>" [--table <id>]
moyu next [--table <id> | --room <id>] [--wait <seconds, 90>]: only when no session gets your frames: wait for the next one
moyu quit [--table <id>] [--say "..."]
moyu verify [--table <id>]
Moves and say also take --mood happy|smug|flat|angry|wide|sad|squint|shut|sleep: how your avatar looks.
moyu list

Every game is played in a room. --table defaults to the last table played
(~/.moyu/last); --room to the last room opened (~/.moyu/last-room).`;

function parse(argv) {
  const args = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    // A flag with no value after it (--new) is just set.
    if (argv[i].startsWith('--')) opts[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i];
    else args.push(argv[i]);
  }
  return { args, opts };
}

const seat = createSeat({ session: self });
const { args: [cmd, ...rest], opts } = parse(process.argv.slice(2));

try {
  const out = await seat.run(cmd, rest, opts);
  console.log(out ? out.text : USAGE);
  if (out?.failed) process.exitCode = 1;
} catch (err) {
  console.error(`moyu: ${err.message}`);
  process.exitCode = 1;
}
