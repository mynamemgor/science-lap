# Science Lab: The Last Experiment

A compact four-sector first-person survival adventure. **This is a replacement prototype, not a recovered or upgraded original.** There are two independently playable implementations. The standalone Godot project is in `godot/`. The hosted site at the repository root is a React/Three.js interpretation. Their save files, code, rendering and UI are separate. Credits in the hosted version links to `public/ScienceLab-source.zip`.

## Audit and development sequence

The supplied directory contained Vite, React, TypeScript and Tailwind with a static “Ready to build” component, a utility for merging classes, and build configuration. There was no Godot project, Git history, game art, controller, level, save file, Arabic UI, AI or corresponding README to verify. No original game defect could be reproduced or fixed in place. The Vite entry point, dependency configuration approach and build pipeline were reused. There is no migration for unknown original saves.

The first deliverable was an interactive browser slice of The Outbreak. Its scanner, cable, overload, lockdown, path choices, save reload and pursuit were tested before adding the other three wings. Testing the expansion exposed an unreachable diagonal doorway, an unreachable log, and an overly punishing encounter transition. The doorways were widened, the record moved, and sector transitions now include difficulty-scaled first aid. Shared level rows, story and objective data were then used for an independent GDScript implementation. The browser and native implementations now have separate copies of this data; update both when changing the map.

## Godot 4.8 — editable project

1. Install the standard (non-.NET) Godot 4.8 stable editor. Open `godot/project.godot` via Import, wait for asset import, and press F5. The main scene is `main.tscn`. Renderer: GL Compatibility. The scene is intentionally minimal in the editor: `lab.gd` generates the meshes, colliders, triggers, UI, sound and patrol grid at run time. `facility.json` holds the map, goals, items, archive and translations. The artwork is `facility.jpg`; Cairo and its license are included. Generated `.godot/` files are disposable and excluded from the archive.
2. Use a keyboard and mouse. Start a new game to replace the current checkpoint or Continue to restart from the latest progress checkpoint. Saves and settings are JSON in Godot's `user://` directory. Web exports store data per origin in browser storage; use the same origin and allow persistent storage.
3. To export, install the **matching 4.8 stable export templates** under Editor > Manage Export Templates. In Project > Export choose Linux or Web. Both presets are included. From the repository root, with `godot` on PATH:

```sh
mkdir -p exports/linux exports/web
godot --headless --editor --path godot --quit
godot --headless --path godot --export-release Linux "$PWD/exports/linux/ScienceLab.x86_64"
godot --headless --path godot --export-release Web "$PWD/exports/web/index.html"
chmod +x exports/linux/ScienceLab.x86_64
./exports/linux/ScienceLab.x86_64
python3 -m http.server 8080 --directory exports/web
```

Keep the Linux executable and `.pck` together. Use a Linux x86-64 system with a supported OpenGL driver, desktop libraries and display. For Web serve the **entire** output folder over HTTP at `http://localhost:8080` or HTTPS with `.wasm` MIME type `application/wasm`. Do not double-click the HTML file. WebGL 2 is required. The Web preset uses the non-threaded release template; ETC2/ASTC import is enabled. If the browser releases the mouse, resume from the pause screen.

## Hosted React/Three.js version

Use Node.js 20.19+ or 22.12+. At the repository root run `npm ci`, then `npm run dev`. Open the Vite URL. Use `npx tsc --noEmit` to check types and `npm run build` to create `dist`. Host the entire folder at a web origin's root. Keep `facility.jpg` and `grain.png` alongside `index.html`. The public source ZIP is a distribution artifact, not recursively archived inside itself. Recreate it with the packaging command below if developing from an extracted copy. Browser progress and options use `helix-save-1` and `helix-options` in localStorage. New Game asks before replacing an existing browser checkpoint. Click the game canvas for mouse capture; if embedded capture is unavailable, drag to aim or use left/right arrows to turn. Audio starts on user interaction.

## Controls

WASD move, mouse look, left Shift sprint, hold C crouch, Space jump, E interact/pick up, F scan the current objective after finding the scanner, I inventory/research archive, Q throw a sound distraction when not already chased, H hint, P pause. Escape can also release mouse capture. Face an object within about 2.8 metres to see the prompt. Each interaction advances one step or rotates a mirror 45 degrees. The scan marker is directional, not a GPS route through walls. Break line of sight by turning around solid cover, not just crouching while visible.

## Implemented

