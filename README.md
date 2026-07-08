# PLINK — bunker laser range

A walkable neon arena where you tag glowing targets with a laser blaster.
Score-attack for now (60s, combos); grows toward a full bot-arena laser-tag match.

Non-violent by design — you're in a laser-tag range, tagging light targets.

## Run it

No build step. From the repo root:

```sh
python3 -m http.server 8000
# or: npx serve .
```

Open the printed URL. Click to start / lock the mouse.

**Controls:** WASD move · mouse aim · CLICK fire · ESC release mouse

## Layout

```
├── index.html        # HUD (score/time/combo), start screen, import map
├── src/
│   ├── main.js       # arena, movement, shooting, targets, scoring loop
│   ├── targets.js    # glowing target (placeholder — restyle later)
│   └── audio.js      # procedural laser / plink / arena sound
├── vendor/           # three.js + loaders, vendored (offline-ready)
└── assets/           # drop gun.glb / hands.glb here
```

## Status: placeholder art

Everything is stand-in until art direction lands:
- **Arena** — dark neon box with pillars; will be restyled to the chosen look
- **Targets** — glowing rings; will become styled targets (or bots)
- **Blaster** — a simple stand-in gun; **swaps for your gun + hands model**

The gameplay (walk, aim, fire, forgiving hit detection, combo scoring, timer)
is real and tuned from here.
