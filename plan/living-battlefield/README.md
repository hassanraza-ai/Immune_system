# The Living Battlefield

Build on 585b389. Sami lives independently. The player directs the immune response on one continuous landscape. No mission gates or map triggers. A rendered cell can represent a cohort. Quantities and timing are designed for play.

01. [Field command](01-field.md)
02. [Living habitats](02-living.md)
03. [Cell identity](03-cell.md)
04. [Injury and regrowth](04-injury.md)
05. [Threat ecology](05-threat.md)
06. [Command tradeoffs](06-command.md)
07. [Battlefield interface](07-battlefield.md)
08. [Rendering and sound](08-rendering.md)
09. [Lifetime](09-lifetime.md)
10. [Balance and release](10-balance.md)

Playtest a wound from initial damage through repair. Leave the site to answer a second incident and return. Confirm positions, resources, lasting marks and lessons survive the trip. Automated endurance tests measure state continuity. Enjoyment needs human feedback.

[Progress and release notes](../../ROADMAP.md)

## Version 6.0 implementation

| Module | In the game | Code and checks |
| --- | --- | --- |
| 01 | Intercept one pocket, assign a formation or repeat a patrol. | `commanders.js`, `skirmish.js`, `test/battlefield.test.mjs` |
| 02 | Blood moving in both directions, a pulsing vessel wall, motion in glands, lining, lungs, villi, memory hubs, marrow and cortical fibres. | `country.js`, `habitats.js`, `airways.js` |
| 03 | Directional cell surfaces, deforming contact, granules, passing signals and retiring groups. | `cell-motion.js`, `population.js`, `specimen.js` |
| 04 | Bleeding, a platelet and fibrin plug, closure, collagen, lasting injury and Mend. | `histology.js`, `repair.js`, `encounters.js` |
| 05 | Bacterial film, hidden viral pockets, anchored fungus, parasite support and abnormal growth. | `skirmish.js`, `pressure.js`, `network.js` |
| 06 | Compare an energy-intensive attack to splitting the patrol or diverting it to repair. | `simulation.js`, `checks/defense.mjs` |
| 07 | Field wheel, quick deployment, help, optional toolbar and minimap. | `battle.js`, `app.js`, `world.css` |
| 08 | Directional lighting, drifting particles, four rendering budgets and a regional sound mix. | `graphics.js`, `audio.js`, `body-world.js` |
| 09 | Past defenses link to current sites. Existing progression, vaccines, sleep, memory, scars, chronic burden and aging continue. | `encounters.js`, `lifetime.js`, `community.js`, `test/lifetime.test.mjs` |
| 10 | Seeded strategy comparison, movement, pressure, injury records, long saves, desktop and touch. | [Release checks and results](10-balance.md) |

See the [player guide](../../README.md) for the controls. The player directly commands four response types. The other cells respond through local signals, recruitment and immune memory. These are schematic behaviors. The game uses enlarged cellular geometry, animated particles, illustrated injury and scaled time. The circulation is a route network. Abnormal cells use a local abstract growth meter. Each site can have one active pathogen identity with several pockets.
