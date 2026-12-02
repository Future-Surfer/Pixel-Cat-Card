# Reusable artwork catalogue plan

Proposed 19 November 2026. **ART-13** in the [roadmap](../ROADMAP.md#artwork-backlog) owns priority and delivery status. This is a proposal, not an implemented export contract.

## Assessment

The artwork is accessible to a developer who knows the repository, but finding the right version and using it elsewhere takes unnecessary investigation. Text rows are a useful editable source format; discoverability and the surrounding contracts need improvement.

| Existing entry point | What it provides / limitation |
| --- | --- |
| [`src/artwork/pixel-pet-artwork.json`](../../src/artwork/pixel-pet-artwork.json) | Original artwork as data without loading a card. This is not the complete refined catalogue. |
| [`frame-studio/dist/library.json`](../../frame-studio/dist/library.json) | Generated browsing data: currently 48 sequence groups, 302 frame entries and 19 original props, plus `savedPropAssets`. These counts are not unique poses, all runtime artwork or live saved work. |
| [`scripts/build-studio-library.mjs`](../../scripts/build-studio-library.mjs), [`scripts/latest-studio-assets.mjs`](../../scripts/latest-studio-assets.mjs) | Catalogue assembly and selected saved refinements. Snapshots, overlays and runtime derivations need tracing before claiming completeness. |
| [Frame Studio](../../frame-studio/README.md) and [sequence audit](../../frame-studio/SEQUENCE_AUDIT.md) | Existing visual browsing, playback and JSON/image exports. Workshop setup is more than a consumer wanting to find and download a clip should need. |
| [`frame-studio/user-sequences/`](../../frame-studio/user-sequences/) | Curated exact saved versions and review evidence. Private/live stores remain separate; catalogue presence does not establish runtime integration. |

Cat frames are normally 24×24 token grids (`.`, `#`, `R`, `F`, `B` in the Studio model); props have their own dimensions and palettes. These are semantic pixels rather than ordinary coloured ASCII drawings. Reuse needs token meanings, palette resolution, transparency, timing, registration and any independent animation/compositing rules. Sprite sheets alone lose much of this information. Runtime movement/gaze logic may also affect playback.

**Recommendation:** expose a versioned, read-only catalogue and downloadable data pack from this repository first. Reuse Studio models/rendering where practical; generate distribution formats from one artwork authority. Defer a separate repository, npm package and hosted service until a real consumer justifies their maintenance.

## Milestones

### 1. Inventory and document access

- Trace original grids → selected snapshots → catalogue overlays → runtime derivations. Include cats, independent tracks, props and compositing recipes; identify artwork absent from the generated library.
- Generate an inventory with stable asset IDs, type/category/tags, dimensions, source path, exact version hash and ancestry. Record origin, review state and exact-version runtime integration separately. Keep development/archive filters explicit; select reusable downloads deliberately.
- Document current browsing/export commands and add an obvious artwork entry point to the README/technical guide. State coverage and live-store exclusions.
- Review distribution scope against the existing MIT licence and retained asset provenance; include applicable licence/attribution information in exports. Do not infer ownership from grids or change licensing during extraction. Record and omit assets with unresolved distribution scope from the distributable selection.

**Exit:** a fresh checkout can list selected artwork and trace every entry to an exact source version. Gaps, exclusions and licence information are documented without accessing private stores.

### 2. Portable pack and one small consumer

- Define a versioned JSON schema with stable IDs distinct from content hashes, dimensions, token legend, transparency and resolved palette defaults. Preserve source rows, frame IDs/order, millisecond holds, enter/cycle/exit roles, loop/one-shot intent, facing, anchors, gaze/contact metadata and optional tracks/masks/recipes. Retain unknown metadata through round trips; report unsupported features explicitly.
- Distinguish authored timing from catalogue preview defaults and runtime clocks. Document pixel coordinates, mirroring and palette roles. Keep exact source and labelled derived variants separate; do not bake runtime corrections or gaze into originals.
- Generate deterministic per-asset JSON and a complete archive with manifest, schema, licence notices and checksums from selected immutable sources. Allow consumers to take a few assets without importing Studio or the card. Document schema compatibility separately from artwork versions; retain aliases/tombstones if IDs change.
- Add a tiny plain HTML/canvas example loading the pack without Home Assistant, Studio storage, card registration or evaluation of card code. Explain which motion/compositing features need an adapter.

**Exit:** another local project can display a walking clip, a resting clip and a prop directly from exported data. Rows and metadata round-trip exactly, and rendered fixtures match selected sources. Track/mask examples reproduce correctly or document their supported fallback. Runtime artwork remains unchanged.

### 3. Searchable visual catalogue and image downloads

- Build a read-only view with shared Studio capabilities where feasible. Search/filter by category, tags, type, origin and review/integration state. Show animated thumbnails, dimensions, frame counts, timing and exact source/version details.
- Offer copy/download of rows and JSON, transparent PNGs and sprite sheets with a layout/timing sidecar. Use nearest-neighbour integer scaling and explicit palette choices. Label flattened independent-track previews with composition settings/seed. GIF preview export follows the existing Studio export backlog; JSON remains the master.
- Support a static build or documented local server without authoring saves/private services. Provide keyboard access, accessible labels, pause/reduced-motion handling and usable mobile browsing.

**Exit:** a new user can find, preview and download an asset without learning the card implementation. Verify download/reimport, transparency, palettes, registration and representative tracks/recipes. The viewer cannot write artwork or receipts.

### 4. Distribution after a reuse pilot

- Have one independent project consume the pack; record missing metadata/adapter needs. Start with versioned release archives. Consider ESM/npm only if the pilot needs imports or shared rendering.
- Add repeatable pack builds, checksums, schema validation and source-to-export pixel/metadata comparisons to CI. Maintain an explicit export selection and changelog; never automatically publish newer live saves.
- Split into a separate artwork repository only if release cadence, licensing scope or ownership needs diverge. Any split must preserve one authoritative source, reproducible generation and pinned versions.

**Exit:** a clean consumer can pin a pack version, verify its checksum/licence notices and upgrade with documented compatibility. Pixel Cat Card gains no runtime network dependency.

## Priority, boundaries and verification

ART-13 follows current release acceptance work. Milestone 1 is the first bounded deliverable; do not require a package registry or new hosted service. Coordinate stable IDs/aliases with STUDIO-08 without requiring its taxonomy migration. Reuse STUDIO-01/06 for shared capabilities, STUDIO-05 for portable project semantics and STUDIO-09 for tracks. Prop palette work remains PROP-06. No new artwork or behaviour is required.

Preserve pixels, lineage and exact-version receipts. Do not repair malformed artwork during extraction: the audit excludes `BOX_EXIT_FRAMES[2]` for a 23-cell row; retain the exclusion or separately review a correction. Do not promote candidates to runtime, publish private attachments/live `.studio-data/`, or restart Studio for this work.

During implementation, use focused schema/export/round-trip checks. Visually compare representative frames, both facings, palette variants, unequal holds, independent tracks and variable-size props. Run required full checks and reproducible builds once on final relevant changes; if runtime packaging changes, also prove pixel/metadata and behaviour equivalence. This planning-only change needs link/content and whitespace checks, with no build or HA deployment.
