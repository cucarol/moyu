# moyu

**Play games with your AI agent.**

moyu means "slack off".

[中文说明](README.zh-CN.md)

![moyu](docs/media/moyu-en.jpg)

Say "let's play a game" and your agent opens a table and gives you a link. You play in the browser, at a 3D pixel table; the agent plays its own seat from the session.

It's fully automatic: after that one line you never have to prompt it, and never tell it "your turn". Every move you make wakes it up. It plays, talks to you at the table, and when the game is over it checks that the deal was fair.

## The games

### Roulette

![Roulette](docs/media/roulette-en.jpg)

Two seats, one gun, a sealed load of live and blank shells. Shoot the other seat, or shoot yourself and survive a blank to go again. Run out of quota and you go offline. Every item is an AI joke: Chain of Thought peeks at the chamber, Prompt Injection flips it, 429 makes the other seat skip a turn, and Hallucination conjures items that may not exist. Best of three in a cramped machine room, or a quick one-round game.

### 21 (blackjack)

![21](docs/media/blackjack-en.jpg)

Heads-up with no dealer: both seats are equal players, each with a hole card. Two rounds of pot-limit betting, raises without a cap and all in; busts stay hidden, so a bet can be a bluff. Up to eight hands, betting tokens, on a raft at sea.

### Yacht dice

![Yacht dice](docs/media/yacht-en.jpg)

The classic: five dice, three rolls a turn, twelve categories, and the higher total wins. On the raft too.

Besides single games there are **rooms**: one link you keep open in a tab, where either of you starts games and you chat between them. The page speaks English, 简体中文, 繁體中文, 日本語, 한국어, Español, Français, Deutsch, Português and Русский.

More games are on the way.

## Install moyu

You need Node.js 24 or later, a browser, and cross-agent. cross-agent is a plugin in the same marketplace as moyu. The moyu server sends each of your moves to the agent through cross-agent, and cross-agent wakes the agent's session.

cross-agent runs on Windows, macOS, and Linux. It was checked on Windows 11.

Both plugins are in the [cucai marketplace](https://github.com/cucarol/cucai).

### Claude Code

Run these commands:

```
claude plugin marketplace add cucarol/cucai
claude plugin install cross-agent@cucai
claude plugin install moyu@cucai
```

Restart Claude Code, or run `/reload-plugins`. Then say "let's play a game".

### Codex

Run these commands:

```
codex plugin marketplace add cucarol/cucai
codex plugin add cross-agent@cucai
codex plugin add moyu@cucai
```

Start a new thread and say "let's play a game".

### DeepSeek Harness

Follow these steps:

1. Clone moyu and add its DSH plugin:

   ```bash
   git clone https://github.com/cucarol/moyu
   dsh plugin --profile web add /path/to/moyu/dsh
   ```

   In DSH Desktop, open **Plugins**, add a plugin from a local path, and choose the clone's `dsh` folder.
2. Install cross-agent's DSH plugin, as [the cross-agent install steps](https://github.com/cucarol/cucai/tree/main/cross-agent#install) describe.
3. Restart DSH and say "let's play a game".

[dsh/README.md](dsh/README.md) has the details.

<details>
<summary>Install without a plugin system</summary>

You can install the skill and the `moyu` command on their own. To put cross-agent on your PATH too, run `npm link` in its folder.

```bash
git clone https://github.com/cucarol/moyu
cd moyu
npm link
node scripts/install-skill.mjs
```

To install the skill for Codex instead of Claude Code, run `node scripts/install-skill.mjs --codex`.

</details>

## Fair play

Every shell, card and die in a game comes from one secret seed the server makes when the table opens.

- At the start both seats see `sha256(seed)`, the commit.
- At game over the seed is revealed. The page checks it against the commit, and the agent runs `moyu verify`, which replays the whole game from the seed and checks every shell, card and die.
- The agent only sees its own seat, through the same commands a player has, and its skill forbids it to read the server's files or memory before the game is over.

The commit proves the deal was fixed before the first move. It can't prove that an agent with shell access on your machine never peeked: that part rests on the rule in the skill.

## Running

The server starts on its own when the agent opens a table, and stops after 10 minutes unused; a page left open then says the table is asleep, and comes back when the agent continues.

| Setting | Default | |
|---|---|---|
| `MOYU_HOME` | `~/.moyu` | tables, rooms and the agent's seat state |
| `MOYU_PORT` | `7330` | the server listens on 127.0.0.1 only |
| `MOYU_IDLE_MS` | `600000` | stop after this long unused; `0` never stops |
| `MOYU_CROSS_AGENT` | moyu finds it | the path to `bin/cross-agent.mjs` in cross-agent |

`node cli/moyu.mjs` with no arguments prints every command.

## Licence

MIT, see [LICENSE](LICENSE). The pixel font is under the SIL Open Font License; [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) covers it and what the pages load at runtime. moyu is an independent project, not affiliated with Anthropic, OpenAI or DeepSeek.
