# Immune System

A single-player 3D browser strategy game about defending human tissue. Explore a rotating body map, route white blood cells through a blood vessel, and contain bacteria and viruses at six sites.

## [Play in your browser](https://hassanraza-ai.github.io/Immune_system/)

Choose **Start campaign**, rotate the entry model and select **Start defense**. You can also use **Body map** to jump to any mission. Progress and settings are stored locally in your browser.

1. Red arrows mark entry points. Protect the three groups of aqua tissue along the blood vessel.
2. Select a defender, then tap a position in the tissue. Watch the response travel in the vessel and leave it near your destination. Tap a deployed unit and then another point to redirect it.
3. Use neutrophils and macrophages against bacteria. Antibodies intercept free viruses. Killer T cells target infected host cells. The meters above defenders show remaining deployment time.
4. After the first wave, choose a response to improve cell movement, increase bacterial clearance, reduce antibody costs, or restore damaged tissue.
5. Spend regenerating signal points, use the local barrier when it is ready, and survive every wave. Replaying a cleared site gives a memory bonus.

Switch between tactical, cell and bloodstream views with the camera button. Drag to rotate specimens in the field guide and the body on the map. Use the magnifier for a closer look at a selected site.

| Key | Action |
| --- | --- |
| 1 / 2 / 3 / 4 | Neutrophil / macrophage / antibody / killer T cell when available |
| Q | Local defense |
| C | Cycle cameras |
| Space | Pause |
| Esc | Cancel a selection, pause or return |
| Mouse wheel | Zoom tactical view |

## Run locally

Use a current browser with WebGL 2. From this directory, run `python3 -m http.server 8000`, then visit [localhost](http://localhost:8000). A local server is needed for ES modules and the body mesh. All runtime assets are bundled. There is no build step, account, analytics, or external runtime service.

The live GitHub Pages site serves the root of `gh-pages`. All asset paths are relative. Run `node --test` with Node 22.18+ for simulation tests.

## Science and scope

Read [the illustrated concepts and source notes](SCIENCE.md) for the biology behind the game. The [asset credits](THIRD_PARTY.md) identify the software, model and fonts.

The nervous system is a metaphor for player control. In the body, signaling is distributed. Each battle depicts one local encounter. Sizes, routes, timing, tissue recovery, antibody movement, cell lifetimes, signal points and protection bonuses are abstractions. Antibodies are proteins, not cells. The game assumes matching antibodies and activated T cells are already available. The atlas is schematic, not a comprehensive anatomy model or a medical simulator.

## License

Original work is subject to Hassan Raza’s existing [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE), which includes exclusions and redistribution conditions. See [third-party terms](THIRD_PARTY.md) for exceptions.