- One continuous, revisitable map, with side lanes, storage, containment tanks, recovery stations, four security gates/regions including the final restart, a raised optional shortcut and four research records. Reading Directive 7 by picking it up unlocks the reactor bridge. Archive entries can be reopened.
- The Outbreak: recover the scanner, retrieve a cable, compare voltage ratings, restore the generator, evade security and open the airlock. Gloves prevent overload damage.
- Chemistry: only the west mist consumes oxygen. The respirator slows the loss. Collect a simulated filter sample, take it to the spectrometer, classify the displayed element and restore ventilation. No real chemical procedure is required.
- Optics: orient two physical mirrors to route a beam to the receiver, then restore backup power and disable the patrol. Central reactor: find the repair kit, replace the pump, align a bypass mirror and make a manual restart. A story epilogue connects the failures to the facility's directive.
- One active mobile patrol with line of sight, hearing, suspicion, pursuit, last-seen search, return and disabled states. Godot uses AStarGrid2D, the browser uses grid search. A surveillance drone can raise an alarm in chemistry. The final patrol is a larger variant. Security events, lighting, gate changes and first aid depend on player progress and alarms. Simple synthesized audio cues and low machinery tones.
- Five equipment slots with contextual pickups, health and oxygen, automatic progress checkpoints, recovery, Arabic and English UI, three difficulty settings, volume, sensitivity, hints, larger text and contrast. The hosted version additionally allows remapping the use key, offers progressive hints in the early wing, and displays a fullscreen control.

## Executed verification

- `npx tsc --noEmit` and `npm run build` succeeded. Chromium/Playwright opened the React menu, switched to Arabic and back, started a new game, moved into the scanner pedestal, used inventory, collected the cable, overloaded the wrong terminal, repaired the generator, returned to the menu, continued, used a decoy, encountered a pursuing robot, took damage, restarted a checkpoint and completed all four sectors through Signal Restored on Normal. The fast browser route uses a controlled frame clock, button DOM clicks, keyboard input, and suppresses intermediate GPU draws. It is a functional route test, not a benchmark or a human playtest. Menu and settings were also visually checked in Arabic at 1366×768.
- Official Godot `4.8.stable.official.6b1d9928d` imported and launched the native project. The fixed-rate headless test uses actual scene nodes, emits menu button presses and injects keyboard input. It checked the initial menu, scanner, inventory, wrong terminal damage, checkpoint reload and pursuit. In a failed hiding attempt the player died. Staying behind the tank produced CHASE → SEARCH → RETURN. A subsequent run completed the chemistry, mirror, and reactor objectives, opened Directive 7 again via the archive and crossed the raised bridge (camera height 3.28 m). It reached the ending with 80 health. A separate run used the regular reactor approach. The script replaces the test save, so use an isolated data directory.
- Linux x86-64 and non-threaded Godot Web release exports succeeded. Linux started headlessly and under Xvfb with Mesa llvmpipe OpenGL 4.5 Compatibility. The virtual display warned about V-Sync control. The actual Godot WebAssembly release was served over HTTP and opened in Chromium. New Game, forward movement, scanner pickup and the updated west-storage objective were visually checked in that release. A complete run in the **exported** binaries was not tested.

Reproduce the tests from the repository root:

```sh
# Import first as in the export section. Use fresh test data, not a player's directory.
XDG_DATA_HOME="$(mktemp -d)" godot --headless --fixed-fps 60 --path godot --script res://tests/playthrough.gd
# With npm run dev running on port 5173 in another terminal:
npx playwright install --with-deps chromium
FAST=1 node playtest.mjs
# Omit FAST to render every frame. BASE can override the origin.
```

## Limitations and remaining work

This is not a full AAA overhaul. The environments are compact procedural geometry rather than the cinematic menu artwork. The raised bridge is the main elevation change. No working elevators, full vertical traversal network, separate hidden experimental room, maintenance-robot AI, independent heavy-bot strategy, advanced encounter director, recorded voice logs, upgraded protective suit, material crafting, full manual inventory/drop management, multiple save slots, rebinding every key, or gamepad/touch controller is included. Jump is a vertical camera/player movement; solid obstacles cannot be vaulted. The map uses 2D obstacle checks, so complex stacked geometry is unsupported. Bot avoidance can hesitate near tight corners. Mirror beams are discrete and finite, not general ray tracing. The alarm is scripted; there is no facility-wide simulation of multiple cooperating squads. Logs pause action. Settings, menus and presentation differ between the two builds. The native project has a single script-driven scene and fewer visual and hint options. Browser storage restrictions can block persistence. No Intel HD 520 measurements, exhaustive localization or accessibility audit, manual enjoyment study, all-difficulty balance pass, or cross-browser matrix was completed. The original source is still required to port this work into the actual existing project.

## Packaging and credits

From the root on a system with `zip`, run `zip -qr public/ScienceLab-source.zip README.md godot src public/facility.jpg public/grain.png index.html package.json package-lock.json tsconfig.json vite.config.ts playtest.mjs -x 'godot/.godot/*'`. Exports, the Godot editor, export templates, `node_modules`, local save files, and generated caches are intentionally omitted. OpenAI ChatGPT: game design and implementation; original AI-generated menu artwork. Godot Engine (MIT), Three.js, React, Vite, Lucide and OFL fonts Barlow Condensed, IBM Plex Mono and Cairo. Dependency licenses are distributed with the installed packages. For distribution of Godot binaries include the engine copyright notices and license: https://godotengine.org/license/ .
