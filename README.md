# Immune System

[Play in your browser](https://hassanraza-ai.github.io/Immune_system/)

Sami lives his own life. You direct the immune response. Follow him through a day in Pinewater or stay inside the body and watch his tissues change. Both views share one simulation and one history.

See the [development roadmap and handoff](ROADMAP.md) for current progress, tests and remaining work.

## The Endless Watch · version 7

**Open the gold Watch control** beside the resource gauges. Each mission comes from Sami's current condition. The briefing pauses the clock. Tap **Go to** to reach the tissue marked with a gold diamond on the minimap, or send help directly from the briefing. If you prefer to free-play, minimize the control at the bottom of the briefing. The world keeps running either way.

1. Reach the target shown on the first line. A quiet watch asks for a group on site. A visible threat can interrupt it without costing your streak.
2. Keep the target met for the displayed hold time. Losing control restarts that timer. Use the clock controls to slow play or speed up the wait for a group.
3. Intervene at the target or have a player group stationed there to earn credit. A natural recovery is recorded without points. Expiry resets the streak and leaves the body alone. The next watch starts automatically.

| Watch | Try this |
| --- | --- |
| Stand watch | Send a macrophage and keep it on site. |
| Trace the signal | Activate Surveillance to identify a contact. |
| Seal the breach | Trigger the barrier or order Mend near the opening. |
| Turn the tide | Lower local load. Select defenders to see a dotted 30-minute projection of moving pockets. |
| Close the gaps | Split groups with Sweep or collapse the threat to one pocket. |
| Protect the tissue | Select an arrived player group, choose **More → Shield** and hold the line. |
| Cool the flare | Use Regulate to reduce inflammation. |
| Rebuild tissue | Try Repair and direct a macrophage to Mend. |
| Stop expansion | Choose Surveillance against abnormal growth. |

Patrols award 25 XP and other wins award 40 XP. Each consecutive prior win adds 3 XP up to 15. Within the first 30 simulated minutes, before the hold begins, pledge to keep at least 40 energy for an extra 20 XP. Spending below 40 forfeits only that bonus. Each 100 XP advances your rank. Difficulty increases through rank six. Ranks and new watches continue indefinitely. The briefing keeps the last twelve results for this profile.

You start with one charge and earn one per win, up to three. Each power costs one. Use **Rapid response** to halve the remaining travel of your next eligible group without extending its duty. **Relief** takes up to 30 fatigue off each stationed player group and protects tissue for 60 simulated minutes. Both powers are game mechanics. Open the briefing while at another tissue to use a power there.

Watch the tissue react as a fight develops. Warmer pulses mark inflammation, darker patches reflect injury, amber ripples mark contested pockets and a cyan shell signals relief. The layered atlas and minimap stay registered across zoom levels. Existing hosts keep their saves. A fresh decision replay window starts under rules 14.

[Update plan](plan/endless-watch.md) · [Mission tests](test/watch.test.mjs)

## The Living Battlefield

Start or resume, tap **Close up**, then **Deploy**. Send a neutrophil or macrophage. A group takes time to arrive. Select an arrived defender directly or press **All → Orders**. The **?** in the field bar explains the tradeoffs and offers quarter speed. **Details** opens the full region controls. The simulation runs continuously while you move around.

| Goal | Field action |
| --- | --- |
| Choose a pocket | Select defenders and tap the coral target. Mint indicates contact. |
| Cover several pockets | Choose Sweep to divide the force. Pursue concentrates on the leading pocket. |
| Flank a colony | Choose two or more groups and use Flank. Allies must reach opposite sides. Use a macrophage to weaken a persistent film. |
| Block a lane | Select multiple defenders, choose Rank and drag between endpoints. |
| Patrol continuously | Choose Loop and draw a path. The last point connects to the first. |
| Repair a breach | Mend takes the selected groups out of combat and spends recovery. Macrophages contribute the most. |
| Get a short attack boost | Surge spends 5 energy and 3 recovery per group. Contact during the burst adds local injury and inflammation. Allow 75 game minutes before using it again. |
| Follow a unit | Select one defender, open Orders and choose Follow. More reveals additional commands including Withdraw. |

Try **Layers → Inspect tissue section** on a fresh cut. Follow the blood, clot, fibres and closing gap. To revisit resolved incidents, open **Sami’s life → diary caption → Life summary → Past defenses**. Recent defenses preserve the location and outcome. Returning shows the site as it is now.

Graphics presets under Settings range from Economy to Ultra. The sound mix responds to location, alert level and injury. All profiles keep their existing saves. Old replay segments restart under the new rules.

[Ten development modules and verification results](plan/living-battlefield/README.md)

## Explore the layers

Open **Layers** in the upper right. Drag **Peel back** to uncover structures, change each layer’s opacity, or press **Solo** to isolate it. Press Solo again to restore the combination. **Reset** restores the defaults. The separate map legend and overlays still show strategy information.

Try **Overview → Layers → Organs → Solo** and zoom toward the lungs. Return to the full stack with **Reset**. Choose a combat location and use **Layers → Inspect tissue section** to fly to its lining. Zoom back, pan, or follow a group to leave the section. In a skin injury, the gap narrows as the wound heals. On a phone, close Layers to get the full map back.

The seven controls cover barrier, muscle, skeleton, organs, blood vessels, lymphatics and nerves. Zooming in keeps the same anatomical outlines and gradually compresses depth for field orders. The camera, minimap and close terrain use the same outer mesh. Fine vessels, connective fibres, intestinal villi and branching cells appear nearby. If the anatomy archive fails to load, a simpler terrain remains playable. Event messages and order confirmations share the upper-left status area. The [anatomy expansion plan](plan/continuous-world/08-depth.md) lists the changes and checks.

## Continuous body world

[Seven development modules and release checks](plan/continuous-world/README.md)

Start in the lung basin. Drag or use **WASD** to pan. Zoom with the mouse wheel, pinch, **R/F** or the bottom buttons. Turn with right drag, Shift-drag or **Z/E**. **Home** and **Overview** pull back to the whole country. **Close up** flies to the selected site. **Flow** centers on its blood supply. The same world, units and clock stay active at every scale.

Tap or drag the human minimap to move. Its white arrow shows the camera heading, the pale outline shows the visible area, and green dots follow your groups. Tap the inset title to fold it. Select a region label to open orders. **Redirect → group → Follow group** travels with a defender, including its arrival. Drag the terrain to regain control. Use the magnifying glass to track a resident or observe a detected contact.

Drag **Neu** (neutrophil), **Mac** (macrophage), **Ab** (antibody) or **T** (killer T cell) onto a tissue or its name. Prices are in energy. You can also drop on the minimap. Orange marks a wound, yellow marks an early signal or repair, and red marks an active infection.

At close range, tap **Select** and draw a box. Coral rings show uncovered pockets and mint rings show contact. **Pursue** tracks a moving target. **Line** holds an interception line. **Surround** needs allies within range on opposite sides. The same positions govern the fight when you leave the view. An early barrier action can be spent once per contact. Save energy for later decisions.

**Settings → Speed through quiet hours** accelerates an idle 1× body map to 20× until activity returns. Follow a traveling group for a brief arrival shot. Emergency and arrival slow motion can be disabled. Details and the repeatable balance comparison are in the [nine-module plan](plan/living-body/README.md).

## Take command

Select an active region to deploy cells. **Policy** changes the default tradeoff between clearance and repair. **Redirect** moves an arrived innate group to another tissue through the heart. Check the travel time and home front before committing. Click the energy, marrow and recovery gauges for reports. Advanced mode keeps detailed readings available. See [the strategy plan](plan/README.md).

### Read the situation

In dim areas, early contacts can go undetected. Patrols, lymph support, memory and local surveillance improve coverage. The Lymph overlay shows watch estimates. A **?** marks an unresolved contact. Leave resident cells on watch or select **Investigate** to spend energy on faster evidence. Surveillance stays active until you change Local signals. Identifying a threat and preparing a matching defense have separate clocks.

At close range, select an arrived cell or **All**. Draw a route or tap **Move** and a destination. Hold a breach, shield fragile tissue, bring two groups together to surround a threat, rally local patrols or withdraw a tired group. Each fighter represents a cohort. A transfer on the large map follows circulation through the heart.

Tap the short caption in **Sami’s life** to see what he has been building and which plans he has returned to. Escalations can briefly focus an idle map. Any input takes over. Toggle the feature under Settings, or enable the optional pulse-synced music under Sound and alerts. Existing saves keep the host and history. Changes to simulation rules start a new replay window.

## Start watching

Choose **Start simulation** to begin in the lungs. **Observe Sami** shows his daily routine. He walks, works, meets a friend, eats, rests and sleeps on his own. Time, health and activity influence what happens next. Exposure risk is independent of map coordinates. A scratch may heal without infection, microbes may be cleared during incubation, and several sites may need support at the same time.

The clock keeps running while you change views. At 1× each second represents three simulated minutes. Use 5× or 20× to follow quieter stretches of the day. Pause to inspect the body and queue orders. Menus and background tabs suspend simulation time. Saving and resuming happen in this browser. Choose **Settings → Start a new simulation** to replace the current history.

## Inside the body

- **Overview** labels 15 regions. Zoom into the landscape for route labels, moving forces, infections and tactical positioning. You can cross the entire country without opening an orders panel.
- **Sami’s life** follows his independent routine outside. Return with **Overview** to restore the internal camera position.
- **Deploy response** sends reinforcements to a region. Neutrophils target bacteria and macrophages help clear debris. Antibodies and killer T cells need recognition time. Memory can shorten that delay on a later encounter. Resident defenses and inflammation-driven recruitment continue without input.
- **Organ support** lets you prioritize circulation at the heart, cell production in marrow, antigen presentation at lymph nodes, complement at the liver, blood filtration at the spleen or temperature regulation in the brain. Fever responds to inflammation and increases energy demand.
- **Host monitor** tracks body health, immune health, recovery, energy, temperature and alert level. On narrow screens tap the temperature for the activity log and use **Respond** to open the selected region.

Space pauses or resumes. Keys 1–4 send the corresponding response and Q activates the regional defense. Open the book for help and the illustrated field guide.

## Body resources

Click the resource panel under **Host monitor**, or tap the temperature on a phone. Inspect oxygen delivery, hydration, nutrient availability and marrow reserves. Each reading is an abstract score out of 100. Lung illness affects oxygen delivery, digestive illness reduces uptake from meals, and fever increases fluid use. Sami eats and drinks on his own. Limited supplies slow energy regeneration and tissue repair.

Recruiting neutrophils or macrophages draws on a shared marrow reserve. Check the cost beside each order. Natural recruitment also consumes a small amount. Inspect **Marrow** to accelerate production. The host can interrupt strenuous activity when his condition becomes severe or critical.

## Models and simulation

The external scene uses animated [tevy models](https://tevy.dev/models). The continuous map and anatomical reference viewer use geometry from [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html), © The Database Center for Life Science, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [credits and adaptations](THIRD_PARTY.md) for all sources and licenses.

This is a learning game. The internal world combines selected anatomical meshes with procedural tissue, compressed depth, schematic transport paths and enlarged cells. The lung envelopes, spleen, muscle bundles, nerve paths, air sacs and sections are illustrative. The peel control changes visibility without changing injury, coverage or treatment. The actual clock continues unless paused. The body model has nine local sites and six support regions. Each local site tracks one pathogen type at a time. Cellular views visualize these regional values at enlarged scales. Event rates, travel times, resource costs, immune memory duration and severity are game parameters. Real immune signaling is distributed. The game cannot predict individual health or guide treatment.

Read the [immune response notes](SCIENCE.md) and [guide to fever, fatigue and recovery](WORLD-SCIENCE.md) for the biology behind the simulation.

## Run locally

Use a current browser with WebGL 2. From this directory, run `python3 -m http.server 8000`, then visit [localhost](http://localhost:8000). A local server is needed for ES modules and the outdoor models. The game’s assets are bundled and no build step or account is required.

The live GitHub Pages site serves the root of `gh-pages`. All asset paths are relative. Run `node --test` with Node 22.18+ for simulation tests.

## Privacy

On the published site, **Privacy & analytics** controls the shared Google Analytics and Microsoft Clarity preference used by these GitHub Pages projects. The analytics scripts are restricted to the production URL. Global Privacy Control and Do Not Track disable measurement. Google advertising features are disabled. Clarity masks content and runs without analytics or advertising cookie storage. No game save is submitted by the game. The game works when measurement scripts are blocked.

## License

Original work is subject to Hassan Raza’s existing [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE), which includes exclusions and redistribution conditions. See [third-party terms](THIRD_PARTY.md) for exceptions.

## Following a response

Choose an atlas layer from the map menu and open the adjacent book for its legend. Use **Prioritize site** to give one inflamed region first access to automatic recruitment. Tap it again to restore triage by need. **Reserves** shows readiness by response type and replenishment options. Watch for collateral injury when several groups attack at once.

Open **History** from the activity log or the phone's temperature panel. Review up to 168 hourly samples and 300 events or download the history as JSON. The review leaves your live save unchanged. These records begin when you first run the updated game.

Use **Follow** in a region with deployed groups, then choose a group. The camera switches into tissue when the group arrives. Choose **Exit** or another view to release it. Settings also offers an Advanced interface showing reserve costs and repair efficiency.

**Focus** frames a selected region. Switch between arterial and venous layers, or choose Defenses to see arrivals. Each deployed group has a persistent number. The follow list shows its symbolic origin, heart waypoint, destination and time remaining. The number on the map control returns to the group you were following.

## Local signals

Open **Local signals** for a selected tissue. Give one region extra surveillance, repair or regulation. Surveillance speeds recognition at the expense of energy and inflammation. Repair spends nutrients to close injuries. Regulation can calm pollen irritation but can slow pathogen clearance. Balance removes the special assignment. First access to automatic recruitment is a separate decision.

Each season lasts 14 game days. On clear spring and summer days, outdoor activities can cause pollen reactions in the nose or eye, independently of infections. Hot days increase water use. In Tissue, look for gold pollen grains, purple mast cells, pale blue natural killer cells, branching dendritic cells and flattened platelets.

### Compare decisions

Open **History → Compare decisions** and move the time slider. The game reruns your recorded decisions to that minute. It also calculates what happens when you give no new orders from the same checkpoint. Existing patrols, priorities and automatic defenses remain in place. Load and damage are totals across sites. This comparison never spends your live resources.

Replay covers up to eight intervals of six simulated hours. An interval closes earlier if it reaches 128 commands. A simulation rules update starts a new replay window and keeps the older graph readings.

### Follow different routines

Open **Settings → Lifestyles** to switch between Pinewater, Trail club, Community hub and Growing up. Growing up starts Sami at ten in his own save. School gives way to the boatyard at 18. Age affects recovery and reserve production. Deep injuries can leave scars. **Sami’s life → caption → Life summary → Time lapse → Observe to birthday** lets automatic defenses handle the year, including emergencies. Stop the observation at any time. Sami chooses what to do. Trail club includes training walks, while Community hub has more social time and later nights. Each timeline has its own local save. Switching pauses the other timelines. The original save opens as Pinewater.

Open **History → Life summary** for sleep, stress, training, response time at alert level 2 or higher, care and deployments. Every 30 simulated days a summary joins the archive, up to 36 periods. Sami ages one year every 365 days. Ages, sleep quality, stress and their gameplay effects are illustrative.

### Preview and observe

**Preview an order** in the selected region shows the immediate cost and compares two possible outcomes three hours ahead. Choose **Issue this order** to commit, or close the preview to keep planning. The ordinary deployment controls still respond immediately.

**History → Life summary → Time lapse** fast-forwards the selected save by one day, one week, 30 days or a year. Every simulated minute still runs. At alert level 4 or above, or under urgent care, the clock pauses for you. **Stop here** keeps elapsed time. Returning from time lapse leaves the game paused. Hidden tabs suspend observation.

### Camera and overlays

Use the layer selector for Organs, Oxygen, Nutrients, Temperature and Hydration. The resource layers each show one shared reading near a related organ. An exclamation mark flags a low reserve or fever. The legend explains each overlay.

Use the magnifier next to the layer selector to track individual cells. Follow a resident macrophage or inspect a detected pathogen. When recognition is complete, **Antibody binding** shows a magnified illustration of a matching surface. Drag to look around. **Exit** returns to the wider tissue view. A disappearing target returns you automatically. These models are representative, with sizes adjusted for visibility.

Select **Nerves** or **Muscles** to locate these schematic structures along the limbs. For a hands-free tour, choose **Settings → Cinematic observer**. Select **Exit observer** or press Escape to return. **Slow observation** runs at a quarter of the normal rate.

**Reserves → Production and upkeep** shows hourly production and spending. With the Advanced interface you can queue up to four priorities. An active target takes capacity from other reserves until filled. Clear the queue to return to automatic distribution. Look in **Local signals** for matching cell populations, complement and antibody classes.

### Life around Pinewater

Sami can visit family, work indoors, swim, practice with teammates and attend routine checkups. The life summary includes a visit record, relationships and recent environmental conditions. A vaccination can give delayed, target-specific memory. Switching to a location never causes an infection.

New events include fungal rashes, intestinal parasites, autoimmune flares and abnormal cells. Check **Local signals** before committing groups. Sterile inflammation can need regulation, while abnormal cells respond to surveillance. A high alert alone does not identify a pathogen.

### Audio and accessibility

**Settings → Sound and alerts** controls effects, body sounds, the outdoor environment, optional adaptive music and the minimum incident level. The score starts at zero. Enable **Pattern and text cues** to add warning symbols and different line patterns. The expand button beside the layer selector collapses the map panels. Select a region to restore the controls.

The outdoor observer reflects exertion, discomfort, conversation, seasonal clothing and precipitation. Choose Overview to return to your last internal position. The 3D models are illustrative. A followed cell represents its cohort, and the camera changes scale without changing the timeline.

### Release checks

Run `node checks/run-balance.mjs` for 32 seeded first days under each strategy and five responses to the same two-front case. These numbers are game comparisons. The 32 starts are a sample, and adaptive play spends a different number of orders.

[Game checks](https://github.com/hassanraza-ai/Immune_system/actions/workflows/game-checks.yml) runs the simulation suite and local Chrome fixtures for each push to main. The scene-checks artifact keeps six synthetic test screenshots for seven days. No production save is read. Software WebGL uses a reduced detail budget. For smoother movement, enable browser hardware acceleration and try Standard render resolution.

### Direct a response

Zoom toward a tissue or choose **Close up**. Select a fighter on the ground or its name. Select more than one or choose **All**. Drag a fighter to draw a course. On touchscreens, **Move** followed by a tap also works. Hold slows spread at the barrier, Shield reduces tissue damage, and Surround needs at least two groups. Each order uses two energy per group. Groups tire, and withdrawing them ends their duty. Rally spends nine energy and five recovery on a local signal.

**Redirect → group → Trace a route** highlights circulation. Drag toward a tissue or tap its name. Review what the origin will lose before sending anyone. The route follows the vessel network through the heart. The clock continues during tactical play unless you pause.
