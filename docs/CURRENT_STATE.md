# Current state

Updated 3 December 2026.

Pixel Cat Card is public at `Future-Surfer/Pixel-Cat-Card`. The clean repository has no original private Git history. Main requires pull requests and passing build/test and Marketplace validation; force pushes and branch deletion are blocked.

The v1.1.0 release combines the newer editor, furniture, independent chasing and Behaviour Lab features. Both executable legacy cards and the Pixel Pet editor are removed. Original artwork is preserved as data. Source and generated bundle live on public main.

Stable [v1.1.0](https://github.com/Future-Surfer/Pixel-Cat-Card/releases/tag/v1.1.0) is published. All 124 suites, reproducible packaging and Marketplace validation passed. The final Marketplace upgrade matched the published checksum, preserved dashboard configuration and unrelated resources, and passed browser control/navigation checks. The [catalog submission](https://github.com/hacs/default/pull/13826) is ready for review with a follow-up to Frenck; formal reviewer assignment requires upstream permissions. Isolated clean install, uninstall/reinstall and backup restore remain open. See [release verification](history/RELEASE_1_1_0_2026-11-18.md).

Release presentation work shortens the consumer README, adds a staged GIF and repeatable media queue, and removes generated runtime files from the tracked root. Source artwork and runtime behaviour are unchanged. Use [technical details](TECHNICAL_DETAILS.md) for layout and tooling, [development](DEVELOPMENT.md) for operating procedures and [roadmap](ROADMAP.md) for priorities.

[PR #39](https://github.com/Future-Surfer/Pixel-Cat-Card/pull/39) merged as `acbdc1f` after green Marketplace validation, build/test, Linux browser and Windows replay checks. It adds the two approved README GIFs, safe social-pause endpoints and preserved manual Pause on cached reconnect. Local checks passed: 130 Node suites, 12 Chromium journeys at desktop/narrow widths, five interaction seeds, reproducible builds and release integrity. [Coverage, replay commands and explicit gaps](DEVELOPMENT.md#test-coverage-and-failure-replay). These changes are not a new published release or Home Assistant deployment.

Isolated release acceptance is deferred by owner decision on 20 November: no second Home Assistant instance will be created for now. Clean install, removal/reinstall and native backup restore remain untested; the [execution checklist](guides/ISOLATED_RELEASE_ACCEPTANCE.md) is retained for a future revisit, with no date scheduled. This does not block feature development.

**Scratch card edges** is implemented as a temporary Behaviour Lab focus using the existing scratch episode and exact artwork, with safe supported approaches, optional declines, authored claw-contact checks and scoped cleanup, including paused focus removal. It is deployed to the existing HA dev resource, with served-byte verification and the focus selected in the real Behaviour Lab; a completed scratch on that live layout remains unobserved. [Validation and limits](history/EDGE_SCRATCH_FOCUS_2026-11-20.md). No new release is published. During feature work, maintain the owner's [sequence-variety intake](design/SEQUENCE_VARIETY_IDEAS.md).

The [entity-card media recipe](../scripts/media-recipes/entity-card.mjs) draft 3 was approved for the README on 24 November. Its exact GIF and hash manifest are saved as `docs/images/pixel-cat-entity-card.gif` / `.json`. README order is card scratching/pickup → original routine → mouse chase → box/tree; all prior GIFs are retained unchanged. The 14-second scene uses native drag facing and pickup shadow, a 75% larger cursor, and no floor or bed. [Media workflow](TECHNICAL_DETAILS.md#scene-recipes--mouse-draft).

The Home Assistant dev build keeps cats opaque during layout recovery, shows a still cat with a Reduce Motion notice, supports drops onto shared trees, and avoids cat route searches on native entity clicks. Natural behaviour leaves the lab idle. The live Testing view passed a cross-tree drop and repeated temperature-dialog opens. [Dev deployment and verification](history/TESTING_DASHBOARD_DEV_2026-12-02.md).

The [v1.1.2 release notes](RELEASE_NOTES.md#pixel-cat-card-112) reconcile all changes since the published v1.1.0, including the later dev fixes. The earlier unpublished v1.1.1 candidate remains tagged. [Coverage and remaining checks](DEVELOPMENT.md#test-coverage-and-failure-replay) include the reported card settings in synthetic Sections and Masonry views and native entity click handling.

The 3 December HA dev build also allows drops, walking and climbs on an occupied tree level. Drops use a clear seat when available and allow overlap otherwise. The Testing dashboard loaded the exact dev bundle (`a1682a3eed96ec50…`) with 27 cats running.

The subsequent HA dev bundle (`92ff062f253157f8…`) raises the back-roll pose weight from 0.15 to 4.0, accepts seated entry through the authored sit-to-loaf bridge, and checks the full roll against surface edges and home furniture. Beds and enclosed rests remain excluded. The browser fixture verified the exact animation on a clear home floor, and the live dashboard loaded the bundle with 27 cats running. The natural occurrence rate on the live dashboard remains unmeasured.

The current HA dev bundle (`8e290a4f59ba2d51…`) fixes home-mouse pickup and reclaim when the toy uses a separate ID for the cat’s current floor. Regression coverage checks actual mouth contact, observation, and exclusion of toys on other levels. The live Testing dashboard loaded the bundle and rendered the mouse toy.

Live stores, personal dashboards/backups, deployment identities, historical attachments and uncleared reference images remain outside this repository. Never infer an artwork receipt for a different saved version.
