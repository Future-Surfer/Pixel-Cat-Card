# Dev layout recovery

2 December 2026. The Dev card stays fully opaque during layout settling and recovery. Obsolete surfaces are unregistered from each actor's resize observer. The shared geometry pause, safe placement and manual Pause remain in effect.

- Local validation passed 132 Node suites, 18 packaged Chromium checks at desktop and narrow widths, and two reproducible builds. The new browser regression covers real resize recovery and resizing a formerly eligible surface.
- Only the existing HA dev resource URL changed. The Testing configuration and all other resources matched the pre-deploy readback. The local bundle, copied file and HTTP-served file matched SHA-256 `9685b305abfcd94f897c1c03183b4903bc684f28f32820615bbe2a7a30d1fe62`.
- Chrome loaded the versioned dev module on Testing / Pixel Cat Home. All 27 sampled dev overlays stayed at opacity 1 during observed card-geometry recovery and after the views settled.
- Exact pre-deploy resource inventory and previous served bundle are in the ignored `.release/layout-opacity-dev-backup-20261202/` directory. Roll back the dev resource to `/local/pixel-cat-card-dev/2b199049664b7831/pixel-cat-card-dev.js`. The Marketplace release is still v1.1.0.

[GitHub issue #43](https://github.com/Future-Surfer/Pixel-Cat-Card/issues/43) reports missing cats and visible furniture. Its relationship to the blinking report is unverified.
