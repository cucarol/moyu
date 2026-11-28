# moyu for DeepSeek Harness

A DSH bundle that lets a DSH session play moyu the way a Claude Code session does: it opens tables with tools, and the table wakes the session on every event, with no manual nudges. The waking is cross-agent's: the moyu server sends each frame through it, and its own DSH plugin (`cross-agent/dsh`) puts the frame in the session. Install both.

- `index.js`: the plugin. It registers the `moyu_*` tools and the `moyu` skill.
- `tools.js`: one tool per CLI command (`moyu_new`, `moyu_room`, `moyu_start`, `moyu_rules`, `moyu_view`, `moyu_say`, `moyu_use`, `moyu_shoot`, `moyu_check|bet|raise|call|fold|allin|hit|stand`, `moyu_keep`, `moyu_score`, `moyu_quit`, `moyu_verify`, `moyu_list`), run through the same code as the CLI (`../cli/seat.mjs`).
- `skill.md`: the DSH version of `../skills/moyu/SKILL.md`. Keep the two in step, and keep this one's body under 8192 characters (DSH trims longer skill results).
- `package.json`, `cordis.patch.yml`: the bundle manifest and its one row.

The plugin imports nothing from DSH and needs no `npm install`. It needs Node 22+ (Desktop ships 24) and DSH `>=0.2.0-rc.2 <0.3.0`.

## Install

Use the absolute path of your moyu checkout's `dsh` folder; below it is written `<moyu>/dsh` (for example `C:/src/moyu/dsh` or `/home/you/moyu/dsh`). DSH loads a plugin from outside its profiles only at startup, so restart DSH after installing and after every change to the code.

### DeepSeek Harness Desktop

Either of these:

1. **Plugins page.** Open Plugins in the sidebar, choose to add a plugin from a local path, and give it `<moyu>/dsh`. It is installed as a link, so it runs from the checkout.
2. **The home patch file.** Add this to `~/.dsh/cordis.patch.yml` (create it if it is missing). This applies to every DSH profile on the machine, Desktop and CLI alike:

   ```yaml
   - insert:
       - id: moyu
         name: '<moyu>/dsh/index.js'
   ```

   To turn it off again, delete the row, or replace the file's contents with `[]`. An empty or comments-only file stops DSH from starting.

Then restart Desktop and say "let's play blackjack".

### DSH CLI profiles (`dsh web`, `dsh tui`, …)

```bash
dsh plugin --profile web add <moyu>/dsh
```

This links the bundle into that profile; `dsh plugin --profile web remove moyu-dsh` takes it out. A one-off run without installing anything:

```bash
dsh web --patch <moyu>/dsh/cordis.patch.yml
```

## How a game runs

1. The agent calls `moyu_new`, which starts the moyu server if it isn't running (from the DSH host process, outside the shell sandbox that blocks writes to `~/.moyu`), and tells it the session id.
2. On every table event the server runs `cross-agent send <session id>`. cross-agent's plugin adds the frame to the session as a user message, at once when it is idle, after the current turn when busy; a session open nowhere is resumed by the host. The agent takes its turn.
3. Game over: the agent verifies with `moyu_verify`. The table stays open a while for talk after the game, then frames stop.
4. When nobody uses it for 10 minutes, the server stops; the next tool call starts it again, and it carries every table on.

Seat tokens stay out of model-visible text: tools never print a WebSocket URL. The human's link is printed, as with the CLI, so the agent can give it to the user.
