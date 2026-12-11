# Current state

Updated 5 December 2026.

Pixel Cat Card is public at `Future-Surfer/Pixel-Cat-Card`. The clean repository has no original private Git history. Main requires pull requests and passing build/test and Marketplace validation; force pushes and branch deletion are blocked.

The v1.1.0 release combines the newer editor, furniture, independent chasing and Behaviour Lab features. Both executable legacy cards and the Pixel Pet editor are removed. Original artwork is preserved as data. Source and generated bundle live on public main.

Stable [v1.1.2](https://github.com/Future-Surfer/Pixel-Cat-Card/releases/tag/v1.1.2) was published on 3 December. All 132 Node suites, 30 Chromium checks, reproducible packaging and Marketplace validation passed. GitHub listed it as latest and all three assets matched the tagged build. The [HACS default catalog submission](https://github.com/hacs/default/pull/13826) merged on 19 November. The live Marketplace upgrade is verified through v1.1.0. The v1.1.2 stable upgrade and isolated clean install, uninstall/reinstall and backup restore remain open. See [v1.1.0 upgrade verification](history/RELEASE_1_1_0_2026-11-18.md).

Release presentation work shortens the consumer README, adds a staged GIF and repeatable media queue, and removes generated runtime files from the tracked root. Source artwork and runtime behaviour are unchanged. Use [technical details](TECHNICAL_DETAILS.md) for layout and tooling, [development](DEVELOPMENT.md) for operating procedures and [roadmap](ROADMAP.md) for priorities.

[PR #39](https://github.com/Future-Surfer/Pixel-Cat-Card/pull/39) brought two approved README GIFs, safe social-pause endpoints and preserved manual Pause on cached reconnect to v1.1.2. [Coverage, replay commands and explicit gaps](DEVELOPMENT.md#test-coverage-and-failure-replay).

Isolated release acceptance is deferred by owner decision on 20 November: no second Home Assistant instance will be created for now. Clean install, removal/reinstall and native backup restore remain untested; the [execution checklist](guides/ISOLATED_RELEASE_ACCEPTANCE.md) is retained for a future revisit, with no date scheduled. This does not block feature development.

**Scratch card edges** is included in v1.1.2 as a temporary Behaviour Lab focus using the existing scratch episode and exact artwork, with safe supported approaches, optional declines, authored claw-contact checks and scoped cleanup. The focus was selected on the live HA dev dashboard and a completed scratch there remains unobserved. [Validation and limits](history/EDGE_SCRATCH_FOCUS_2026-11-20.md) · [Sequence-variety intake](design/SEQUENCE_VARIETY_IDEAS.md).

The [entity-card media recipe](../scripts/media-recipes/entity-card.mjs) draft 3 was approved for the README on 24 November. Its exact GIF and hash manifest are saved as `docs/images/pixel-cat-entity-card.gif` / `.json`. README order is card scratching/pickup → original routine → mouse chase → box/tree; all prior GIFs are retained unchanged. The 14-second scene uses native drag facing and pickup shadow, a 75% larger cursor, and no floor or bed. [Media workflow](TECHNICAL_DETAILS.md#scene-recipes--mouse-draft).

The Home Assistant dev build keeps cats opaque during layout recovery, shows a still cat with a Reduce Motion notice, supports drops onto shared trees, and avoids cat route searches on native entity clicks. Natural behaviour leaves the lab idle. The live Testing view passed a cross-tree drop and repeated temperature-dialog opens. [Dev deployment and verification](history/TESTING_DASHBOARD_DEV_2026-12-02.md).

The [v1.1.2 release notes](RELEASE_NOTES.md#pixel-cat-card-112) reconcile all changes since the published v1.1.0, including the later dev fixes. The earlier unpublished v1.1.1 candidate remains tagged. [Coverage and remaining checks](DEVELOPMENT.md#test-coverage-and-failure-replay) include the reported card settings in synthetic Sections and Masonry views and native entity click handling.

The 3 December HA dev build also allows drops, walking and climbs on an occupied tree level. Drops use a clear seat when available and allow overlap otherwise. The Testing dashboard loaded the exact dev bundle (`a1682a3eed96ec50…`) with 27 cats running.

The subsequent HA dev bundle (`92ff062f253157f8…`) raises the back-roll pose weight from 0.15 to 4.0, accepts seated entry through the authored sit-to-loaf bridge, and checks the full roll against surface edges and home furniture. Beds and enclosed rests remain excluded. The browser fixture verified the exact animation on a clear home floor, and the live dashboard loaded the bundle with 27 cats running. The natural occurrence rate on the live dashboard remains unmeasured.

The HA dev build added home-mouse pickup and reclaim when the toy uses a separate ID for the cat's current floor. Regression coverage checks actual mouth contact, observation, and exclusion of toys on other levels.

Testing → Cat Roaming has a dedicated **Put out a cat toy** button and a read-only hallway motion cue on the first dev cat. Browser coverage verifies that placing a button toy runs no full route searches or cat geometry invalidations. The hallway response still needs observation during normal use. The gallery trial includes the fish, yarn ball and feather from exact draft revisions. [Household configuration](design/HOUSEHOLD_ENTITY_TRIGGERS.md).

The shared toy motion dev build (`c3decb2fe770e116…`) adds repeated presses on one floor, short spawn drops, a pooled pop, brief pile contacts, mouse tree falls and pointer throws with same-toy recovery. **Toy Button** and **Toy Tree** are isolated Testing views. [Validation, remaining checks and cleanup notes](history/SHARED_TOY_MOTION_DEV_2026-12-03.md).

The previous HA dev build (`8ae7ccbc8052e02b…`) defaults the optional **Add toy** button to a rotation through all five toys and keeps spawn landings tied to checked supports. Feathers get a longer flight budget for tall drops, and the yarn strand shares the ball’s positioning and follows the surface when supported. Cats can pounce on stationary toys and sometimes react to nearby pops or landings. Toy watches keep a seated posture through short gaps in sight. A successful pounce can lead directly to chewing a fish or yarn toy. The icon-only or labelled control lives under **Make them at home**. The separate [Toy grab feedback lab](../prototype/toy-grab-lab.html) compares five visual cues and a no-feedback baseline using the production touch gesture. The ripple is the default touch cue in the v1.2.0 release candidate. It appears once a toy is ready to drag, follows the finger while held, and clears on release or cancellation. The other effects remain in the lab. The namespaced dev bundle was verified on the live HA stress view with 28 cats and no configuration errors. [Current trial](history/TOY_BUTTON_PLACEMENT_DEV_2026-12-04.md) · [Toy character and chewing](history/TOY_CHARACTER_DEV_2026-12-04.md).

Live stores, personal dashboards/backups, deployment identities, historical attachments and uncleared reference images remain outside this repository. Never infer an artwork receipt for a different saved version.

The v1.2.1 candidate combines the complete Toys Update with the refinements below. The comparison starts at public v1.1.2. GitHub retains the older v1.2.0 draft.

The current HA dev build (`977191949a324b0b…`) uses the saved [wound-yarn revision 3](../frame-studio/user-sequences/yarn-palette-2026-12-05.json) and a matching recolour for the unraveled sprite, with a roughly 2.6× longer strand and adds Blue ball and Crinkle ball to **Add toy**. The blue ball has a higher rebound than the orange ball, and both gallery balls rotate by distance rolled with grounded sprites. The exact [Studio artwork snapshot](../frame-studio/user-sequences/toy-refinements-2026-12-05.json) preserves gallery IDs and provenance. All toys share the feather’s 60-second flight limit and can continue past the old height cutoff while a connected landing surface is below them. All 28 cards rendered in the live HA stress view, and its button produced both balls and the revised yarn.

The cat flap Dev build (`496bb21c4a522d3c`) places the editable flap on the primary dock. Guests share the floor and toys, retain independent visits, and can bring a temporary mouse. Toy Tree verified three guest admissions and separate hanging-ball activation. The [cat flap guide](design/CAT_FLAP.md) has the lab and Frame Studio entry points.
