# Validation record — local edition 0.1

## Automated

- JavaScript syntax checks and Vite production build.
- Initial ten-day village simulation: finite state, viable food supply, all people remain on land.
- Building placement, costs, locked structures, construction, and job requirements.
- Research prerequisites, capacity upgrades, crafting inputs and production.
- Family formation, bed reservation, exactly one child per pregnancy, parent records, childhood growth.
- Event choices, tradition locks/cooldowns, and pet adoption.
- All four mysteries and final ending, including the rescued villager.
- A* obstacle avoidance and terrain mesh winding.
- Save round trip, transient-state removal, malformed-data rejection.
- A complete economy-funded campaign with no resource grants or unlocked-content shortcuts: reaches the ending on day 18, with 13 buildings, 8 villagers, all 9 technologies, and every villager above 98% health.

## Browser

The managed Chrome test browser has WebGL2 disabled. The compatible Canvas2D renderer was used to verify:

- Startup, welcome screen, continue, and persistent village state.
- Island terrain, models, camera, labels, and interface layout.
- Building menu, valid placement, material deduction, and builder navigation/construction.
- People panel, occupation selectors, name changes, clothing changes.
- Self-contained release HTML booted without external scripts or styles.
- Completed garden became an available farming workplace.
- Save export, file-picker import, exact restored resources, and new-island replacement.
- Fixed an import file-input lifetime issue and prevented unload autosave from overwriting an imported/new village.
- Camera controls, pause, and persistent clothing/name edits.

`docs/preview.jpg` is a screenshot of the compatibility renderer, not a mockup.

## Known limits

- Primary WebGL2 rendering still requires visual confirmation on hardware-accelerated Chrome/Edge/Firefox/Safari.
- The self-contained HTML was browser-tested through a local static server. Direct file:// navigation is disallowed by the cloud browser’s URL policy, so double-click launch itself could not be tested here. The package has no external script, stylesheet, or image dependencies.
- The compatibility renderer has simpler lighting and a lower frame rate; the same game rules and geometry are used.
- Responsive/touch controls are implemented; a physical phone/tablet has not been tested.
- The game is intentionally peaceful: no combat, multiplayer, death, or offline time advancement.
- One island layout with seeded vegetation; no inter-island travel in this edition.
- Browser storage is local to the current origin/file location. Exported saves are the portable backup.

No hosting account or deployment was created, and no Cloudflare changes were made.
