# Pixel Cat roadmap

Updated 3 December 2026. **Sole forward plan.** [Current state](CURRENT_STATE.md) records delivered facts; [feature contracts](FEATURE_DETAILS.md) describe current behaviour.

## Vision and principles

- Quiet companionship with substantial rest and varied, optional social and play outcomes.
- Design for the people who live with the dashboard, including partners and children who were never involved in setting it up. Ordinary behaviour should be enjoyable to watch and simple interactions should make sense without reading the editor or knowing Home Assistant.
- Give each cat its own clock, perception, mood and choices. Shared behaviour should emerge from what cats independently notice and do. Avoid scripted pairs, fixed roles and required replies.
- Stable contacts, support geometry, safe return routes and crisp pixels before more behaviours.
- Horizontal/vertical affordances stay pass-through; future solid obstacles require explicit metadata/policy.
- Preserve user artwork, provenance, exact-version receipts and unrelated HA configuration.
- No care penalties, forced reciprocal scripts, guaranteed catches or compulsory group reactions.
- Measure before adding caches, routing complexity, probability tuning or device-performance claims.

## Recommended next sequence

1. **Verify the stable upgrade.** Check v1.1.0 → v1.1.2 on a real HA dashboard on desktop and a physical phone. Check startup and view return, native entity dialogs, and pickup and drops onto shared trees. Keep [missing cats issue #43](https://github.com/Future-Surfer/Pixel-Cat-Card/issues/43) open while the original setup remains unconfirmed. Seek the result on v1.1.2, device/browser, whether the Reduce Motion notice appears, and whether the issue persists on a view containing only the cat cards. The original causes of the missing cats and blinking reports remain unknown.
2. **Improve the YAML guide.** Review the fork's [expanded examples](https://github.com/LEM-HUB/Pixel-Cat-Card-Fork/pull/7) against the current upstream options and defaults. Keep this review independent of runtime changes.
3. **Explore household interactions on the dev card.** Try the passive pointer cue and the two [household entity triggers](design/HOUSEHOLD_ENTITY_TRIGGERS.md) as separate pilots. Observe ordinary sessions and try them on a desktop and a shared touch dashboard with someone who did not configure it.
4. **Evaluate multiple cats per card separately.** The [fork](https://github.com/LEM-HUB/Pixel-Cat-Card-Fork) is a prototype for the roster work under HOME-01/HOME-02. Consider an opt-in pilot after checking identity across reorder/removal, per-cat controls, dock visibility, and editor save/reopen. The existing single-cat configuration remains supported. Review the fork's [click reactions](https://github.com/LEM-HUB/Pixel-Cat-Card-Fork/pull/8) separately, with upstream event guards and real touch testing. Procedural trees continue with artwork and real-cat traversal checks in the lab.

## Household companionship

- Use recognisable, self-contained moments such as a sleepy stretch, curious glance, or a cat proudly carrying its mouse past. Someone should be able to leave the dashboard alone and still occasionally see something worth noticing. Keep long quiet stretches and each cat's own choices.
- Let people discover an optional interaction by doing something familiar. A cat may notice a pointer, or settle after being gently placed on a tree. For touch dashboards, explore a deliberate tap on the cat separately from tap-to-pick-up and scrolling. Check that someone unfamiliar with HA can tell what happened and go back to using the dashboard.
- Keep everyday wellbeing independent of attention from people. Rest, ignoring an invitation and walking away are normal outcomes. Prefer small moments people might want to share over chores, streaks or pressure to check in.

### Passive pointer awareness

**COMP-02 pilot.** On a desktop mouse, try a short look using the existing head or body poses from at most one eligible nearby cat per cue, with a cooldown and no route search. Use viewport-local pointer movement, sample at a bounded rate and distinguish passing near the cat from crossing its painted pixels. Resting cats may ignore it. Keep separate from click attention and preserve native controls, scrolling and pointer capture. Suppress cues during pickup/drop, committed activity, Pause, editing, blocking dialogs, hidden views and reduced motion. Touch scroll should never generate a cue.

Watch for accidental responses during ordinary dashboard use and check that a busy view does no new route work. If the small response reads clearly, try optional investigation of a lingering pointer as a separate experiment. Choose one safe reachable stop with a way back and avoid retargeting on every movement.

### Household entity triggers

**COMP-02 and shared toys.** Let the household configure an optional motion sensor that gives resting cats a chance to acknowledge someone's arrival, and a separate button helper that puts a temporary toy on the dashboard. Start with existing poses and toy behaviour. Both features use read-only Home Assistant state, with no cue replay on reload. [Editor, behaviour, toy cleanup and acceptance plan](design/HOUSEHOLD_ENTITY_TRIGGERS.md).

## Behaviour Lab

**LAB-01 — Behaviour Lab.** The first version is on the HA dev Testing view. One dropdown applies a temporary focus to every eligible cat on the current dashboard view, including cats that join after selection. **Natural behaviour** is the default. **Climb and leap** resets on reload or when the last lab card is removed. Saved cat settings and everyday behaviour weights are independent of the lab.

- Selecting a focus interrupts grounded activities and wakes resting cats. A cat in flight finishes its move. The lab checks again every 2–4 seconds per cat, spreading route checks across the view. Cats take viable routes and wait when blocked. Manual pause, the card climbing setting and safe landings and return routes still apply.
- The card shows the current busy count and running totals for missing walls, missing safe routes, declines, attempts and completed landings. A safe route includes the approach, grip, landing and way home. The first HA Testing run recorded a completed climb and separate declines and route skips. Automated checks cover view isolation and resetting the focus.
- Behaviour Lab is available under **Card purpose** alongside Companion and Performance. **Yawn** checks that eligible cats receive the focus without needing a wall route. **Climb and leap** uses the face of the cat’s current card or its own visible home and aims for a different card’s top. Counters distinguish a missing face on the current card, a missing destination, a missing way home, and a route that fails the climb checks. **Scratch card edges** reuses reserved supported scratches with optional declines, contact-based completion and scoped interruption cleanup, independently of climbing settings. [Contract and validation scope](design/VERTICAL_SURFACE_TRANSFERS.md#behaviour-lab-edge-scratching).

The desktop stability/calibration batch is delivered. Evidence, measured limits and device checklist (development reference retained privately).

| IDs | Delivered | Remaining |
| --- | --- | --- |
| REL-02/03, HOME-04 | Carry/drop scroll, Pause, removed landing, dialog/hidden-home/remount/view-return checks and release-fall fixes. | Physical phone inertia/browser-bar changes and moving-toy confirmation. |
| SHIP-01/02 | Core hooks redistributed; decoded artwork unchanged; useful affordances headroom restored. | Wider HACS/distribution work below. |
| REL-01/04 | Desktop 1/5/20 comparisons; prop-control polling removed from per-frame work. | Phone/tablet user acceptance recorded; instrumented PiDisplay cost attribution remains open. |
| MOTION-05 | Measured short-takeoff candidates, flight cost/lower-bound refinement and goal-only small walking corrections; work caps unchanged. | Dense catalogues retain safe budgeted fallback; no global optimality claim. |
| MOTION-04, INT-01/05 | Three ordinary seeds showed quiet variety and completed watches; no blanket activity-weight change. | Adult/senior profile and longer/device calibration. |

WORLD-01/HOME authority foundation and reversible legacy linkage are delivered (evidence (development reference retained privately)). Size-only kitten/adult/senior V1 is delivered with independent body sizing, fixed prop sizes and a mixed-age 20-cat stress view. Movement cadence/tag pilot is delivered with planted contacts; next calibrate broader category modifiers and settling separately. Permanent resident definitions/persistence follow separately. Phone/tablet performance is user-accepted; PiDisplay and individual edge cases remain separate checks. Themes/rooms follow these foundations; new ideas remain queued.

Current deployment/limits: [CURRENT_STATE](CURRENT_STATE.md). Phone/tablet performance is now user-accepted after startup correction. Earlier hot-phone stalls also occurred after rollback; thermal throttling was not proven. PiDisplay FPS and individual mobile edge cases are not separately confirmed.

**Delivered narrow batch — ART-10 / STUDIO-09:** exact alert lying/head/tail snapshots, independent playback, quiet observation and contact-driven head withdrawal; igloo aperture alignment; random default bed styles and home mice without post dependency. [Evidence and exact receipts](../frame-studio/user-sequences/alert-lying-2026-10-18/README.md). Broader INT-05 remains open.

Tasks 1–9 now have bounded desktop implementations or design decisions. Physical-device calibration and the broader extensions below remain open.

| Task / IDs | Delivered scope | Remaining boundary |
| --- | --- | --- |
| 4 · REL-02, REL-03, UX-02 | Removed/differentially moved travel targets recover; carried toys follow easing; manual Pause survives; native dialogs and repeated remounts clean up. Late mounts cannot deadlock the shared recovery queue. | Physical Companion inertia/sticky/viewport coverage and broader accessibility. |
| 5 · MOTION-01, ART-04, ART-08 | Eight-pose departure matrix across nine scales, both facings/turns, four gaits and two stride phases; remaining alert exits preserve authored holds without replay or a sitting detour; authored back-roll and masked igloo departure. | Dedicated entrance art, broader turn/landing artistry and physical-device review. |
| 6 · STUDIO-01, STUDIO-06 | Exact review diffs; actual downloaded JSON reimport; stale-tab conflict and offline outbox recovery on isolated 8768. | Portable HTML and wider authoring workflow extensions. |
| 7 · MOTION-04 | Bounded voluntary jump/play exertion, independent recovery and quiet weighted alternatives. | Target-device and life-stage calibration; no compulsory rest. |
| 8 · INT-05 | Quiet watching from recent observed evidence; independent cooldowns/ignores; bounded existing perception. | Shared curiosity/group participation remain later. |
| 9 · WORLD-01, HOME-01, HOME-02 | [Scale, authority and resident-persistence design](design/WORLD_AND_RESIDENTS.md) settled for implementation review. | Explicit authority and reversible legacy linkage now implemented; physical scale migration and rosters remain. |

Next: review observation and broader adult/senior profiles plus settling alongside device checks; kitten activity, pace and rest-category duration pilot is delivered. Resident persistence follows separately. Themes/rooms/entity reactions retain their existing dependencies. Batch evidence (development reference retained privately).

## Scope control and October idea intake

- The bounded 4–9 batch is delivered; use the remaining boundaries above for the next scope. New ideas default to this roadmap; they do not automatically interrupt the active task. Accept adjacent fixes only when small, independently verifiable and necessary for that task. End each batch with one final verification/publication pass.
- Keep quiet companionship central. Optional toy collecting/play and observable reactions fit; guaranteed hoarding, chained crowd reactions, chores and decorative cats operating real devices do not. Future entity reactions remain read-only decoration unless separately authorised.
- This intake's small fixes: more visible particles, simple-bed gait variety, monitor axis/bands and simple-bed alert-lying eligibility. Detailed evidence belongs in the checkpoint, not repeated here.
- After 4–9: revisit life stages/kittens (COMP-04), prop themes (PROP-06), rooms/doorways (SCENE-03), entity display/reactions (COMP-02) and robot platforms (SCENE-02). Preserve that dependency order; these are design backlog, not this batch's implementation.

## Near term

<a id="refinement-pass-delivered--17-october"></a>
Delivered refinements: [feature index](FEATURES.md); dated evidence (development reference retained privately).

| IDs | Remaining work / boundary |
| --- | --- |
| UX-01 | On-card menu reorganised into six session sections with integrated climb controls; broader keyboard/mobile/theme review remains. Guided editor now exposes early Activity & settling choices with visible defaults and custom timing ([contract](design/LIFE_STAGES_AND_SETTLING.md#extended-rest-after-settling)); local checks pass, browser/HA verification pending. Continue Save/reload/reopen, YAML round trips, keyboard/mobile/themes; preserve advanced settings and actor-free previews. |
| UX-02 | Compact/hidden home gaps, late/absent surfaces and reflow/removal; no phantom roof or duplicate actor. See task 4. |
| REL-01, REL-04 | Desktop baseline and shared geometry delivered. Calibrate sustained 1/2/5/10/20-cat target-device costs; separate layout, routing, sensing, rendering and scheduling. |
| REL-02, REL-03 | Task 4; physical Companion scroll/inertia/sticky/viewport coverage remains separate from desktop fixtures. |
| REL-05 | Automatic fur outlines help near-black cats and near-white cats on light themes. Continue reviewing contrast across individual cards, alongside reduced motion, touch/keyboard and safe hidden/resume behaviour. |
| REL-06 | Resize coordinator and unchanged-bed-endpoint regression fixed; initial layout ownership/first placement now separated from repair (evidence (development reference retained privately)). Keep steady 28-default-home checks alongside actual reflow tests; retain quiet settling, shared capture, bounded shared rebuild work/RAF, manual Pause and staggered recovery. |
| PERF-01 | Conditional gaze optimisation only after measured cost; preserve exact gaze, blindness and head variants. |
| MOTION-01 | Task 5; distinguish contact/phase bugs from missing art. |
| MOTION-02 | Later synced-fast-walk variety beside phase-offset trot; own stance/wrap/stride clock and reviewed speed. |
| MOTION-03 | Gallop eligibility delivered; calibrate frequency, braking/turning and silhouette; retain bounds, contacts and walking remainder. |
| MOTION-04 | Local residence and gentle exertion delivered; calibrate ordinary activity and future life-stage profiles. |
| MOTION-05 | Bounded POI routes/short crossing delivered. Measure quality/cost before broader changes; preserve safe fallback/return routes. |
| MOTION-06 | Gentle post-rest activation delivered; calibrate independent first walks/idles without a mandatory wake script. |
| MOTION-07 | Shallow grounded travel delivered; preserve safe optional hops/pass-through geometry. |
| INT-01 | Calibrate ordinary frequencies/eligibility, rejected opportunities and endings across seeds; retain independent cooldowns/rests. |
| INT-02 | Later optional cheek-rub greeting: exact cheek contact, clearance and independent acceptance/ignore/leave. |
| INT-06 | Existing bed visits/reclaim: calibrate mixed scales/styles; no forced eviction on a missed pat. Future shared beds/company remain optional. |

## Motion and awareness design contracts

- **MOTION-04:** decay exertion lazily at existing boundaries; reuse computed route effort. No new per-frame search/DOM work or timer. Freeze inactive intervals; vary thresholds/recovery independently. Optional kitten/adult/senior profiles (COMP-04) follow this foundation, independent of body size. Current observed activity is closer to the desired kitten baseline. Future adults should idle/rest more, seniors more again; preserve individual overlap and occasional play. Calibrate measured active/rest proportions rather than blanket animation slowing. No compulsory ageing/death or seniors excluded from play.
- **MOTION-05:** actual departure/landing points plus walking/jump effort; retain shallow preference and legacy fallback for special/budget-limited cases. Current caps: 128 expanded states, 96 physical checks, 16 neighbours, seven points/support, twelve new checks/expanded state. Prefer walking to a nearer takeoff and a short safe leap where that reduces airborne effort. Tune the existing route cost/candidate system directly; do not add a post-route override. Compare actual leap-distance distributions, total travel, route failure and work on unchanged layouts before accepting new tuning. No inserted shuffle/jump staircase to exploit cost; geometry cache stays separate from preferences.
- **INT-05:** each cat reacts to observable evidence, not another actor's private intention/target. Reuse bounded sampling, memory and cooldowns. Watch/ignore/avoid first; later shared curiosity, brief influences/clusters and natural dispersal. Across unreachable supports watching remains possible. Validate repeated five-cat/ten-minute sessions and twenty-cat cost without requiring a group event every run.
- **INT-03:** later ball passing, missed-pat reorientation, delayed replies/familiarity only where useful; finite reply chains, quiet exits, no punitive relationship score.
- **INT-04 · Pilot delivered:** [Cross-card chasing](design/DASHBOARD_CHASING.md) lets each cat follow an observed crossing using its own Chasing setting. Behaviour Lab makes those reactions easier to see. Natural-frequency calibration and optional bystander participation remain open.

## Next product phase

### World scale and independent cat size

- **WORLD-01 / COMP-04 V1:** explicit authority/linkage delivered. Delivered: half-size kittens, separate body/prop scale, contact/carry/mask checks and an age mix in the existing stress view. Adults and seniors retain current size/behaviour; no automatic migration, ageing or roster prerequisite. Existing `cell_size` remains intact. [V1 gates and V2 design](design/LIFE_STAGES_AND_SETTLING.md).
- Test legacy 2/3/4 sizes, spawn/removal/reconnect order and differently sized carriers; review paws/gaze/mouth/bed masks/collisions/routes. UI must expose conflicts.
- **HOME-01, HOME-02:** separate actor lifecycle from home UI, stable resident IDs/rosters, permanent vs temporary spawns, explicit persistence and per-member/home controls. Rename/reorder/count changes must not renumber identities; measure an initial cap.
- **HOME-03:** later empty home → Spawn → emerge/return flow; initial one-cat arrival already works. Depends on roster/persistence decisions and ART-04.
- **HOME-04:** pickup/drop implemented; physical phones, dense layouts, long holds, narrow drops and keyboard operation remain to validate. Preserve identity/manual Pause and cancellation safety.

### Props, surfaces and reusable interactions

| IDs | Remaining work / design constraint |
| --- | --- |
| PROP-01 | Review additional exact saved prop states/POIs deliberately; catalogue candidates are not automatically runtime assets. |
| PROP-02 | Semantic contacts/state axes/placements/timelines; one prop/claim, explicit missing combinations. Names/notes do not execute behaviour. |
| PROP-03 | Mouth markers and pickup/drop alignment, then optional fetch/hide/bed/present use. Possessive cats may occasionally carry a toy toward their bed or an observed toy cluster; vary choices, retain ownership/route safety, bounded attempts and explicit Clear behaviour. Collecting every toy may emerge but must never be guaranteed or mandatory. Preserve independent physical misses and cleanup. |
| PROP-08 | Mouse and ball taps offer the existing hunt to one nearby eligible cat using visible pixels, normal notice/claim rules and a cooldown. Follow-up: physical touch and scroll checks, then separately consider increased pickup interest after confirmed mouth contact. |
| PROP-10 | **Shared toy motion.** Start with repeated placement on the same home floor, short spawn drops and a reusable pop. Unify bops, lower-level mouse falls and mouth release with that motion before adding player throws or airborne interception. [Physics, effects and lab plan](design/SHARED_TOY_MOTION.md). |
| PROP-04 | Climbing now leaves temporary material-colour marks, with stronger slip scrapes, shared effects timing and bounded layers/count/lifetime. No source material or dashboard config changes. Next: broader surface/background confidence and other contact emitters; controls/unreliable materials skip marks. |
| PROP-05 | Meal frequency, visited bowls, posture/queues and later fill states; actual mouth contact and no care penalties. |
| PROP-06 | Six draft palette styles exist; runtime variants/theme mapping remain planned. Extend this same material-role system to procedural trees: coordinated wood, sisal, fabric, trim and scratch pads, with natural/neutral and optional woodland-style families informed by the owner references. Geometry and behaviour stay independent of palette; light/dark contrast and debris/decal colours follow resolved materials. Stable asset/family IDs and material roles, authored fallback, one-time seeded/cache resolution; no per-frame palette reads or source overwrite. Needs WORLD-01 authority decision. |
| PROP-07 | Shared contact-driven lateral wiggle delivered for posts/igloos; keep logical faces fixed and reset on interruption/resize/disable. |
| PROP-09 | **Next major prop: procedural cat trees.** [Lab foundation delivered](design/CAT_TREE_GENERATOR.md): fifteen AI draft components, seeded/named-code width/height-bounded assembly with level labels and exact multi-support joins, typed sockets, collision/contact checks, shared rectangular pixel editor, support/grip/depth metadata and versioned isolated saves/history. Continuous central-post trees and explicit shared-support bridges are supported by aligned sockets and lab presets. Named/versioned syntax and extension rules are documented in the [assembly contract](design/CAT_TREE_CODE.md); random multi-support constraint closure remains future generator work. Reusable flat/inclined/upright scratch-pad modules are next component candidates, reusing existing scratch surfaces/materials and reviewed artwork; palettes/themes stay under PROP-06. Concept references remain provisional. Next: human artwork review; real-actor traversal, headroom/pose fit, return routes, doorway/depth/effects and lifecycle tests in the lab; then performance/caching and shared prop-scale/home-space authority (WORLD-01 / VERT-01). Only after those gates should stable per-home trees replace default posts, with a normal-post fallback when a safe tree cannot fit. Generation remains off the animation clock; independent cats may ignore every module. |
| VERT-01 | [Climbing workshop and runtime pilot](design/CLIMBING_WORKSHOP.md): explicit post fit, grip decisions, side/centre rotations with two jolts, normal-planner exits and interruption recovery. Kittens may use a pass-through background/card plane only after ordinary routes fail; this owner-approved experiment does not make walls solid. Adults retain ordinary reach and fit-gated post access. Delivered the measured kitten retention/scale, climb-clock and recovery refinements (development reference retained privately). Next: observe device behaviour, author distinct descent/right-side approach and integrate grip-to-grip edges into the shared graph. Delivered release-band intent, partial/half hops, bounded top turns, long varied slide descents, adjustable floor release, faster ascent, background material marks, scroll-locked grips and dashboard-bounded flights/recovery. Visible-face discovery and checked wall-jump/climb-and-leap previews are now implemented in the [transfer lab foundation](design/VERTICAL_SURFACE_TRANSFERS.md). Opt-in HA integration now provides cached finite faces, ground → grip → ground transfers, checked entry/release recovery and measured-boundary diagnostics. Next: grip-to-grip edges, broader CSS/control confidence, entry handoffs and device-cost validation before broad native-card rollout. Taller trees/material confidence remain later work; avoid per-frame route discovery. |
| SCENE-01 | Visual surface/POI authoring and scene/contact preview with explicit spans/overrides/confidence; graphics are not automatically physical ledges. |
| SCENE-02 | Later moving-platform/robot handoffs and optional brief contact-driven mouse flight; an active vacuum may offer a decorative ride only after explicit entity mapping and relative-support/boarding/exit safety. Retain return routes, independent toys and read-only entity reactions. |
| SCENE-03 | Later rooms/doorways: define view/room identity, visible traversal and lifecycle/persistence rules after WORLD-01/HOME-01. No invisible teleporting residents or solid-wall assumptions; doors remain explicit affordances. |
| SCENE-04 | **Dashboard awareness and selective depth.** Keep cats in front of cards/elements by default, while letting the world understand cards and individual elements present in the current dashboard as potential cover. Cats may independently choose suitable whole cards or parts of cards to pass behind, hide behind, sneak out from or pounce from behind. Build on cached surface discovery (SCENE-01 / VERT-01), with explicit cover regions/confidence and coherent entry, partial occlusion and emergence; visual cover does not make pass-through surfaces solid. Retain checked supports and exit/return routes, optional participation and quiet alternatives. Account for scroll/reflow, removed cover, CSS stacking/clipping and dashboard controls; use the foreground fallback when cover cannot be established reliably. Validate in a depth/cover lab before dashboard rollout, including bounded discovery/rendering cost and perception that respects occlusion without hidden tracking (INT-05). |
| FX-01 | Shared foreground pool/rope/fur delivered. [Reusable pop](design/SHARED_TOY_MOTION.md#reusable-pop) is the next toy emitter. New emitters declare event, colour, origin, motion, lifetime and caps. Toy nibbling needs mouth/ownership review and contact-based crumbs. Shake particles follow ART-09. Runtime climb catches/slips use material-coloured debris and bounded marks. Broader ground/behind depth and material confidence remain open. |

## Authoring and integration

| IDs | Remaining work / boundary |
| --- | --- |
| STUDIO-01, STUDIO-06 | Shared grouped navigation/search now exposes 24 live tools; sequence and climb editors now share the canvas gesture/onion core, with context adapters for metadata and stores. Continue extracting reusable editor capabilities here; do not build a second editor feature by feature. Climb authoring now has a clip picker, one live route preview, safe draft recovery and system-value slider markers with versioned baseline proposals. Next contact refinement: explicit front/rear and near/far paw guides, separate from pose registration, with additive legacy mapping and no inferred anatomy. GIF export remains a future bounded milestone. Exact diffs, actual download/reimport and stale/offline/conflict recovery verified on isolated storage. Portable export and wider authoring workflow remain. |
| STUDIO-02 | Timing ranges delivered; later copy/paste/reverse and structured support/contact hints. Atomic undo, locks, stable IDs/origin and defined clipping. |
| STUDIO-03 | Props trim/resize/layers/multi-selection/transforms/palettes/family-state tools; keep draw → box → label → Done quick; retain dirty art/reference scale. |
| STUDIO-04 | Evidence/intent/reservation/optional trace map regions; distinguish implemented flow, proposals and asset neighbours; never enforce next-animation scripts. |
| STUDIO-05 | Optional standalone HTML with storage adapter and full project/props/journal/receipt round trips. Browser save is not disk backup; retain optional local server/MCP. |
| STUDIO-07 | Optional provenance filters only with complete compatible fallbacks; never relabel/exclude reviewed mixed art silently. |
| STUDIO-08 | Plan taxonomy migration first: stable IDs/ancestry; posture/motion plus orthogonal intent; expandable variant filmstrips/search/draft filters. Preview/undo/aliases; preserve notes, neighbours, frames and review history. |
| STUDIO-09 | Masked independent tracks/post pilot delivered. Alert components delivered; selectively audit head/tail/limbs, using selection-derived masks in one project where appropriate. Preserve locks, undo, mirrored metadata, event/gaze ownership and flat enter/exit fallback. |

Semantic POIs need deliberate exact-version integration into a grip/mouth/contact; marker colour or prose alone never executes rules. The known post tail-mask row-6 repair is runtime-only: expose it as a reviewed derivation on a later edit, preserve saved originals and do not complete a different hash.

## Artwork backlog

As features develop, record useful new sequences and variants in the [visual variety intake](design/SEQUENCE_VARIETY_IDEAS.md). Edge-scratching rhythm, glance, tentative touch and finishing-paw accents are ideas awaiting draft/review, not runtime commitments.

**ART-13 · Planned — accessible, reusable artwork catalogue.** After current release acceptance work, inventory the existing sources and expose a documented catalogue, then a versioned portable JSON pack, a searchable read-only visual browser and image exports. Start from the existing Studio library and exact saved versions; preserve palettes, timing, contacts, tracks, provenance and separate review/integration status. Pilot reuse in one project outside Home Assistant before considering npm or a separate repository. [Assessment, staged deliverables and acceptance gates](design/ARTWORK_CATALOGUE.md). No artwork migration or publication is authorised by this planning item.

| ID / status | Scope |
| --- | --- |
| ART-10 · Delivered pilot | Exact lying alert/head/tail integration and subtle observed/contact responses delivered. Extend only after ordinary-session calibration; broader observation remains task 8. |
| ART-11 · Later | **Super-rare fur-ball cough.** An occasional brief authored cough and mouth-aligned fur-ball release, with a stable supported stance, safe interruption and a natural return to ordinary activity. Use a very low per-cat opportunity rate and long independent cooldown; no catch-up burst after hidden time, compulsory reactions or care penalties. Any loose fur ball needs bounded lifetime/count and automatic cleanup; review exact artwork/contact before runtime integration. |
| ART-01 · WIP | Straight vertical jumps remain outside runtime. Review alternate ordinary ascent and bounded arc variants with safe endpoints/headroom/contacts. |
| ART-02 · Later | Look behind, invitation paw, in-place flinch, chase brake/turn and missed-pat recovery; stable support/gaze/contact. |
| ART-03 · Waiting | Human refinement of alternating knead; optional bed use. Deleted redundant wash/wipe draft stays deleted. |
| ART-04 · Later | Dedicated igloo entrance/emergence/front-rim masks; gradual reviewed sneak entry already works. |
| ART-05 · Later | Useful standing/walking/loafing/lying/perched voice variants; preserve stance and independent clocks. |
| ART-06 · Delivered lift | Further pickup/release transitions and grip refinements need new exact review; preserve integrated mixed-origin pose/POI. |
| ART-07 · Later | Targeted scratches/gentle pats with real contacts, not duplicate existing batting variety. |
| ART-08 · Integrated | Exact **Rest · on back legs moving** snapshot integrated as optional broad-support back-roll, preserving all 14 frames/holds/gaze/anchors and mixed provenance. [Source and verification](../frame-studio/user-sequences/back-roll-2026-10-18/README.md). Loaf/alert entry and movement exit reviewed; stalking/post-pounce defusing and other side-rest accents remain later. |
| ART-09 · Later | Mouth-held toy shake needs suitable authored art, exact grip/ownership and supported enter/cycle/exit. Sparse toy-material particles on actual shake events; occasional release gives bounded physical flight, then independent chase/ignore decisions by the carrier and observing peers. No guaranteed toss/catch or crowd cascade; safe interruption/drop and loose-prop caps. Wet shake separate. |
| ART-12 · Planned drafts | **Dangling-toy interactions** for PROP-09: sitting and batting, sitting and chewing, leap-and-miss recovery, and leap-and-grip/release. AI draft first, then owner refinement and exact review. Reuse existing sitting/jump/landing frames where suitable; use explicit paw/mouth contacts and a moving toy endpoint. Attachment height, reach, landing clearance and safe release gate each option. [Draft breakdown and lab plan](design/CAT_TREE_GENERATOR.md#dangling-toy-interactions). |

## New owner briefs

[19 October intake](design/IDEA_INTAKE_2026-10-19.md) routes extended rests, Curious Finds, optional seasonal packs, capability-based prop ideas, GIF export/tool audit and locale name pools to existing IDs. They do not expand the current size-only V1.

## Longer-term possibilities

- **COMP-01:** optional invitations/light needs/preferences only with value beyond moods; ignored/expired invitations, no care penalties/backlog.
- **COMP-02:** [Passive pointer awareness](#passive-pointer-awareness) and [household entity triggers](#household-entity-triggers) are scoped experiments. Bounded day/night bias and broader entity interests remain separate design work.
- **COMP-03:** persistence/backend decision deferred; positions/playback stay client-local, shared needs cannot advance independently per client.
- **COMP-04:** size-only V1 is delivered. Delivered bounded movement-only kitten cadence and semantic energetic-gallop/play/startle pilot, with Studio age/tag controls. Numeric kitten pace preference and rest-category duration/activity tuning delivered. Next review observation and adult/senior profiles. V2 uses bounded semantic-category choice/duration modifiers, not per-sequence age rules; lively kitten baseline, quieter adults/seniors with overlapping individuals. Delivered: after five active visible minutes, new sleep/loaf bouts hold 5–10 minutes with ordinary decision work paused, interruptible by startle or commands. Broader scheduling/render/geometry optimisations and entity-driven waking are parked pending profiling; source frame timing remains unchanged. [Design and acceptance](design/LIFE_STAGES_AND_SETTLING.md).
- **SENSE-01:** cue adapters/general hearing need explicit range/salience/evidence and deduplication; impact cues are not general hearing. Audit cue → reaction → first visible hop latency, including active movement/rest, on the shared active clock. Consume an already observable cue at the earliest safe animation boundary; no future knowledge or pre-emptive hop before evidence. If the current delay is authored preparation, consider a reviewed in-place flinch/contact frame rather than more polling or unsafe airborne interruption.
- **AI-01:** development-only constrained generator proposals with source hashes/settings/provenance and measured valid/accepted output; no speed/model promise or runtime dependency.
- **AI-02:** separate continuous-generation experiment; hold last good output when late; never gate companion playback on generation.

## Release and maintenance

Isolated clean install, removal/reinstall and native backup restore remain untested and deferred by owner decision. Keep the [execution checklist](guides/ISOLATED_RELEASE_ACCEPTANCE.md) and use the [release plan](design/PIXEL_CAT_RELEASE.md) to reassess those gaps before the next publication.

- **SHIP-01, SHIP-02:** single-file packaging, manifest/checksums, deterministic builds, Marketplace validation, HACS default catalog inclusion and stable v1.1.2 are delivered. See [current state](CURRENT_STATE.md) for release evidence and open checks.
- **SHIP-03:** independent clean public repository, protected main, CI/support/release workflows and reviewed presentation PR are delivered. Manual HA single-bundle migration has exact backups/readback, unchanged unrelated resources and browser checks. Preserve the private original history and scoped rollback evidence.
- **SHIP-04:** **Pixel Cat Card** lives at `Future-Surfer/Pixel-Cat-Card`; the original `Stick-Pet-Card` stays private and unrenamed. Public `custom:pixel-cat-home` and existing options remain. Legacy sources are internal compatibility inputs; no separate legacy resources are needed beside the bundle.
- **SHIP-05:** choose simple launcher vs standalone Studio; common lab menu, loopback defaults, separate stores and optional read-only MCP remain. Card Lab stays mock-only.

## Decisions and dependencies

- New alert assets precede wider observation use; task 8 remains independent/optional.
- Route quality → exertion → optional life-stage profiles; performance/quiet alternatives gate broader group participation.
- World/primary authority and save semantics precede rosters or shared palette authority.
- User visual review and exact saved versions govern artwork. Mobile/PiDisplay findings require actual-device evidence.
- Archived design detail: motion (development reference retained privately), group awareness (development reference retained privately), authoring (development reference retained privately). Read only the relevant section; resolve stale delivered/planned wording using this roadmap and current source.
