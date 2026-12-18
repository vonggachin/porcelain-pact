# PORCELAIN PACT — 青花契约

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/vonggachin/porcelain-pact/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/vonggachin/porcelain-pact/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original card game for the make.fun "Make the best card game"
bounty. You are a porcelain kiln-master duelling three rival kiln-masters
in blue-and-white and vermillion.

## How it plays

- Four suits told apart by colour **and** shape: ● Cobalt 瓷, ◆ Vermillion 朱,
  ▲ Ink 墨, ■ Gold 金. Eighteen original cards, a 36-card deck.
- Energy refills each round; the rival's next move is always telegraphed as
  an intent you can counter (shield the Strike, freeze the Dragon Breath).
- Play two cards of a suit in one round to stamp a Seal 印; three Seals fire
  the Pact burst. Burn, poison, freeze, shield, draw and heal all interact.
- Win a duel, draft 1 of 3 cards, face the next rival. Difficulty select,
  help overlay, synthesized WebAudio sounds, keyboard (1–7, E, H, M) + mouse.

## Run it

Static files, no build step, no network: serve `game/` with any static
server and open `index.html` in desktop Chrome.

Hand-in program (Node 22): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` and `screenshots/` to the output and writes `dossier.json`.

Source layout: `game/src/cards.js` (library), `state.js` (rules),
`ai.js` (telegraphed rival), `render.js` (table), `audio.js` (synth),
`input.js` (keys/mouse), `main.js` (turn flow), `game/styles.css` (porcelain look).

MIT licensed.
