# The body as a continuous country

Start with f744f873. The game belongs on one connected internal landscape. The human silhouette is the navigator. The player commands immune infrastructure and forces. Sami lives independently. Keep the existing host and biology. No encounters triggered by navigation, scripted missions or compulsory events.

- [x] [One connected body](01-geography.md)
- [x] [Living terrain and infrastructure](02-terrain.md)
- [x] [One camera across scales](03-camera.md)
- [x] [Minimap and labels](04-navigation.md)
- [x] [Command in the field](05-command.md)
- [x] [Fog of war and living threats](06-intelligence.md)
- [x] [Continuity and release](07-release.md)

## Anatomy expansion

[Playable anatomy and tissue depth](08-depth.md) extends the shared camera with anatomical structures, cutaways and tissue-scale landmarks.

## Acceptance journey

Start in a lung, leave the air sacs, follow circulation through the torso and reach the hand. Zoom down to a defending unit, give an order and pull back to see the entire country. The same scene, clock and unit identities must survive the trip. Change direction mid-flight. Check the minimap and the view on a narrow phone. Look outside at Sami and return to the same framing.

The geography compresses biological scale for strategy play. Track implementation, measurements and limitations here and in [ROADMAP.md](../../ROADMAP.md).

### Join the body, circulation and tactical positions in one world

All 15 landmarks have a continuous ground position. Vessels share trunks and stay inside the body. Transfers leave from the current position, pass through the heart and arrive in local coordinates. Existing slots retain their host and history. Rules 12 starts a new replay window. Six geography and tactical checks passed, including position continuity from lung to hand and replay after arrival.

### Build living organ terrain, circulation and resident populations

Rendered the lung basin and a close-up of an active flu front with software WebGL in Chromium. The camera moved from air sacs and branching airways to individual particles in the same scene. Relief tiles follow the camera. Cells, blood traffic, breach repair and tissue responses share world coordinates. The organ terrain, marrow and lymph clusters are stylized, with schematic infrastructure. The next step is to connect the live controls to this renderer.

### Unify camera, minimap and field commands across the body

The live game now opens in the lung basin. Wheel, pinch, drag, keys, follow and zoom shortcuts all address the same scene. The minimap projects the camera footprint and heading, moving forces and local alerts. Drop targets use the same coordinates as combat. Added browser checks for camera identity, touch travel and returning from Sami’s life. Full desktop and touch validation continues in the release module.

### Show active transfers and test patrol coverage and hidden contacts

Overlay moving groups and remaining travel on circulation and overview. Verified the lung-to-hand transfer and replay, partial detection, memory, surveillance and patrol coverage. Two identical timelines stayed equal over 1,800 simulated minutes with and without repeated observation. The first integrated playtest caught a toolbar hit area and overlap between labels and the inset on narrow screens. Adjusted both layouts and the outside-life return check.

### Finish camera handoff, document controls and enforce WebGL budgets

GitHub run 52494440331 passed 96 tests plus desktop and touch journeys, save and replay checks, group orders, lenses, observer, audio settings and life profiles. Reviewed six captured views including the mobile overview. Added explicit interrupted-flight, wheel and two-finger zoom checks, resize framing, transit follow, automatic return after clearance and fixture budgets of 400 calls and 650,000 triangles. These are test ceilings, not frame-rate guarantees. The release gate remains a green run on the exact Pages revision. Phone coverage uses Chromium touch emulation. Gameplay uses one continuous internal landscape with nine fighting sites and six support regions, with separate outdoor observation.

### Plan layered anatomy and add independent visibility controls

Added the anatomy expansion plan. The layer controls keep visual settings separate from the simulation. The next step connects BodyParts3D, regional cutaways and local sections to these controls.

### Register layered BodyParts3D structures on the continuous map

The body mesh, bones, organ and vessel geometry now share the field camera. The minimap uses the projected surface. Added asymmetric lungs, a spleen, independent visibility, opacity, isolation and a peel control. Verified registration and transfer continuity in the geography tests. The next pass adds tissue sections at the playable sites.

### Build nine live tissue sections with cutaways and layer tests

Added inspectable tissue sections for all nine combat regions, tied to the existing wound and inflammation state. Section visibility follows the peel control without changing the save or camera identity. Added tests for all twelve packed structures, lung shape, section placement, rendering without simulation mutation, desktop and touch controls, and a failed anatomy download.

### Refine branching airways, layer transitions and section labels

The lungs now have tapered bronchi, breathing air sacs and a fine capillary pattern controlled by the blood vessel layer. Terrain landmarks fade with the layers. Section labels adapt to phone framing. The guide covers the controls, model credits and compressed scale. Run [52527726241](https://github.com/hassanraza-ai/Immune_system/actions/runs/52527726241) passed 99 tests plus desktop, touch and missing-asset checks on the preceding revision. Added a further test of two-sided airway geometry and capillary fading. Publish only after the complete run passes on this revision.
