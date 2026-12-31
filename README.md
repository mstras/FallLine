# Fall Line

A self-hosted downhill ski game for the browser, in the spirit of the arcade
ski games that came with 90s PCs. All code and artwork are original.

- **Night Shift**: endless. At 1,500 m the Groomer comes on shift and hunts you. Outrun it for 900 m and it gives up, then returns faster.
- **Slalom**: 30 gates on a fixed course. Each miss adds 5 seconds.
- **Super G**: faster, with wide gates and six huge kickers. Every 50 m you fly takes a second off your time.
- **Park**: 60 seconds of ramps and spins.

![The Groomer chasing the skier at night](docs/chase.png)

| Super G | Slalom |
|---|---|
| ![Super G](docs/superg.png) | ![Slalom](docs/slalom.png) |

Pick a speed for any of them: **Leisurely** (slowed way down), **Sporty** or **Hard**.

It works on phones and desktops, and keeps a top-10 leaderboard for each run at each speed.

## Run it

    cp .env.example .env
    docker compose up -d

This pulls `ghcr.io/mstras/fallline`. To build it yourself, use `docker compose up -d --build`.

Open `http://your-server:8238`. Scores are kept in `./data/scores.json`.

| Setting | Default | What it does |
|---|---|---|
| `FALLLINE_PORT` | `8238` | Port on the host |
| `FALLLINE_PASSWORD` | empty | One shared password. Set it if the game is on the internet |
| `FALLLINE_DATA` | `./data` | Where scores are kept |
| `PUID`, `PGID` | `1000` | Who owns the data folder |

## Controls

On a phone, one thumb does everything, anywhere on the snow.

| | Phone | Mouse | Keyboard |
|---|---|---|---|
| Steer | Drag left or right | Move left or right | Left and Right, or A and D |
| Jump | Flick up, or tap | Click | Up, W or Space |
| Tuck for speed | Pull down and hold | Hold the button | Hold Down, S, Shift or F |
| Spin off a ramp | Drag and hold to one side | Move to one side | Hold Left or Right |
| Pause | Pause button | Pause button | P or Esc |

In Super G, jump right at the lip, then tuck in the air to glide further.

If steering feels too sharp or too slow, choose Calm, Normal or Quick under Controls or Pause.

Tucking uses the yellow bar. Cocoa, tricks and near misses refill it.

## Good to know

- Scores are reported by the player's browser, so someone determined could fake one. To remove a score, stop the container, edit `scores.json`, and start it again.
- There are no dependencies and nothing loads from outside your server.
- `npm test` runs the tests (Node 20 or later).
- `public/sim.js` holds the rules, `public/draw.js` the artwork, `server/index.js` the server.

MIT license. The fonts, Bowlby One and Figtree, are under the SIL Open Font License (see `public/fonts`).
