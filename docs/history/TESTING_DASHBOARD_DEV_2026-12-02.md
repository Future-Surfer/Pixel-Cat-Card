# Testing dashboard dev verification

2 December 2026. The previous [layout-opacity dev bundle](LAYOUT_OPACITY_DEV_2026-12-02.md) was still registered when the user tried shared-tree drops. The new build includes shared trees, reduced-motion portraits and notices, and the entity dialog and Behaviour Lab fixes.

- Natural behaviour has no active focus and runs no roster timer. The lab panel is excluded from cat surface discovery. Selecting an explicit focus still works, and clearing it releases its work.
- Native entity controls bypass attention before dialog scanning or route planning. An ordinary card click evaluates each eligible cat once. Timed dialog scans share a short result cache. Transparent and nonmodal dialog markup no longer hides cats. Scrolling inside More Info skips dashboard geometry invalidation.
- On the live Testing / Pixel Cat Home view, a baseline click on the native temperature tile timed out in Chrome even though the More Info dialog opened. On the new build the same control opened the dialog on three attempts. Two timed click-to-visible browser checks took 1.3 and 1.6 seconds including tooling. The view can still enter layout recovery around dialog transitions. This comparison is not a browser performance profile.
- With Natural behaviour selected, Jude was picked up and landed on Bertie's upper tree platform in live Chrome. The recorded sprite bottom was 295 CSS px against a measured platform at 294 CSS px. The packaged browser suite covers owner opt-out, desktop and narrow widths, and the exact checked landing position.
- All 132 Node suites, 22 Chromium checks and two reproducible builds passed. Served dev SHA-256 is `d2c5a2a702976de20e80f46c3dd2af47da2670898f7b058d4ed070c91d9fed4e`. Exact readback changed only the existing dev resource. The Testing dashboard configuration and other resources matched the baseline.
- Roll back by restoring `/local/pixel-cat-card-dev/9685b305abfcd94f/pixel-cat-card-dev.js` on the existing dev resource. The exact resource inventory and old bundle are saved in the ignored `.release/entity-dialog-dev-backup-20261202/` directory.

The Marketplace version is still v1.1.0. The original cause of [issue #43](https://github.com/Future-Surfer/Pixel-Cat-Card/issues/43) remains unconfirmed.
