# Gobble Dash — The Great Turkey Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Urdemonlord/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Urdemonlord/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A Thanksgiving escape runner, made for the
[make.fun "Make the best turkey escape game" bounty](https://make.fun/bounty/turkey-run-game-01).
Tom the turkey has 4 minutes before dinner: sprint 3000 m from the barnyard
through the cornfield, the pumpkin patch and the kitchen garden to the Freedom
Woods, jumping hay bales, fences, rolling pumpkins and Buster the farm dog,
sliding under the carving knife, leaping the glowing oven, and staying ahead
of Farmer Jed the whole way.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). No network request, no build step.

- **SPACE / Up / click**: jump, press twice to flap (double jump)
- **Down / S**: slide under the carving knife
- **P**: pause, **R**: restart, **M**: sound on/off, **Enter**: start

HUD shows score, distance, lives, dinner countdown, best score and the
farmer gap. The side panel is live: escape-plan objectives, speed, combo,
corn, near misses, shield, stumbles, Farmer Jed's mood and gap, Buster's
state, a hazard and pickup legend, and an event log.

## Systems

- **5 zones**: Barnyard, Cornfield, Pumpkin Patch, Kitchen Garden, Freedom Woods
- **6 hazards**: hay bale, fence, rolling pumpkin, Buster the dog, glowing oven, swinging carving knife
- **4 pickups**: corn cob (+50), pumpkin pie (+150 and a speed burst), feather shield (eats one hit), golden egg (+500)
- **Near-miss combo** up to x8, **Farmer Jed chase gap** (three stumbles and he catches you),
  **dinner countdown** (4:00, the bell means the oven), best score and escape count saved locally
- **Win**: reach 3000 m and get pardoned. **Lose**: caught by Jed, the dog, the oven, or the dinner bell

## How it is built

- `game/src/main.js` — game loop, turkey and farmer, obstacles, pickups, collisions, input
- `game/src/world.js` — seeded RNG, five zones, procedural farm scenery (barn, silo, farmhouse, corn, pumpkins, woods)
- `game/src/hud.js` — HUD readouts and the live side panel
- `game/src/audio.js` — synthesised gobble, jump, pickup and alarm sounds (WebAudio, no files)
- `game/src/shots.js` — deterministic screenshot staging (`?shot=barnyard|kitchen|escape|title`)

## Screenshots

Real renders of the game's own code, staged with `?shot=` and `?seed=1`:

1. Barnyard run, mid-jump over a hay bale with Jed closing in
2. Kitchen garden, oven and carving knife with a golden egg above
3. Escaped end screen: PARDONED, with final stats
4. Title screen over the live barnyard
