# Esha Bot

Advanced Telegram bot made by **SIFAT**, with a built-in web dashboard (iOS-style frosted UI) for managing bots, tokens, commands and runtime health.

## Features

- 44 commands across games, economy, utility, media and admin groups
- Multi-bot support: several Telegram tokens can run in one process
- Web dashboard on port `3000`: fleet status, command deck with search and category filters, event log, token management
- Economy system with balances, daily rewards, transfers, betting and robbing
- Games: roulette, coinflip, high-low, rock-paper-scissors, tic-tac-toe (unbeatable AI), trivia, slot
- Utility: calculator, weather, dictionary, lyrics, GitHub info, QR codes, emoji mix, screenshot, Pinterest, downloaders
- SQLite storage under `data/`, event handlers in `bot-cmds/events/`

## Requirements

- Node.js 20 or newer
- A Telegram bot token from [@BotFather](https://t.me/BotFather)
- Optional: Docker (a `Dockerfile` and `docker-entrypoint.sh` are included)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure `settings.json`:
   - `bots` — one or more bot entries with their `token`
   - `prefix` — default command prefix (for example `.`)
   - `dashboardPass` — password for the dashboard token panel
   - `developer` / `admin` / `vip` — user IDs with elevated access

3. Start the bot:

   ```bash
   npm start
   ```

4. Open the dashboard at `http://localhost:3000` (the bot serves it; port comes from `PORT`).

## Commands

| Group | Commands |
| --- | --- |
| General | `start` `help` `prefix` `cmd` `status` `uid` `dashboard` |
| Economy | `daily` `pay` `work` `mine` `rob` `bet` `slot` `coinflip` |
| Games | `roulette` `highlow` `rps` `tictactoe` `trivia` |
| Utility | `calc` `weather` `define` `lyrics` `github` `qr` `emojimix` `ship` |
| Media | `alldl` `screenshot` `pinterest` `xncdi` `up` |
| Admin | `admin` `dev` `devonly` `edit` `eval` `shell` `mute` `unmute` `noprefix` `pin` `vip` |

Every command module exports `meta` (name, aliases, description, category, access) and `onStart`, and is loaded automatically from `bot-cmds/commands/`.

## Project structure

```
index.js              entry point, restarts the bot process
core/main.js          bot login and startup
core/webview.js       Express dashboard server on 0.0.0.0:3000
core/listen.js        command listener and router
core/runtime/         storage, access control, settings, handlers
core/dashboard/       dashboard HTML, CSS and client JS
bot-cmds/commands/    one file per command
bot-cmds/events/      Telegram event handlers
settings.json         bot configuration (keep tokens private)
data/                 runtime SQLite database (created on first start)
```

## Dashboard

- Fleet status: bots online, command count, uptime, runtime health
- Command deck: all commands with search, category filter and access badges
- Tokens: locked behind `dashboardPass`; add or remove bot tokens
- Follows the system light/dark theme and works from phone to desktop

## Docker

```bash
docker build -t esha-bot .
docker run -p 3000:3000 --env-file .env esha-bot
```

## Notes

- Never commit real bot tokens or `settings.json` secrets to a public repository.
- `data/bot.sqlite` holds balances and state; back it up before upgrading.
- Author: **SIFAT**
