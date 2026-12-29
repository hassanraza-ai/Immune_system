# Balance and release

Test contact geometry, tradeoffs, host continuity, save/load, accessibility, desktop and touch. Check draw costs and fallback. Run a sustained wound scenario. Document controls and limitations. Verify the exact revision on GitHub Pages.

[All modules](README.md) · [Progress](../../ROADMAP.md)

## Repeatable comparison

Run `node checks/defense.mjs` from the project root. Seed 5127 gives a forearm wound and a simultaneous lung contact in a test-only scenario. Both sites receive the same reinforcements before the comparison. These are game scores from one controlled scenario.

| Orders at minute 52 | Load at minute 76 | Open wound | Damage | Inflammation | Energy | Recovery |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Automatic defense | 56.50 | 29.68 | 27.26 | 72.99 | 46.20 | 94.09 |
| Sweep | 55.54 | 29.68 | 27.25 | 72.83 | 42.20 | 94.09 |
| Flank and Surge | 42.32 | 29.88 | 28.25 | 79.30 | 30.98 | 87.58 |
| Sweep and Mend | 59.49 | 24.67 | 27.98 | 74.04 | 42.19 | 93.19 |

Flanking with Surge reduced the initial burden fastest and increased inflammation. Diverting the macrophage to Mend closed more of the wound while leaving greater pressure. All four runs matched their reloaded copies after 3,600 simulated minutes. This is an automated duration check. It cannot measure whether a person enjoys twenty minutes of play.

## Release checks

Run `node --test` and `node checks/defense.mjs`. With the local server on port 8188 and Playwright Core installed, run `node checks/browser.cjs`. The browser suite covers the wheel, direct deployment controls, replay, layers, pinch, graphics selection, the missing-asset fallback and six rendered fixtures. The software fixtures must remain below 400 draw calls and 650,000 triangles. The limits apply to those fixtures only. The phone tests use Chromium touch emulation.

The release gate is a successful Game checks run at the exact revision followed by a successful Pages build. Compare the changed runtime files on the published site against the release commit.
