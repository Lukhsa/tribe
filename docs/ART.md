# Original miniature art

All models in `src/models.js` are original procedural geometry authored for this project. No artwork, models, textures, animation files, or other assets were extracted from My Tribe or another game. The visual vocabulary is a handmade island diorama: warm timber and plaster, terracotta and sea-green roofs, broad vegetation, and readable little inhabitants.

The art module imports Three.js and exports these factories:

- `createBuilding(type)`: hut/house, farm/orchard, fishery/dock, workshop, well, clinic, school, kitchen, lantern, garden, coop, observatory, bridge, campfire/fire.
- `createVillager(v)`: articulated adult or child. Accepts `id`, `name`, `age`, `color`, `skin`, `hair`, and `job`; colors are Three.js-compatible CSS color strings or numeric colors. An age below 16 scales the person down. Jobs add visible baskets (`forage`, `heal`, `farm`), axe (`wood`), pickaxe (`stone`), mallet (`build`), book (`research`), fishing rod (`fish`), or wrench (`craft`).
- `createConstructionSite(radius = 1.3)`: an eleven-mesh foundation with corner stakes, scaffold rails, stacked timber, and stone blocks.
- `createTree(kind, seed)`: palm, fruit/orchard, or broadleaf. A deterministic seed changes proportions, leaf angles, and orientation.
- `createRock(seed)`: deterministic clustered low-poly stone.
- `createAnimal(kind)`: chicken, cat, or turtle.
- `createRuin(type)`: arch, cave, tree/ancientTree, and shipwreck/wreck.

Models face positive Z and meet the ground at Y=0. Most building footprints are approximately two units wide. Trees are around two units tall and adult villagers approximately one unit. Geometry and material caches reuse resources between instances, so removing an individual group should not dispose its mesh resources. Most assets cast and receive shadows.

Villagers expose local joint pivots as `group.userData.leftLeg`, `rightLeg`, `leftArm`, `rightArm`, and `head`. Rotate the pivots for walking or work; avoid overwriting their positions. `body` refers to the torso mesh. A supported job exposes `workProp`, a group parented to the right arm that moves with the hand; recreate a villager when its job changes, or hide/show the prop as appropriate. Trees expose `crown` for subtle wind sway. Lanterns expose `glow`; campfires expose `flame`; kitchens expose `smokeOrigin` as a local Three.js vector. Buildings with windows expose `windows`, an array of glass meshes with a shared warm emissive material. These are animation hooks, not automatically updated effects.

Roofs are actual separate slopes, with ridge beams and battens. Windows, benches, tools, chimney openings, planter pots, fishing rods, telescopes, crops, animal ears, and facial features are geometry instead of baked images. This keeps the artwork sharp at any browser resolution and avoids external image requests.
