# Immune System

A single-player 3D strategy game that follows a ranger from a forest trail into the bloodstream. Explore Pinewater, manage Sami’s health, and command immune cells inside six vulnerable parts of the body.

## [Play in your browser](https://hassanraza-ai.github.io/Immune_system/)

Choose **Start story**. A storm has knocked out six beacons. Restore them in any order, then return to the ranger station. Follow the gold marker, choose **Walk there**, or pick a destination on the trail map. Drag to orbit, click open ground to walk, or use the touch joystick. Yellow squares are food supplies.

As you explore, cuts, respiratory exposures and other incidents can trigger an alert. Select **Defenses** to inspect the threat, use a local defense, or raise a fever when the infection load allows it. Select **Locate in body** to examine the affected site on the rotating atlas. Use **Command cells** to enter the battle. The main menu’s **Body map** keeps the standalone missions available.

### Keep Sami on his feet

- **Body** falls with injury and uncontrolled infection. At zero, the patrol ends.
- **Recovery** limits how much body health can return. Rest to rebuild capacity, especially at the ranger station.
- **Immune health** affects recruitment and infection growth. **Energy** falls with sprinting, fever and deployment. Eating and resting restore it.
- **Alert levels** progress from stable to watch, local, systemic and critical. Temperature responds gradually. Fever can support an immune response at an energy cost. Each tool has its own cooldown.

Story position, vitals, unresolved encounters, best mission scores and settings are saved locally. Leaving a tactical encounter returns you to the persistent infection. Individual wave positions are temporary.

### Command the response

1. Red arrows mark entry points. Protect the three groups of aqua tissue along the blood vessel.
2. Select a defender, then tap a position in the tissue. Watch the response travel in the vessel and leave it near your destination. Tap a deployed unit and then another point to redirect it.
3. Use neutrophils and macrophages against bacteria. Antibodies intercept free viruses. Killer T cells target infected host cells. The meters above defenders show remaining deployment time.
4. After the first wave, choose a response to improve cell movement, increase bacterial clearance, reduce antibody costs, or restore damaged tissue.
5. Spend regenerating signal points, use the local barrier when it is ready, and survive every wave. Replaying a cleared site gives a memory bonus.

Switch between tactical, cell and bloodstream views with the camera button. Drag to rotate specimens in the field guide and the body on the map. Use the magnifier for a closer look at a selected site.

| Key | Action |
| --- | --- |
| WASD / arrows / Shift | Walk and sprint |
| G / M | Walk to the current objective or open the map |
| I / R / E | Defenses, rest or interact |
| 1 / 2 / 3 / 4 | Neutrophil / macrophage / antibody / killer T cell when available |
| Q | Local defense |
| C | Cycle cameras |
| Space | Pause |
| Esc | Cancel a selection, pause or return |
| Mouse wheel | Zoom tactical view |

## Run locally

Use a current browser with WebGL 2. From this directory, run `python3 -m http.server 8000`, then visit [localhost](http://localhost:8000). A local server is needed for ES modules and the body mesh. The game’s assets are bundled and no build step or account is required.

The live GitHub Pages site serves the root of `gh-pages`. All asset paths are relative. Run `node --test` with Node 22.18+ for simulation tests.

## Privacy

On the published site, **Privacy & analytics** controls the shared Google Analytics and Microsoft Clarity preference used by these GitHub Pages projects. The analytics scripts are restricted to the production URL. Global Privacy Control and Do Not Track disable measurement. Google advertising features are disabled. Clarity masks content and runs without analytics or advertising cookie storage. No game save is submitted by the game. The game works when measurement scripts are blocked.

## Science and scope

Read [the immune response notes](SCIENCE.md) and [the guide to fever, fatigue and recovery](WORLD-SCIENCE.md) for the biology behind the game. The [asset credits](THIRD_PARTY.md) identify the software, model and fonts.

The nervous system is a metaphor for player control. In the body, signaling is distributed. Each battle depicts one local encounter. Sizes, routes, timing, tissue recovery, antibody movement, cell lifetimes, signal points and protection bonuses are abstractions. Antibodies are proteins, not cells. The game assumes matching antibodies and activated T cells are already available. The atlas is schematic, not a comprehensive anatomy model or a medical simulator.

## License

Original work is subject to Hassan Raza’s existing [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE), which includes exclusions and redistribution conditions. See [third-party terms](THIRD_PARTY.md) for exceptions.
