# Shared toy motion dev trial

3 December 2026. [Design](../design/SHARED_TOY_MOTION.md) · [Toy motion lab source](../../prototype/toy-motion-lab.html).

## Iteration

- The first cat-only fixture exposed a dependency on visible beds. The toy-floor alias now exists for a configured toy button even when the owner hides the bed and disables automatically seeded mice. Home placements use a clear part of that floor before checking nearby cards.
- A same-frame burst had every toy fall together and therefore offered little opportunity for pile contacts. Drops now stagger by up to 340 ms. A single temporary prop contact slides sideways onto the floor. Twenty helper updates in one browser frame produce 20 toys on the same home floor.
- Capture on the initial mouse press keeps a pointer attached to a toy smaller than the drag threshold. Movement beyond the threshold starts the held phase, and release uses recent pointer velocity. Swipe-sized motion on touch still belongs to dashboard scrolling unless the toy has been deliberately held. A physical phone/tablet pass is still needed.
- Mouth releases and rolling edge falls now use the shared trajectory step. The ball keeps the authored contact, roll friction and edge-without-landing behaviour. The cat notices a fresh throw through observed prop memory. The final refinement allows a route to the observed landing on the cat’s own loose-toy floor through its real home support.

## Live evidence

- The final build passed 134 Node suites, 36 Chromium checks, two reproducible builds and exact local, Samba and HTTP SHA-256 verification. SHA-256 `c3decb2fe770e116be230a70a09f54b01439a244f7a832ee6be505eb4614816d`. The live Toy Button view loaded the final bundle and landed a helper-spawned fish on Miso’s floor.
- **Toy Button** and **Toy Tree** are two appended views in the Testing dashboard. Exact readback matched the previous dashboard plus those two views. The release resource, other resources and other dashboards were outside the write. Both views use the existing test Button helper.
- On Toy Button, six real presses supplied six props on Miso’s home floor. Two sampled landings recorded a pile contact. A live drag threw a ball past the usable scene, then the same prop ID returned to the home floor.
- On Toy Tree, **Cat controls & diagnostics → Play & props → Mouse on upper perch** produced a mouse that walked off the upper perch and landed on the lower platform. Desktop and narrow Chromium replay the same geometry.
- The settled 27-cat Testing view accepted eight presses and produced eight extra toys. Its rolling monitor reported 9 frames above 50 ms across 547 frames at the sample point. That is a dashboard observation covering the visible workload and start-up, not a timed export of the exact button-click interval. Presses sent while the dashboard was still initializing were skipped.
- The cap for this dev trial is 24 temporary toys on each view. At capacity the next accepted drop replaces the oldest idle toy. Held, carried, claimed and airborne toys are protected. The normal five-minute expiry remains.
- Airborne attention and starting a checked route were deterministic test cases. A naturally occurring live pursuit and physical touch throwing remain to be observed. Midair bat and mouth catches remain a later artwork/contact trial.

## Refinements to revisit

| Area | What became hard to follow | Next small step |
| --- | --- | --- |
| Prop scene | The shared tick handles prop lookup, lifetime, motion, world perception, depth and DOM paint in the same loop. | Separate the frame's prop state updates from its rendering and publish observations from the resulting state. Keep the current shared clock. |
| Physical support identity | Home floor aliases, native card IDs and guest tree IDs encode related geometry differently. Carrier, prop and routing code each translate some of those IDs. | Introduce a common physical support key and apply it at lookup boundaries. Keep existing card and resident IDs stable. |
| Hunting and observations | Toy eligibility spans mouth, social encounters, reactive batting and click invitations. Each checks some combination of ownership, animation and visibility. | Review which checks are shared before extracting a single eligibility check. Keep the distinct optional behaviours and authored contacts. |
| Packaging | The inline resource size guard has pushed unrelated helpers into the box module. | Plan module ownership by feature and preserve the current import order and reproducible artwork. This trial removed the existing second write of the generated box file. |

## Rollback

The ignored `.release/shared-toy-dev-backup-20261203/` holds the exact prior dev asset, resource row and Testing dashboard backup, plus both staged HTTP readbacks. The prior dev resource is `/local/pixel-cat-card-dev/fb48fbc70191423c/pixel-cat-card-dev.js`. For a dashboard rollback, remove just the two appended test views after confirming their current contents.
