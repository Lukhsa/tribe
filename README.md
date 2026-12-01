# Tribe — A little island. A life together.

An original, playable browser village simulation inspired by the feeling of classic island life games. Built around named people, a living miniature island, free construction, family relationships, and a complete discovery campaign.

**Local only. No Cloudflare deployment, accounts, backend, payments, or external asset requests.**

## Play immediately

1. Download this repository with **Code → Download ZIP** and extract it.
2. Open **`release/Tribe.html`** in Chrome, Edge, Firefox, or Safari.
3. On Windows, you can instead double-click **`start-game.bat`**.

The HTML file contains the entire game. No installation, Node.js, internet connection, or server is needed to play. Keep an exported save before moving the HTML file: browsers can treat different local file locations as separate save locations.

## Develop locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the local address Vite prints. On Windows, `start-dev.bat` installs dependencies if needed and opens the game.

```sh
npm test          # Simulation, pathfinding, persistence, and complete campaign tests
npm run check    # JavaScript syntax checks
npm run build    # Static output in dist/
npm run package  # Rebuild self-contained release/Tribe.html
```

`dist/` is ready for a future static host. Nothing in this repository automatically deploys it.

## What you can do

- Build and arrange **13 structure types**: cottages, farms, fishing lodges, wells, workshops, discovery huts, kitchens, clinics, coops, star lookouts, gardens, lanterns, and paths.
- Guide six starting villagers through **11 occupations**, with visible tools and animated work.
- Rename people, customise clothing and hair, and develop nature, craft, and wisdom skills.
- Care for health, energy, happiness, food, and housing. Villagers rest automatically and socialise in the evening.
- Grow friendships, form families, welcome children, and pass knowledge to the next generation.
- Research **nine technologies** and complete **four mysteries with eight investigation stages**, ending at the tidekeeper’s arch.
- Discover **three traditions**, adopt a cat, keep chickens, and respond to island events.
- Enjoy day/night lighting, weather, birds, turtles, a little sailboat, optional original generated audio, and a village journal.
- Pause, play at 1×/2×/5×, rotate and zoom the island, and save/export/import your village.

An island day lasts four minutes at 1×. The campaign integration test finishes in 18 island days with ordinary starting resources; actual play length depends on your decisions and speed. After the ending, your village remains playable.

## Controls

| Action | Control |
|---|---|
| Select person, resource, building, mystery | Click / tap |
| Move camera | Drag / one-finger drag |
| Rotate camera | Right-drag, Q/E, or rotate button |
| Zoom | Scroll, +/−, pinch, or zoom buttons |
| Place a building | Build → choose structure → click clear land |
| Rotate a building | R or placement rotate button |
| Cancel / close | Escape |
| Pause | Space |
| Open People / Build / Discover / Journal | V / B / D / J |
| Instructions | H or help button |

## Saves and pace

Autosave runs every 15 seconds and retains a previous valid backup. Settings includes manual save, JSON export/import, and starting a fresh island. Imports validate the save before replacing anything. Existing villages are never advanced while the game is closed; hidden tabs and dialogs pause the simulation. Sound starts only after user interaction and is off by default.

For safety, export a JSON save before clearing browser data or changing between the local HTML file and a hosted/dev-server version. Those locations do not share browser storage.

## Graphics and compatibility

Three.js renders the primary 3D island with shadows, animated water, emissive windows, lights, weather particles, and original procedural models. A Canvas2D compatibility renderer uses the **same geometry, camera, and interactions** when WebGL2 is unavailable. It uses simpler lighting and no real-time shadows. Low graphics mode lowers rendering resolution and disables shadows.

The game targets desktop browsers. Responsive panels and touch controls are implemented; physical-device mobile testing remains to be done. The development browser had WebGL disabled, so visual and interactive QA used the compatibility renderer. The WebGL rendering path still needs a hardware-accelerated browser check.

## Project layout

- `src/sim.js` — deterministic simulation and player commands, independent of rendering
- `src/data.js` — balance, occupations, buildings, technologies, mysteries, events
- `src/terrain.js` — island geometry functions and A* navigation
- `src/world.js` — Three.js world, interactions, camera, animation
- `src/models.js` — original reusable miniature assets
- `src/canvas-renderer.js` — graphics compatibility path
- `src/main.js` — interface, save management, input, fixed-step game loop
- `src/audio.js` — original procedural ocean ambience and notes
- `tests/` — meaningful simulation and end-to-end economy tests
- `docs/GAMEPLAY.md` — play guide and progression details
- `docs/ART.md` — model exports and artwork provenance
- `docs/QA.md` — validation and known limits

This is an independently authored game. No code, artwork, names, audio, or story content was extracted from My Tribe. The presentation, island mysteries, traditions, characters, models, interface, and implementation are original.
