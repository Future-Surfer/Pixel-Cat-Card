# Pixel Cat Card release notes

## Pixel Cat Card 1.2.1

The Toys Update gives you a new way to play with your dashboard cat. Put out a toy and see whether they chase it, pounce, or let it roll by.

![Miso on a white Pixel Cat Card with a box bed, a blue ball, a crinkle ball, a yarn ball, a cat tree, and the Add toy button.](https://github.com/Future-Surfer/Pixel-Cat-Card/releases/download/v1.2.1/pixel-cat-card-the-toys-update-v1.2.1.png)

### What's Changed

- Turn on **Add toy** under **Make them at home**. Choose an icon or a label and pick from seven toys, or use **Surprise me**. Toys fade after their configured lifetime. A Home Assistant Button helper can add toys too.
- Toss toys across the dashboard. On touchscreens, hold until you see a ripple, then drag and release. The blue ball bounces high, the crinkle ball tumbles along the floor, and feathers flutter. All toys have more time to finish long falls.
- Cats can notice toys in the air, startle at a nearby pop or landing, and sometimes tear a fish toy or unravel yarn after a pounce. The yarn ball has new artwork and a longer trailing strand.
- Cats take more interest in what you place them beside. A Home Assistant light, switch, sensor, or button can also get a resting cat’s attention.

[**Full Changelog**](https://github.com/Future-Surfer/Pixel-Cat-Card/compare/v1.1.2...v1.2.1)

## Pixel Cat Card 1.2.0

The Toys Update gives you a new way to play with your dashboard cat. Put out a toy and see whether they chase it, pounce, or let it roll by.

### What's Changed

- Turn on **Add toy** under **Make them at home**. Choose an icon or a label and pick one of five toys, or use **Surprise me**. Toys fade after their configured lifetime. A Home Assistant Button helper can add toys too.
- Toss toys across the dashboard. On touchscreens, press and hold until you see a ripple, then drag and release. Balls bounce, feathers flutter, and yarn trails behind as it rolls.
- Cats can notice toys in the air, startle at a nearby pop or landing, or pounce and sometimes tear a fish toy or unravel yarn.
- Cats take more interest in what you place them beside. A Home Assistant light, switch, sensor, or button can also get a resting cat’s attention.

[**Full Changelog**](https://github.com/Future-Surfer/Pixel-Cat-Card/compare/v1.1.2...v1.2.0)

## Pixel Cat Card 1.1.2

This update brings together the changes since v1.1.0. Cats can share a tree level, roll on their backs more often, and pick up mice on their home floor. Changes to dashboard layout and dialogs are less likely to interrupt them.

### Dashboard visibility and controls

- Cats stay fully opaque while dashboard geometry settles. Recovery still checks supports and landing positions, and cards that cease to be surfaces stop triggering resize recovery.
- With **Reduce Motion** enabled, a visible home shows a still cat and a short explanation. Roaming resumes when the device preference is cleared.
- Transparent and nonmodal dialog elements no longer suspend cats. Actual blocking dialogs and dashboard editing still can.
- Native Home Assistant entity controls open directly, without running cat route searches. Ordinary card clicks check each eligible cat once, and scrolling inside More Info skips dashboard geometry refreshes.
- **Pause** persists when returning to a cached dashboard view.

### Trees, play and Behaviour Lab

- You can drop a cat onto another home’s tree when both homes allow surface sharing. Cats can land, walk, or climb onto occupied levels. Dropped cats look for a clear seat and can overlap if the platform is crowded.
- Cats choose the existing **back-roll with paws up** more often. They can roll after sitting, loafing, or lying alert, including on open home floors where the full sequence clears the furniture and edges.
- Cats can pick up and reclaim a mouse on their own floor. The mouse and cat could previously use different internal IDs for the same floor, blocking a pickup even when the mouse was nearby.
- Cats become eligible for another social episode after 10 seconds instead of 25. The same pair’s play cooldown is 12 seconds instead of 30. Encounters remain optional.
- Walking cats check where they can stop before a social encounter, including on shallow crossings and during turns.
- **Scratch card edges** is a new Behaviour Lab focus. It checks whether a cat can approach and reach an exposed edge, counts actual paw contacts and completed bouts, and releases its reservations when the focus ends. Cats can decline and still take quiet breaks. The focus reuses the existing scratching artwork.
- **Natural behaviour** leaves the Behaviour Lab idle. The lab card runs no background roster scan in this mode, and its panel is excluded from cat surface discovery.

### Examples and project tools

- The README adds scenes showing a mouse chase and carry, a cardboard box and cat tree, and a cat scratching a temperature card before being picked up.
- Development builds include repeatable media recipes, deterministic interaction replays, desktop and narrow browser tests, CI failure diagnostics, and a nightly interaction soak. Regression tests cover four cats using the settings from issue #43, More Info clicks, crowded tree platforms, seated back-rolls, and home-floor mouse pickup.

## Release reconciliation for 1.1.2

| Source | Status and release check |
| --- | --- |
| Published [v1.1.0](https://github.com/Future-Surfer/Pixel-Cat-Card/releases/tag/v1.1.0) | Comparison baseline. Use the tagged package and its checksum, since `main` already contains changes that postdate the release. |
| Public `main` after v1.1.0 | [#38](https://github.com/Future-Surfer/Pixel-Cat-Card/pull/38) records publication and Marketplace verification. [#39](https://github.com/Future-Surfer/Pixel-Cat-Card/pull/39) adds the mouse and box/tree GIFs, safe walking pauses, cached-view Pause preservation, and browser and seeded tests. [#40](https://github.com/Future-Surfer/Pixel-Cat-Card/pull/40) adds edge scratching, the sequence idea intake and the deferred isolated acceptance checklist. [#41](https://github.com/Future-Surfer/Pixel-Cat-Card/pull/41) adds the temperature-card GIF. [#42](https://github.com/Future-Surfer/Pixel-Cat-Card/pull/42) documents development procedures. |
| Home Assistant dev resource | The 2 December deployment added opacity recovery, shorter social cooldowns, the reduced-motion treatment and notice, cross-home tree drops, idle Natural behaviour, and the entity-click and dialog changes. [Layout recovery evidence](history/LAYOUT_OPACITY_DEV_2026-12-02.md) · [Live verification](history/TESTING_DASHBOARD_DEV_2026-12-02.md). |
| Earlier candidate | [#44](https://github.com/Future-Surfer/Pixel-Cat-Card/pull/44) combined the first dev bundle changes, shared-platform seating and regression tests on main. The v1.1.1 tag identifies that unpublished build. |
| Latest dev build | The verified dev build adds unrestricted tree occupancy, the back-roll selection and placement changes, and the home-mouse pickup and reclaim fix. It uses the existing artwork and preserves the saved source sequences. The release rebuild uses the same runtime sources and namespaces the Marketplace cards separately from the dev cards. |
| Unconfirmed reports | The missing-cats symptom reproduces in v1.1.0 with Reduce Motion or unrelated dialog markup. Repeated reflow reproduces blinking at 40% opacity. The dev fixes address those cases. The original reporter’s trigger in [#43](https://github.com/Future-Surfer/Pixel-Cat-Card/issues/43) and the cause on the original blinking dashboard remain unconfirmed. |

See [release checks and deferred acceptance](design/PIXEL_CAT_RELEASE.md).

## Pixel Cat Card 1.1.0

Give your cat a cardboard box, a taller tree, or a quieter corner of the dashboard. This release adds more ways to set up their home and more ways to see them play.

### A home of their own

- **Cardboard box beds.** Adults can peek over the rim and kittens can tuck themselves inside. Cats can land in an empty box after a drop from any height or a jump down to its floor.
- Choose which furniture to include. Pick a plain scratching post or a one- or two-level cat tree, with a preview of the furniture in the editor. Trees fit narrow home cards too.
- Adjust the background transparency, border, corners, and scratching debris. The fur palette adds **Light grey**, and field dividers sit below the colour swatches.

### Play at their own pace

- Choose a mood and adjust boldness, sociability, curiosity, and patience separately. Quiet company and Chasing have their own switches.
- **Independent chasing.** With **Chasing** enabled, a cat can choose to follow motion it sees on the same surface or across a checked card crossing. The other cat keeps making its own decisions.
- Cats can grip exposed card edges, climb and leap to a reachable card, or rebound to the same side on a short wall jump. Descents have their own grip poses, and cats transition more smoothly from rest to walking.

### Controls and Behaviour Lab

- The optional on-card controls focus on **Pause / Resume**, **Spawn toy**, and **Come home**. Choose how many mice and balls to share and where name and activity labels appear.
- In **Behaviour Lab**, you can favour climbing, wall jumps, yawning, or chase reactions on the current view. Choose **Natural behaviour** when you’re done.
- [Watch the demo](https://github.com/Future-Surfer/Pixel-Cat-Card/blob/main/docs/images/pixel-cat-routine.mp4).

### Before updating

Existing `custom:pixel-cat-home` cards keep their settings and cat IDs. This release removes the older Stick Pet and Pixel Pet renderers and the Pixel Pet editor. If you still use those card types, replace them and remove any separately registered legacy resources. Follow the [installation and migration guide](https://github.com/Future-Surfer/Pixel-Cat-Card/blob/main/docs/guides/PIXEL_CAT_INSTALL.md), then reload the dashboard.

## Pixel Cat Card 1.0.0

First stable release for Home Assistant 2026.11 and later. Pixel Cat Card gives your dashboard a cat that can roam between cards, nap, scratch and play.

### Before updating

- Add the repository through the Marketplace link in the README.
- If you installed manually, follow the [migration guide](https://github.com/Future-Surfer/Pixel-Cat-Card/blob/main/docs/guides/PIXEL_CAT_INSTALL.md) before installing the Marketplace copy. Keep your card YAML and cat IDs.

### Included

- One JavaScript bundle with the cat, props and editor.
- Longer head-down holds and brief lifts when eating.
- A corrected tail mask for the scratching-post animation.
- Clearer keyboard focus and larger touch controls.
- Tap a mouse or ball to invite a nearby cat to investigate.
- Exact landing height when a differently sized cat steps on or off a simple bed.
- A brief sit turn when a cat reverses during an unhurried walk.
- Random fur colours are independent of theme. Automatic outlines add a thin white edge to near-black fur and a black edge to near-white fur on light themes.
- The editor cat rests briefly between yawns, ear scratches, and grooming. An optional black or white fur outline helps cats stand out on the dashboard.
- Cats cast a compact shadow beneath their paws. During a jump, it can land on more than one dashboard surface. Turn it off under **Your cat → Floor shadow**.

- Optional two-level cat tree with side climbing and a hanging ball you can tap.
- Kittens can curl up beside a sleeping cat or try a playful pounce.

### Verification

The release assets include SHA-256 checksums. The release candidate was installed through Marketplace and verified with existing dashboards and the card editor. The Marketplace submission records an upgrade from v1.0.0-rc.3 to v1.0.0 with one registered module and the existing dashboard cards working after reload.
