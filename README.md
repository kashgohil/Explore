# Explore

A web-based educational exploration game. One realistic biome at a time —
walk a defined path with limited free-roam, learn about the place via
context-anchored hotspots and ambient narration.

## Status

Vertical slice: **engine + Amazon jungle biome**.

## Stack

- Vite + React + TypeScript
- three.js + @react-three/fiber + drei
- @react-three/rapier (kinematic character controller)
- @react-three/postprocessing (per-biome PostFX preset)
- Howler (ambient + spatial audio)
- Zustand (state)

## Run

```bash
npm install
npm run dev
```

Click the canvas to capture the pointer; **WASD** to walk, **Shift** to run,
**Space** to jump.

## Project layout

```
src/
  engine/         # Canvas, character controller, PostFX, audio, types
  biomes/
    amazon-jungle/
      config.ts   # Lighting, fog, post-FX preset, audio, character tuning
      Terrain.tsx # Heightmap floor with carved river channel
      River.tsx   # Tannin-stained Rio Negro water (custom shader)
      Foliage.tsx # Instanced trees / palms / ferns + wind shader
      shaders/
        wind.ts   # Vertex sway driven by stiffness vertex-color channel
      index.tsx   # Biome <Scene/> + module export
  state/          # Zustand store
  ui/             # HUD overlay
```

## Adding a new biome

1. Copy `src/biomes/amazon-jungle/` to `src/biomes/<name>/`.
2. Tune `config.ts` (fog color, sun, post-FX preset, character speed).
3. Replace `Terrain` / water / foliage with biome-specific scene content.
4. Register the module in `src/biomes/index.ts`.

The engine is biome-agnostic — everything biome-specific lives in
`config.ts` + the biome's `<Scene/>`.

## Replacing the procedural foliage

Current foliage is procedural placeholder geometry with the right palette
and wind behaviour. To upgrade to photoreal:

1. Source GLTFs (suggested species: kapok, ceiba, brazil-nut, açaí palm,
   cecropia, tree fern, philodendron, heliconia).
2. Compress: KTX2/Basis textures, Draco or Meshopt geometry.
3. Replace the `mergeBlobs` / `palmFrondGeometry` calls in `Foliage.tsx`
   with `useGLTF()` results.
4. Keep the InstancedMesh + wind material wiring as-is.

## Replacing audio

Drop a CC0 rainforest ambience file at
`public/audio/amazon-ambience.ogg` and set `audio.ambience` in
`config.ts`.
