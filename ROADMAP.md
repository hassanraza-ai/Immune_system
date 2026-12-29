# Immune System · development roadmap

## Current work

Continue the [strategy redesign](plan/README.md). Its six modules supersede the completed first-generation feature checklist below. Start with the first unfinished module and preserve the continuous simulation.

## Handoff

The player directs immune priorities while Sami lives independently. Keep a single continuous simulation across every camera. A healthy body should be interesting to watch and usually able to manage itself. A player should understand what changed, what the body is trying to do, what intervention costs and what happened afterward.

Use **only hassanraza-ai** for GitHub access, pushes and commit attribution. Verify the authenticated login, author and committer before publishing. The repository is [hassanraza-ai/Immune_system](https://github.com/hassanraza-ai/Immune_system). Source lives on main. The root of gh-pages serves [the game](https://hassanraza-ai.github.io/Immune_system/). Preserve the current license, third-party notices, Google Analytics, Clarity and privacy controls. Keep saves local.

Start with the first unfinished slice below. Read the latest progress entry and tests. Commit playable increments and append evidence, limitations and the next task here. Do not mark a whole milestone complete after a partial implementation.

### Baseline at f43b178

- A seeded minute clock drives activity, exposures, illness, spontaneous recruitment, adaptive delay, fever, healing and memory. Nine local sites and six support regions share one state. One pathogen per local site. The log holds 50 events.
- BodyParts3D atlas, circulation and lymph overlays, enlarged tissue scenes, vessel camera, two animated people, autonomous outdoor routine, field guide and local version 3 saves already exist. Camera changes are discrete. Cell groups stand in for populations.
- Read simulation.js and test/simulation.test.mjs first. app.js owns the clock, local storage and controls. atlas.js, microscope.js and life.js visualize state. graphics.js supplies Three.js utilities. Consult SCIENCE.md and WORLD-SCIENCE.md for sources and THIRD_PARTY.md for asset rights.
- Preserve free observation. Exclude scripted infections, waypoint triggers, campaign progression, waves, arbitrary victories, forced human movement, meaningless timers, repetitive popups and compulsory cell micromanagement. Keep scale and timing assumptions explicit. This is educational entertainment.

## Ordered milestones and acceptance checks

### 1. Interconnected physiology
- [x] First slice. Add oxygen, hydration and available nutrients to the existing energy, recovery, body and immune meters. Connect lung and gut illness, fever, activity, food and rest to resource use. Show why a value changes. Preserve existing saves. Test intervention against an untreated control.
- [x] Add marrow throughput, finite reserves, transport and competing local demands. Excessive inflammation should injure healthy tissue. Weak responses should permit deterioration. Model the tradeoff between immediate defense and repair.
- [x] Derive six alert levels from state. Homeostasis, detection, local response, systemic response, severe illness and critical condition should change visibly as the host worsens or recovers. Coordinate temperature, fatigue, symptoms, emergency care and recovery.
- Verify that two simultaneous problems compete for resources and routine illness can resolve without orders. Test long runs and bounded values.

### 2. Continuous map and zoom
- [x] Build a shared selection and camera transition from whole body to organ, tissue, cell and illustrative molecular binding. Keep selected region, orientation, simulation time and follow target when returning. Provide a reduced-motion path and touch controls.
- [x] Add independent layers for arterial and venous flow, lymph, nerves, organs, bones and marrow, muscles, infections, inflammation, oxygen, nutrients, immune populations, damage and temperature. Use legends with accessible patterns and units.
- [x] Trace recruitment from origin through circulation into tissue with live arrivals. Ensure the same order can be located at each scale.

### 3. Autonomous immune populations
- [x] Extend neutrophils and macrophages with persistent cohorts, supply, lifespan, migration, recognition and cleanup. Add natural killer cells, dendritic cells, mast cells, eosinophils, complement and platelets with appropriate roles.
- [x] Model helper, cytotoxic and regulatory T cells, B cells, plasma cells, memory B and T cells and antibody classes. Show antigen presentation and delayed matching responses.
- [x] Let players prioritize regions, surveillance, repair and inflammation regulation. Give cells local autonomy. Show where a unit came from, what it is doing and why it retires. Verify meaningful effects of redirecting limited resources.

### 4. Human life and environment
- [x] Extend home, workplace, friends, family, relationships and routines. Add sport, exercise, swimming, food, sleep quality, stress, weather, seasons, clinical visits and vaccination history. Sample risk from activities and condition. A location must never guarantee illness.
- [x] Reflect discomfort, injury, fatigue, breathing, rest and care seeking in behavior and animation. Observe several days and check that external signs agree with internal state.

### 5. Distinct illness behavior
- [x] Differentiate colds, influenza, pneumonia, wounds, digestive illness and conjunctivitis. Extend to illustrative fungal and parasitic disease, allergy, autoimmunity, chronic inflammation and abnormal cells.
- [x] Include situations where restraint and repair are preferable. Support concurrent processes and distinguish exposure, active illness and lingering damage. Document sources and abstractions. Verify that a universal attack strategy performs poorly.

### 6. Strategic resource management
- [x] Expose production queues, reserves, ongoing upkeep, projected travel time, allocation conflicts, intervention limits and useful reasons for unavailable actions. Standard controls should work without manual balancing. Advanced controls should permit deliberate allocation.
- [x] Compare consequences of different orders from identical saved states. Give users visible feedback before spending a scarce resource.

### 7. Realism and cameras
- [x] Upgrade freely licensed people, expressions, blinking, clothes, movement, buildings, interiors, crowds and weather. Credit each asset and adaptation.
- [x] Add translucent membranes, vessel pulsation, deformable blood cells, migration across vessel walls, progressive wound repair, flowing plasma, organ detail, particles, volume lighting, heartbeat and breathing.
- [x] Offer commander, organ, bloodstream, individual cell, detected pathogen, microscope, external observer and automatic cinematic cameras. Follow a single neutrophil from recruitment through retirement. Provide an exit and stable fallback when a target disappears.

### 8. Interface and sound
- [x] Prioritize the central map with collapsible panels, contextual controls, graphs, interactive routes, timeline, customizable alerts, minimal mode, colorblind-friendly cues and a touch layout. Support pause, slow observation and acceleration.
- [x] Provide Standard explanations and suggestions plus Advanced populations, resource flows, activity and history. Both read the same state.
- [x] Apply positional heartbeat, flow, breathing, muffled exterior sound, outdoor ambience, distinct deterioration and recovery cues, optional original dynamic music and separate volume controls. Test muted and low-motion play.

### 9. Persistent history and replay
- [x] Keep a dated medical record and resource graphs. Capture injuries, clotting, recruitment, treatment, repair, memory and decisions. Record seeds, inputs and versioned snapshots with bounded storage. Provide export and read-only replay.
- [x] Follow a scrape through healing across days. Replaying must preserve the live save and reproduce the same event sequence.

### 10. Lifetime simulation
- [x] Add profiles, lifestyles, aging, changing health, accumulated memory and long-term environmental effects. Support years of accelerated simulation and different histories. Validate reproducibility, performance and save migrations across releases.

## Engineering and release checks

Keep biology deterministic and independent of rendering and camera choice. Profile the browser before moving simulation to workers. For larger populations use spatial indexing, instancing, aggregate distant regions and detailed nearby actors. Maintain conservation across detail levels. Keep the static Pages build usable on modest devices.

Run node --test with Node 22.18+ and serve locally with python3 -m http.server 8000. Check desktop and phone layouts, keyboard and touch, idle progression, pause, acceleration, save and resume, asset loading, frame rate and the browser console. Publish verified changes to main and gh-pages, then confirm the Pages build and deployed files. Never assume a successful push proves deployment.

## Progress

- Planning checkpoint 29232e1. Baseline verified at f43b178.
- Milestone 1, playable physiology slice. physiology.js now drives oxygen delivery, hydration, nutrients, marrow replenishment and supply-limited energy regeneration and repair. Old v3 saves receive defaults. Innate orders compete for one reserve, natural recruitment draws from it, and marrow support accelerates replenishment. Six alert labels and severe exertion interruption are active. The host monitor and mobile activity report give causes and costs. The shared reserve represents one aggregate pool. No emergency-care visit, finite adaptive pool or individual cell tracking yet.
- Verification for this slice includes a 90-day simulation, an untreated lung illness comparison, v3 migration, resource contention and recovery tests. Desktop and phone checks cover the resource report and marrow navigation.
- Original follow-up after physiology. Implement distinct replenishing immune reserves and allocation across simultaneous sites. Prioritize automatic recruitment by need when scarce, with deterministic tie handling. Exercise a multi-site shortage and verify conservation and recovery after support. Then connect alert transitions to external symptoms and autonomous care. Keep milestones 2–10 open.

- Care checkpoint. Sustained severe stress or a critical episode triggers a period of autonomous support. The simulation restores resources gradually and continues existing local illnesses. Host monitoring shows symptoms and the exterior rig responds to low oxygen and fever. Care is represented through state and behavior. There is no hospital scene. Added test/care.test.mjs. The cloud machine was unavailable, so 18 tests ran in an isolated V8 harness with Node assertion equivalents. Browser validation remains pending.

### Integrated checkpoint after 666f5f0

- Milestone 1 is playable. Four distinct 0–100 readiness pools compete for nutrients. Innate orders also consume shared marrow. Natural dispatch ranks eligible sites by need, with an optional first-priority region and stable tie order. The six alerts trigger rest and temporary autonomous care. These are game abstractions.
- Milestones 2, 3 and 6 in progress. Eight atlas layers include illness, inflammation, damage, defenses and bones. Pinch and smooth zoom retain camera state between views. Regional priorities, blocked orders, cost displays and reserve bars use the same simulation. Organ-scale transitions, immune cell classes and true origin routing remain open.
- Milestones 4, 5 and 8 in progress. Breathing and shivering respond to host state. Existing infection sites now differ in resource drain, barrier damage, inflammation and sensitivity to overcommitment. The local panel explains these effects. Further illness families and human routines remain open.
- Milestone 9 in progress. Local saves retain 168 hourly readings and 300 dated events. History offers graphs, accessible tables, JSON download and read-only hour review. This is recorded data browsing. Reproducing exact simulation inputs and longer archival storage remain open.
- 34 tests passed using a V8 harness with assertion equivalents. Atlas checks used mocked Three.js and DOM objects. Run native Node tests, WebGL and phone checks when a cloud machine is available. Check long labels at narrow widths, pinch gestures, downloads and dialog scrolling.
- Next focus on following a deployed group through arrival and retirement, then improving the remaining camera and control options. Work solo unless Hassan requests agents again.

### Camera and controls checkpoint after 6e2028b

- Milestones 2, 7 and 8. Follow an existing dispatched group from circulation to tissue. Arrival changes camera without resetting the clock. Retirement releases the camera. Advanced settings expose readiness and cost per branch, plus supply-limited repair. Incident banners and chimes can be muted independently.
- The camera follows representative groups, not persistent individual cells. A mocked UI check exercised selection, dispatch, arrival, retirement, both settings, eight layers, history and review. Real WebGL occlusion, touch targets and audio still need browser testing.
- Next continue solo. Prioritize a real device check when available. Extend the camera path toward organ-scale transitions and explicit origins, then implement additional immune roles. Keep the graph review distinct from exact replay.

### Solo validation checkpoint

- Added a read-only push check for main. Run Node simulation tests, then exercise desktop Chrome and a phone-sized touch viewport on a local static server. The browser script covers deployment, following a group, arrival, history export, hour review, the exterior model and resume. It uses a fresh browser profile and never touches the live save.
- The development workspace still cannot start. Inspect the Game checks run before relying on browser coverage. Physical device testing is separate.

- Runner adjustment. The initial checkout treated this repository's 64-character object ID as a remote ref. Fetch the public main branch by name using a matching Git object format and check out the triggering commit before running tests.

### Group transport and focus

- GitHub Actions run 52307362484 passed all 34 baseline Node tests and Chrome checks on desktop and a phone-sized touch viewport. Native device and visual quality checks remain separate.
- Milestones 2, 3 and 6. Assign persistent group IDs including legacy orders. The map traces schematic marrow or lymph origins into the heart and out to tissue. Preview duration, follow by ID, check duty or retirement and return to the group from the map. Focus smoothly frames the selected anatomy. Artery and vein overlays isolate the two vessel meshes. This is a symbolic circulation path, not vessel-by-vessel hemodynamics.
- 36 checks passed in the local V8 harness, including origin, arrival, save compatibility and retirement. The runner also checks the new layers, focus and origin label.
- Next implement additional autonomous responses, regulation and immune learning. The organ-to-cell camera transition still needs finer intermediate geometry.

### Local regulation and seasonal exposure

- Transport revision a1b3fae passed the hosted desktop and touch checks and deployed to Pages. The local network now adds one focused assignment independent of triage priority. Surveillance trades energy and inflammation for recognition. Repair competes with priming for resources. Regulation calms irritation but can slow clearance.
- Milestones 3–5 and 7. Early antiviral patrols, pollen-driven mast and eosinophil responses, and regulatory feedback influence tissue state. Local signals shows activation scores and a shared priming progression. Illustrated tissue actors include pollen and platelets. Weather affects outdoor activity costs and exposure without location triggers. The calendar uses compressed seasons. No individual lymphocyte lineages or independent antibody classes yet.
- 40 V8 checks including regulation, pollen, injury repair and climate determinism. Keep verifying with the hosted runner. Next add exact bounded decision replay alongside the historical sample browser. Keep saved data private.

### Recorded decisions and comparison

- Revision 8820d55 passed the hosted Game checks. Added chronicle.js for milestone 9. It replays accepted user inputs at integer minute boundaries from versioned snapshots. Keep eight six-hour segments maximum, checkpoint sooner at 128 inputs, and exclude nested tapes and graph history from snapshots. Old saves start recording when resumed. The history download contains summaries and events, not simulation snapshots.
- Compare decisions shows the recorded body vs. a copy that skips new inputs within that interval. Prior commitments remain in both. This is a gameplay comparison, not a causal medical prediction. The game clock remains paused during review.
- 43 V8 tests passed, including order timing, reconstruction after JSON reload, bounded state and unchanged live data. If simulation rules change, increment the replay rules version and retain historical graphs.
- Next extend independent daily routines, different user-selected lifestyle profiles and long-run outcomes. Continue camera, anatomy and illness work from the open checklist.

### Independent lifestyles and long-term history

- Replay revision dabd8bb passed all 43 Node tests, both Chrome layouts and the Pages build. Milestones 4 and 10 now have three local timelines with separate routines, decisions and archives. Keep the original version 3 key for Pinewater. The other profiles use their own suffix. Confirm replacement per profile and prevent switching away if saving fails.
- Track exertion, stress, sleep quality, time receiving care, average health, deployments, and up to 36 previous 30-day summaries. Sami starts at 26. Every 365 simulated days his age advances and the repair modifier changes slightly. These scores and rates are game design choices. Rule version 2 starts a new decision window while preserving graphs.
- 47 checks passed in V8. The browser test now switches profiles and checks save isolation. Next add faster observation with a way to interrupt it, verify year-scale runs and improve the before-deployment view of scarce resources. Family relationships, vaccine records and accumulated environmental effects remain open.

### Compare orders and observe longer periods

- Revision df66687 passed all 47 Node tests, including lifestyle migration and archiving. Desktop and touch checks switched profiles and verified the original save stayed intact.
- Milestone 6. Preview an order projects the next three hours on two copies of the current body. Compare one deployment or support action against waiting, see exact immediate draws, travel and duty, and flag other active sites that would lose access. Only Issue this order or a normal live action spends resources. A different decision can change later events. Readiness replenishment is still continuous, without explicit production queues.
- Milestone 10. History → Life summary → Time lapse runs every minute for one day, a week, 30 days or a year, with cancellation, periodic saving, automatic pause on severe alerts or care and a final summary. A hidden tab suspends it. No automatic catch-up between visits.
- Four additional checks passed in V8. The full simulated year on seed 756 kept scores bounded, twelve 30-day summaries and a JSON save under 500,000 characters with recording. The final interval still reproduced after reload. This is a single long-run regression case. Benchmark physical devices and more seeds before calling the lifetime milestone complete.
- Next improve scale continuity and camera controls at the selected tissue, plus missing anatomy and resource layers. Keep every close-up tied to simulation state.

### Resource overlays and close-up cameras

- Revision 83ab3ed passed all 51 Node checks and both Chrome layouts, including order projections and a day of automatic observation. Milestones 2 and 7 now have an organ emphasis layer and four shared-resource overlays with game units and dashed warnings. There are 15 layers. Whole-body readings are labelled at one anchor each. No fabricated per-tissue gradients.
- Tissue cameras include a resident macrophage, a detected particle and a separate illustrative 3D view of matching antibody tips at a surface. Recognition gates the illustration. Clearance or replacement returns to overview. Drag angles survive view changes and the low-motion setting bypasses interpolation. The cell and particle are visual representatives of populations.
- Two additional V8 checks cover resource readings and camera availability. Hosted tests exercise all new layers, follow a resident and render detection and binding on an isolated body. Verify the latest Game checks and Pages build for release status.
- Still open for milestones 2 and 7 are a continuous whole-body to organ transition, muscle and nerve assets, richer tissue geometry and a cinematic observer. Check visuals and performance on real mobile devices. Continue the other open items above, including true production queues, vaccine and family history and immune subtypes.

### Regional zoom, anatomical landmarks and observation

- Milestones 2 and 7. Add original mirrored nerve and muscle geometry to the atlas. These are schematic landmarks with a separate legend for each of 17 layers. Resources remain systemic. The new overlay geometry loads on first use. Anatomy reference in SCIENCE.md.
- Zoom up to 9×, approach the selected region before changing scale, preserve the return orientation and use instant camera cuts for reduced motion. The tissue scene is a separate model joined by a transition. The map now animates breathing and heartbeat. The vessel wall pulses, red cells deform and arriving groups arc out of the vessel.
- Settings now offers a cinematic observer that follows the most active region through map, organ focus, recruitment, tissue and outdoor life. Exit restores the previous selection, camera mode, surviving target and speed. Slow observation runs at ¼×. Hosted checks cover observer entry and exit and selection of both new overlays.
- The real-device visual review and microscopic-to-organ alignment still need checking. Next connect production allocation and the adaptive populations to the same replayable state.

### Production, distinct memory and matching activity

- Milestones 3 and 6. Added adaptive.js. Aggregate helper, cytotoxic, B and plasma activity now drives a delayed response with distinct IgM, IgG and mucosal IgA. Complement contributes to clearance. Matching B and T memory decays separately and repeated encounters can extend recall. These are abstract activity scores. Existing memory saves migrate on the next encounter.
- Added a four-job queue with replenishment targets. Advanced players can shift up to 45% of other active production. The total produced and nutrient debit are conserved. Standard players see automatic replenishment, upkeep and time estimates. Queue changes are recorded in replay rules version 3.
- 52 V8 tests passed excluding the four longer planning tests. First hosted observer check on e5a1597 passed Node and reached the observer exit on desktop but its last selector was invalid. Fixed the test to wait for hidden state and added queue coverage. Require a full rerun before deployment.

### Community, clinical history and noninfectious processes

- Revision 8a8a23c passed the full Node and both Chrome checks and deployed successfully. Milestones 4, 5 and 10 now include autonomous swimming, workshop shifts, family contact, team activity and clinic visits. Relationships affect stress. The host carries environmental exposure and accumulated strain between days. Flu vaccination can produce delayed recall. Old profiles gain empty visit history without replacing their original clocks.
- Fungal and parasitic events, sterile flares, lingering inflammation and abnormal cells now have distinct responses, condition labels and hints. Field guide models and SCIENCE.md describe the abstractions. The existing one-pathogen-per-site constraint still applies. An independent saved random stream controls community choices. Replay rules version 4.
- Milestone 7 adds original cutaway environments, animated swimmers, visits and additional bystanders from the existing CC0 rig. Stage changes are discrete. Hiker copies share the same source character. Facial animation only runs if a model exposes suitable morph targets. No claim of anatomical facial realism.
- All 60 simulation tests passed in the V8 harness including the year regression. Added Chrome coverage for activity poses on an isolated host. Next address audio controls, response cues, interface modes, cinematic continuity and further visual verification.

### Listening, accessible controls and camera return

- 048e27b passed 60 Node tests and both Chrome layouts. The single-year regression took 6.37 seconds in Node on the hosted runner. A new test compares a second year in one pass against a reloaded copy advancing one day at a time, starting from an older tape.
- Milestones 2 and 8. Returning through the map restores a valid tissue close-up. View changes use shared region state and preserve live tracking when applicable. Reduced motion skips interpolation. The map has a panel toggle plus high-contrast symbols and route patterns. Notifications have a configurable minimum severity, with separate escalation and recovery sounds.
- The original Web Audio engine now mixes heartbeat, flow, breathing, wind and optional synthesized harmony with independent effects, body, outdoor and music levels. Pulse and breathing reflect the current host. Stereo placement is relative to the selected landmark. Exterior sounds are filtered inside. The optional adaptive pad defaults to silent. Added Chrome checks for the mixer, minimal mode, camera return, contrast and mute.
- Next verify motion-enabled playback, multiple years and retirement, enrich external gestures and work through the outstanding realism checks.

### Long-run and camera validation

- c0a8c6f passed all 61 tests and both Chrome layouts including mute, the threshold selector and reduced motion. Node took 19.83 seconds for the complete migration and two-year comparison, which simulates year two twice. Daily reload-equivalent stepping and the uninterrupted timeline agreed. The check covers a synthetic older version 3 state and two years, without claiming unlimited hardware performance.
- Milestones 3, 4 and 7. External posture now reads wound, breathing and fatigue scores shared with the monitor. Check those signals across seven days. Group identity now determines patrol position even when nearby groups retire. The tests follow a representative neutrophil cohort from marrow through circulation, tissue and retirement alongside a cleanup group. The camera renders one representative per group. No individual cell genealogy.
- Add soft volumetric light scattering, partial membrane transparency, deformation during vessel exit, eosinophils and abnormal-cell markers. Exercise a fixed local fixture with Chrome motion enabled alongside the touch and reduced-motion suite. Remaining checks include rendered appearance and facial and wardrobe details. Real hardware testing remains separate.

### Render review and character detail

- Revision df3ece4 passed 63 Node tests, desktop Chrome, a phone-sized touch context and a motion-enabled renderer check. Inspected the actual desktop map, tissue, outdoor and phone frames. The map was retaining its temporary 8× zoom after the approach to tissue. Restore the previous map pose before disposal and check that all 15 anchors are back in view on the phone fixture. The cinematic observer also restores the user's map pose.
- Inspected the CC0 Casual Walker rig. It has named eye and jaw joints and no face morphs. Replaced the conditional morph path with joint-based blinks, eye narrowing, speech and discomfort. Restore procedural joint offsets before mixing each frame to prevent drift during pause. Add winter and sports hats, rain and snow, house trim and porticos. These are stylized adaptations of freely licensed assets. Hiker copies are variants of the same model.
- This completes the ten milestone feature checklist at the game's representative scale. A checked item describes an implemented gameplay feature. Real phone GPU performance, native mobile browsers and the subjective quality of every animation remain separate validation work. The final build must pass Game checks and Pages deployment before publication is confirmed.

### Release validation and renderer budget

- Revision a0a0809 passed all 63 Node tests and the motion, reduced-motion and touch Chrome checks. Pages run 52476982248 succeeded. Inspected winter clothing and verified that all 15 pins fit on the returned 390 × 844 map. Software WebGL on the hosted runner sampled 6, 3, 1 and 7 frames per second on the body, tissue, outdoor and phone scenes respectively. Short paused-camera samples are diagnostic, not consumer GPU benchmarks.
- Restrict detailed tree meshes to the camera frustum and nearby areas. Distant canopies and trunks use two instanced batches per species. Hide outdoor geometry inside venues. Apply a lower pixel and background mesh budget on software WebGL. These edits leave host state, coordinates, event generation and time unchanged.
- Save the four fixture renders as a seven-day Game checks artifact instead of embedding images in logs. Record actual WebGL calls and triangles, check non-blank renders, keyboard pause/resume and clock consistency across camera changes. Future releases should repeat the same checks and verify gh-pages against main. Physical-device profiling remains unverified.

### Strategy redesign kickoff

The previous release felt like administrative work. Committed a modular design covering the battlefield, scarce resources, direct tactics, discovery, Sami’s long-term life and cinematic feedback before implementation. Keep version 3 timelines and migrate new fields when loading.

### Body command and competing fronts

The standard layout now hides both permanent report columns. Select a region to open contextual orders. Three gauges cover energy, marrow and recovery. A policy controls containment or protection and standing patrols continue independently. A transfer preserves the group's identity and duty deadline. The confirmation shows the original site's coverage and the travel cost. Time and stamina limit redeployment.

Eleven targeted JavaScript tests passed including two-front outcomes, replay and fatigue. Chrome also exercises policy switching. Tactical orders have a simulation implementation. The interactive battlefield controls follow next.

### Direct tissue commands

Select arrived representatives by pointer or by group, drag a stroke or tap Move and a destination. The ground projection feeds the minute simulation. Hold the barrier, shield tissue, surround with two groups, rally patrols or withdraw for a local cooldown. Macrophages visibly close around particles. Recognition, duty, costs and simulation time stay independent of rendering. On the atlas, trace or select a destination for a transfer. Blood flow constrains the trip through the heart. The trace chooses an endpoint, not a custom vessel through arbitrary anatomy.

Four deterministic tactics tests passed, including group replay and the clearance versus damage tradeoff. The hosted browser suite now tries a mouse stroke, touch positioning, route targeting and cancellation.

### Recognition in stages

New encounters reveal a disturbance, a broad class at 18 evidence and an identity at 60. Surveillance triples the rate while supplied. Local defense continues during investigation. Matching cell readiness runs on a separate clock. Familiar contacts benefit from immune memory. Old saves retain previously visible identities. Early clearance removes the unknown contact.

All 21 discovery, observation and simulation checks passed together. The tests now verify limited knowledge on arrival, eventual identification, early clearance, energy costs and replay at an earlier minute. The tactical release also passed both hosted Chrome layouts.

### Days by the lake

Sami builds boats, trains with Noor and hopes to launch Juniper with his sister Lina. Workshop time, family visits and club practice drive the story. Fatigue and acute illness can interrupt an activity. His own schedule resumes the plan after recovery, around meals and sleep. The human camera opens a diary of up to 16 recent moments. No objectives or rewards gate the timeline.

Ten story, lifestyle and replay tests passed, including a delayed shift after a save, a career change, the launch, and migration without losing age or contact history.

### Cinematic response and integrated play

The clock drives discovery, arrival, escalation and recovery cues. The idle map can focus an emergency for 3.2 seconds and temporarily run at 22% of the chosen rate. Interaction cancels the shot. Motion preferences, zoom, route drawing, following, other cameras and menus prevent takeover. The map traces each traveling group with a moving trail. Simulated tissue damage and inflammation tint the local lighting. The optional synthesized tension layer shares its start and playback rate with the heartbeat. Existing sound settings and the silent default for music are preserved.

Nine new checks covering the last three modules passed in V8. Hosted Chrome rendered the four test scenes for review and passed the desktop and touch flows on the discovery revision. Software WebGL samples ranged from 2 to 8 fps. These are runner timings, with no measured hardware GPU or physical phone speed. All modules are implemented. The release gate is the complete simulation and browser suite on the integrated revision followed by a successful Pages build.

## Living body overhaul

[Second strategy playtest and nine development modules](plan/living-body/README.md) · baseline 47d90dfd. First address positional combat, then the map, autonomous defense, enemy behavior, balance, the world, relationships, lifetime and cinematics.

### Positions drive combat

The same moving fronts now supply the microscope and hit tests. Responders approach targets, guard, pursue or form lines. Surround bonuses require real contact on opposing sides. Select groups by rectangle or individual tap. Three new cell models represent helper, plasma and regulatory activity. The camera follows the shared coordinates through vessel exit, strike and engulfment. Each actor still represents a population.

Six tactical tests passed together including a center-versus-flank comparison, shield tradeoff, pursuit and deterministic replay. Rules version 8 replaces prior decision windows and retains the saved host.

### Territory, movement and direct orders

A contour on each affected tissue shows pressure, breach, defense and repair. Up to 2,688 circulating particles follow the anatomical routes in high quality. Standard and software modes use smaller batches. Zoom beyond 9× to cross into cellular view. The transition connects distinct models across scale. Drag cells from the map tray to a marker or its label, or deploy by keyboard. Patrols respond to large open wounds and approach from the site’s own direction. The optional quiet clock accelerates on the map and yields at the first active minute.

The hosted eye test found that adding a group changed the angle of an unrelated automated responder before arrival. The direction now depends on the site for those patrols. Thirteen course and tactics checks passed after the fix. Fifteen timing, reserve and tactics checks passed together. The Chrome suite now exercises direct mouse and touch recruitment.

### Counterplay and repeatable balance comparisons

Uncovered colonies, concealed cells, anchored patches, large targets and sterile inflammation have different costs. Each contact allows one early barrier action. Pursuit and encirclement spend more energy. Regulate, repair, crew placement, Surveillance and recognition now compete for supplies. Pause now flushes the current save, including automated arrivals since the previous autosave. The desktop drag test had detected a stale count before dispatch.

Twenty paired tests passed. With checks/balance.mjs at this checkpoint, 32 first days gave 12 systemic events by day count hands-off, 3 with repeated basic orders and 0 with class-aware decisions. The two active approaches spent 236 and 261 deployments respectively. Their lowest body scores were 88.62 and 92.14. Seed 81 lung load at minute 126 was 46 with Surround and 62 with the old center move. These are game fixtures, not a broad difficulty or health claim. Rerun on the final revision.

### The workshop and the people who return

Juniper’s curved frame, cedar strips and seats are built into Sami’s workshop. His bench now has drawings, tools and a lamp. A print, model boat and relay keepsake furnish the home. Eye movement, glances, wrist detail and a pencil are attached to the existing rig. Color and stature distinguish visitors using the same licensed companion base. Hospital care puts Sami in a bed with rails, an animated monitor and family visits. Missing a club run affects his team relationship. His contacts affect invitations after discharge and later club activities.

Fourteen lifestyle, community, diary and care relationship tests passed. A former test assumed that simulated sleep totals always reflect bedtime even with different illnesses and walks home. A paired check now holds health, location and time constant at bedtime, alongside the two-day save comparison. Visual testing includes the workshop and a visit in care. The rig and environments are still stylized.

### Childhood through later life

Growing up uses a fourth browser slot beginning at age ten. School, social time, stature, bedtime and reserve renewal change with age. The adult schedule begins at 18. In later life repair and reserve turnover slow. A deep injury records one scar on recovery and can affect later repair. The tissue view and region panel show this history. An optional birthday observation can continue through urgent care. Ordinary time lapse still stops for a severe event. Each year retains 365 simulated days. Old slots still begin at 26.

Thirteen life, relationship, production and age checks passed together. The new Chrome flow opens the childhood save, starts and cancels birthday observation and returns to the original save. Life stages are stylized with scaled rig proportions and postural changes.

### Arrival, impact and relief

An idle map can briefly focus a wave of reinforcements. A followed group eases through vessel exit even at high speed. Input, reduced motion and the optional setting gate the effect. Tissue rings show whether each pocket is covered and a selected fighter’s line marks contact. Synchronized rush, engulfment and impact sounds use spatial panning. A soft light follows recovery and heart and flow levels follow alert state. The existing zero music default remains. Menus quiet the sound bed.

All 13 targeted tactical, age, pressure and cue checks passed. The 96-day comparison across three strategies reproduced the same balance results after lifetime changes. Hosted Chrome passed both recruitment drags on the workshop revision. Reviewed desktop anatomy, tissue, workshop and phone shots, then moved the lumber away from the hand plane. The scenes are representative cutaways. The route follows actual game splines with decorative traffic and a camera transition between scales. Software WebGL timing is not a physical device benchmark. The release gate remains full hosted tests and Pages deployment.

## Continuous country

[Seven-module world plan](plan/continuous-world/README.md) · baseline f744f873. Replace the segmented internal presentation with one navigable strategic landscape and a body minimap. Keep the underlying timeline, agents, commands and outside life.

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

### Plan The Living Battlefield in ten modules

[The Living Battlefield](plan/living-battlefield/README.md) extends the layered map from direct cell orders through persistent injury history and release checks. Preserve existing saves, independent daily life and the continuous camera.

### Add field orders, local tradeoffs and persistent incident records

Modules 1, 5, 6, 7 and 9 now have a playable first pass. Tap a defender for radial orders, distribute groups with Sweep, tap a pocket to intercept, draw a Rank or Loop, spend recovery to Mend, or trade fatigue and tissue damage for Surge. Unopposed bacterial pockets can develop a film. Local surveillance affects abnormal growth. Life summary links back to recent defenses. New saves preserve incident records, and earlier hosts begin a rules 13 replay window. Seventeen focused tests passed, including a 1,200-minute two-site comparison. Rendering and integration checks follow.

### Build living habitats, wound repair, graphics tiers and regional audio

Modules 2, 4 and 8 add instanced habitats, refracted light on the tissue floor, a plug of platelets and fibrin across the breach, escaping red cells and collagen at the closed site. Four graphics tiers adjust resolution and particle density. Location and danger shape the mix of pulse, breathing and flow. Depth tests passed. The initial desktop playthrough also showed that the large alert ring and duplicated actions compete with the fight. Refine those with the animated cell pass.

### Animate defending cells and simplify direct field commands

Modules 3 and 7 add directional membrane deformation, visible nuclei and granules, entry compression, contact fragments, helper and plasma signals, memory markers, fungal branches and film. The wheel stays near the selection with an offset for the phone map. More reveals the full toolbar. The field guide explains costs, formations and slow play. Reviewed a paired lung and wound scenario at desktop and phone widths. Added desktop and touch checks for Sweep and graphics settings.

### Finish The Living Battlefield with quick deployment and balance checks

Version 6.0 implements [the ten modules](plan/living-battlefield/README.md). Deploy now calls defenders or the local barrier directly in the field. Details retains the full regional controls. Vessel walls pulse and the return lanes flow toward the heart. Four [controlled comparisons](plan/living-battlefield/10-balance.md) matched their reloaded copies over 3,600 simulated minutes. Added a legacy wound and history limit test. [Run 52537525537](https://github.com/hassanraza-ai/Immune_system/actions/runs/52537525537) passed 104 tests plus desktop and emulated touch on the preceding commit. The release check also exercises the quick deployment bar. Publish the exact tested revision, then verify live assets. Retain existing hosts and begin a fresh replay window for older saves.

### Keep the same anatomy through close zoom and move messages to the edge

The overview and close camera share the same projected anatomy, including limb outlines, organ shapes and airway branches. Camera bounds and terrain drops use the outer mesh. A close camera compresses depth for playable battles. The simple terrain remains available if the anatomy archive fails. Added fine vessels, fibres, villi, tissue shading and air sacs attached to the atlas. Distant triangles are skipped during close exploration.

Event messages and order confirmations share one non-interactive corner slot. Confirmations take priority and messages expire while paused. Reviewed the lung, hand, skin, gut and cortex at multiple scales and checked the alert slot on desktop and emulated touch. A fixed-camera reference at distance 110 matched the previous image byte for byte. Ten focused tests passed, including new checks for surface registration, airway attachment, culling and stable detail. No simulation or save changes.

### Plan The Endless Watch before implementation

[The Endless Watch](plan/endless-watch.md) defines the rolling mission system, command powers, tactical forecasts, living tissue visuals, controls and release checks. This commit contains the plan only.

### Build rolling watches, command charges and replayable field powers

The mission director selects eight objective types from visible conditions, rotates quiet watches, measures continuous holds, grants bounded charges and records the latest twelve results. Reserve pledges, accelerated arrivals and relief are replayable under rules 14. A shared pocket trajectory supports tactical forecasts. Seven focused tests passed including the unchanged-host comparison, as did fourteen existing command, planning and replay checks. The director remains dormant until the play interface starts it in the next module.

### Launch The Endless Watch with field missions and reactive tissue

Version 7 implements the [five-part plan](plan/endless-watch.md). A ninth objective asks players to shield tissue when pressure persists. The gold control, minimap diamond, paused briefing and compact mode share one continuous map. Dotted paths forecast mobile pockets. Injury, inflammation, contact, shadows and relief have local visual effects. Existing hosts join on entry and use rules 14 for new replays.

Nine mission tests passed. A Chromium phone playthrough completed a patrol with Rapid response and a reserve pledge, earned 45 XP, then resumed with the same win. Desktop and emulated touch checks covered a contested lung, target navigation and Relief. Added automated browser coverage for the briefing and compact mode.

In a controlled 120-minute comparison using seed 5127, a resting host began with a 30-point forearm opening and 42 load. Natural defenses ended with 47.6 load and 100 energy. Immediate barrier use closed the opening by minute 40 and ended with 42.0 load and 93.5 energy. An accelerated macrophage patrol ended with 36.0 load and 83.2 energy. These game outcomes illustrate the choice between closure, clearance and reserve. Publish the tested revision after the full browser suite passes.

### Check route eligibility before confirmation and verify the deployed cohort

All 118 local tests and the desktop run passed. The first hosted phone run timed out waiting for the follow camera after a transfer. The test selected the last matching cell from a random population and gave no transfer diagnostics. Both layouts now use a repeatable resting host and track the deployed cohort ID through arrival and transfer, asserting its destination and unchanged duty deadline. The route picker also explains ineligible transfers before confirmation. This leaves the actual transfer cost, capacity and travel rules intact.
