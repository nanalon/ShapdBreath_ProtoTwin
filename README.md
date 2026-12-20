# Shaped Breath — ProtoTwin

A soft robotic sleeve that wraps your arm and grows roots where you pull, as thick as you breathe.

## Open it
- **Museum (VR + laptop):** https://nanalon.github.io/ShapdBreath_ProtoTwin/ — on the Quest 3 browser press **Enter VR**; on a laptop, drag to look and WASD to walk.
- **Presentation and simulation:** `presentation/index.html` (the slides) and `presentation/sim.html` (the parametric simulation, with its own VR mode).

## In the headset
- Walk, or pinch in the air, point at the floor and let go to move there.
- Pinch the sleeve on its rod: it wraps your other forearm.
- With your free hand, pinch a bud and pull: a root grows where you pull (14 buds, 25 cm max, 65° per 5 cm max).
- Sleeve hand: fist = breathe in (roots swell), pinch = breathe out (roots slim).
- Press the pink button on the camera for a photo with the visitors; pinch a poster to open its chapter.

## Files
- `index.html` — the museum, everything built in (three.js, models, images, VR code). Works offline.
- `presentation/` — slides and simulation.
- `source/museum/` — the museum's code (`main.js`, `shell.html`) and its assets; `build.sh` bundles them into `index.html` with esbuild.
- `source/shared/` — `xrkit.js` (WebXR hand tracking, pinch, teleport) and `text3d.js` (extruded and engraved lettering).
- `source/fonts/` — the typefaces converted for 3D letters, and the converter.
- `tools/map.py` — the Python script used to map the presentation's assets.
