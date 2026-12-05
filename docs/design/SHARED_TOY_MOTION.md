# Shared toy motion

Design for [PROP-10 and FX-01](../ROADMAP.md#props-surfaces-and-reusable-interactions). The first deliverable is a toy button that is fun to press repeatedly on a dashboard with only one cat. Throwing and midair pursuit use the same motion model. [Dev trial and evidence](../history/SHARED_TOY_MOTION_DEV_2026-12-03.md).

## Starting point before the shared motion trial

- The first helper trial allowed three temporary toys per view and enforced a two-second gap. Its fast spawn path picked from nearby foreign surfaces and checked the way home. Ordinary prop placement favored less occupied surfaces. Home mice already demonstrated a floor alias that mouth interactions could use.
- Balls already roll from an authored paw hit, lose speed to friction, and can fall onto lower supports. A loose mouse has its own move and pause clock inside a bounded lane. Mouth release uses a separate fall path. Cat pickup has established pointer capture and cancellation patterns, while a toy tap currently invites a hunt and yields to touch scrolling.
- The shared effects pool already provides a view clock, bounded live particles, rate limits, foreground rendering and reduced-motion handling. Its existing emissions are actor-associated and mostly surface-anchored. A prop pop needs an explicit prop or view anchor so it works when a cat declines to play or the toy returns from beyond the scene.

## First trial: more toys on the same floor

- Prefer a clear point on the triggering cat’s **visible home floor** or current supported surface. Reuse the existing home-floor alias and exclude the bed, bowl, controls, narrow tops and enclosed spaces. Other supported surfaces can be fallback choices. Keep positions consistently local to the surface when the dashboard scrolls. A dashboard containing only the cat card must work.
- Treat occupied space as a valid place for a toy to land. Vary the spawn point within the cleared play area, including over an existing toy. Make a small pop above the landing point, then a short gravity drop with a tiny settle. Use the actual width and height of the sprite. Keep the drop and every landing within the usable surface and its available clearance.
- Remove the two-second global gap for the trial. A distinct observed Button helper press produces one toy, even if several cats share the helper. Start the lab at **24 temporary toys per view**, with a five-minute idle expiry. At capacity, retire the oldest idle toy to make room, and protect held, airborne or actively claimed toys. Test bursts of 5, 10 and 20 presses on one floor before choosing a public default. There is no backlog to replay after a hidden view or reconnect. HA state delivery may combine multiple presses if the client never receives the intervening updates.
- If a toy lands on a resting toy, let it make brief contact and slide off the nearer clear side with a small sideways impulse. Use stable tie-breaking when the hit is centered. Limit toy-on-toy support to one temporary level, avoid recursive load-bearing piles, and settle or remove an idle toy when the available width cannot fit more. Stacked pixels can overlap visually for a beat. Long-lived towers, chain collisions and rigid-body rotation are outside this trial.

## One motion model

Keep one record per loose prop, with its asset, scene position and velocity, current support, original spawn anchor, ownership and expiry. Use explicit states for supported, airborne, held by a person, carried by a cat and retiring. A moving mouse supplies its own walking intent while supported. A ball supplies friction and spin. Small asset-specific parameters such as bounce, rolling drag and paw response are enough to distinguish a ball, fish and feather.

Spawn drops, bops, stepping off an edge, mouth release and user throws all hand their position and velocity to the same step and landing code. Migrate the existing authored ball strike and mouth release with their current contact markers and ownership rules. A bat with confirmed paw contact adds an impulse. A mouse or fabric toy can give a short slide or hop before its normal behaviour resumes. Keep the result legible at pixel scale.

Advance once per view with small bounded steps and use swept downward crossings against cached painted supports, so fast toys land on the first valid surface they cross. Use a small nearby toy list per support for pile contacts. Do no layout scans or cat route searches in the physics tick. A physical landing can be valid even if a particular cat cannot get there. Cats check their own legal approach and return when they decide to pursue.

A roaming mouse can choose an occasional edge step when a lower platform on the same tree has enough clear width for its whole landing. It follows ordinary gravity, settles briefly, then resumes walking. Use the tree’s actual platform geometry. When there is no lower landing, the mouse pauses or turns as it does today.

## Reusable pop

Add an effect recipe that takes a committed event, explicit anchor, source scale and optional palette and seed. A spawn can use a short burst of square pixels around the toy’s entry point. A recovered throw can use the same recipe at its return point. A recipe can later apply to another prop or appearance event through the same entry point.

Use the existing effects canvas, caps and active clock. Let bursts coalesce or lose particles when a child presses repeatedly. A dropped particle emission must never cancel a spawn. Take scroll and depth from the anchor, clear the effect on view teardown, honour the effects setting and suppress the burst and drop animation in Reduce Motion. Effects never provide the physical impulse or own the toy.

## Pick up, throw and notice

Keep a tap on the painted toy as an invitation. In a later dev trial, a deliberate drag from those pixels can lift it. A slow release drops it, while a measured flick launches a bounded arc. Derive velocity from a short recent pointer sample in scene coordinates and cap speed and flight time. Preserve native touch scrolling until a deliberate pickup is established. Cancel on Escape, lost capture, a blocking dialog or view leave. Never grab a toy already in a cat’s mouth or claimed for a contact that is underway.

Save the original spawn as a support identity and local position. If a throw actually leaves the playable scene, return the **same toy** to its current valid spawn anchor with a pop. Simply scrolling a toy out of the viewport does not count as losing it. If its old support disappeared during play, choose another checked nearby landing or retire it if none fits. Retain its identity and expiry, and bound recovery to one per throw.

Publish the airborne toy’s current position and recent motion through existing observation hooks. A cat that actually sees it can look up, follow along its current support, or run toward a plausible landing point when it has a safe route. Keep each cat’s attention independent and stable through a planted step. Update intent only when the estimate changes meaningfully. Test actual airborne bat or mouth contact later with exact authored contact points and safe landings. Seeing a toy midair should already make it worth throwing even if the cat misses.

## Validation sequence

1. **Local toy physics lab.** Use one deterministic lab with presets for a single home, a crowded strip, a multi-level tree and a gap below a ledge. Include step/replay, seeded bursts, a triggerable confirmed bop, active toy and particle counts, and contact/landing traces that do not resize the fixture. Add slow drop, flick, recovery and an occluded observer when those phases are ready.
2. **Automated fixtures.** Check one valid toy per distinct press, home-only placement, no phantom floor, toy-on-toy shedding, capped activity, no duplicate or stale ownership, retained expiry, and renderer independence. Include bat parity, skipped frames, resize/removal, scroll, Pause, Reduce Motion and hidden recovery. Instrument spawn latency, frame cost and per-step collision candidates on one cat and a dense multi-cat view. Compare with the current dev build rather than assuming a larger cap is free.
3. **HA dev test views.** Use a simple **Toy Button** view with one cat and no surrounding cards, then a **Toy Tree** view with two cats and stacked platforms. Run real Button helper presses, a physical touchscreen scroll/tap trial and the usual crowded Testing benchmark. Add a throw/interception preset to those fixtures after the earlier gates pass. Keep these test views separate from household dashboards.
