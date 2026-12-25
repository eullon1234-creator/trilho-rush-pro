# Trilho Rush Pro — Game Development Agent Rules

For any game-development task, load the `router` skill first and follow the skill it points to.

## Installed Game Dev Skills (`.agents/skills/`)

Always read the relevant `SKILL.md` before designing, coding, optimizing, or testing game features:

- **Routing & Workflow:** `router`, `game-loop`, `prototype-fast`
- **Three.js & Web Playtesting:** `threejs-scene-setup`, `threejs-materials-lighting`, `threejs-gltf-loading`, `web-game-playtest`
- **Mobile Performance & Architecture:** `performance-optimization`, `physics-tuning`, `procedural-gen`, `save-systems`
- **Feel, Visuals, Input & Audio:** `game-feel`, `game-visuals`, `camera-systems`, `input-systems`, `game-ui-ux`, `audio-design`, `shader-programming`, `create-game-assets`

Skills are sourced from `gamedev-skills/awesome-gamedev-agent-skills` (Apache-2.0; see `.agents/awesome-gamedev-agent-skills-LICENSE` and `.agents/awesome-gamedev-agent-skills-NOTICE`).

## Project Conventions (`trilho-rush-pro`)

- **Engine & Target:** Plain Three.js (WebGL) 3D endless runner, mobile-first (touch buttons + swipe controls), deployed statically on Vercel via `index.html`.
- **Source layout:** Modular code lives in `src/` (`main.js`, `world.js`, `characters.js`, `textures.js`, `audio.js`, `assets.js`), and the offline standalone bundle is `index.html` (no external CDN dependencies). Keep `index.html` and `src/` consistent when shipping gameplay edits.
- **Performance (60 FPS mobile):** Profile before optimizing; avoid per-frame allocations (`new THREE.Vector3`, closures, temporary arrays) in hot loops; prefer object pooling and reuse; cap `renderer.setPixelRatio` at `Math.min(window.devicePixelRatio || 1, 2)`.
- **Persistence:** `localStorage` key `trilho_rush_pro_v1` (`best`, `coins`, `ownedBoards`, `activeBoard`) — preserve backward compatibility when adding fields.
- **Verification:** Use `web-game-playtest` after gameplay, input, UI, or collision changes to test controls, retry, and layout on desktop and mobile viewports.
