# Toy character and chewing dev trial

4 December 2026. This builds on [shared toy motion](SHARED_TOY_MOTION_DEV_2026-12-03.md).

- A feather uses lighter gravity, damped motion and a side-to-side drift. It alternates the exact resting and lifted gallery poses during flight and retains the resting pose after landing.
- A yarn strand trails the direction of travel, including during drops and throws, and droops at rest. The runtime paints it separately from the yarn body, so the strand can follow movement in either direction. Unravelling lengthens the strand from five to seven native cells.
- The fish stays where it lands until moved by play or a pointer. Paw contact can still scoot it and the existing mouth pickup remains available. The original mouse still has autonomous motion.
- The ball gets an impact-scaled rebound above a speed threshold. An ordinary spawn drop bounced once in the fixture and on HA. A harder scripted throw was checked for one or two rebounds followed by rest.
- Toy chewing uses the existing eating pose and mouth contact, then emits a single pooled, toy-coloured fibre burst. The vinyl-style fish changes from intact to torn and yarn from wound to unwound. The prop keeps its identity and expiry. A toy bite does not count as a meal.
- Runtime condition pairs use matching first-revision gallery drafts. Yarn body rendering omits the authored static string pixels so the physical strand can be drawn separately. Source artwork, review status and provenance were preserved. The original mouse and ball have their classic art. The feather pair represents pose, with no chew damage state.

**Evidence.** 134 Node suites, 40 desktop and narrow Chromium checks, and two reproducible builds passed. Browser coverage verified both wear states and yarn strand cleanup. On the live **Toy Button** view, a ball recorded one bounce, fish rested where placed, yarn had a drawn strand, and a chew offer changed the same fish to its torn state. Use **Cat controls & diagnostics → Play & props → Offer toy to chew** for a direct trial on a free cat with a reachable fish or yarn.

SHA-256 `7e8742c23342fcb3f50f3f31d02c45be901864f88d9c803159f64e391fa71f3e` matched the local, Samba and served resource. Only the dev registration changed. The prior resource and bundle are backed up in `.release/toy-character-dev-backup-20261204/`. Restore the previous dev URL under `/local/pixel-cat-card-dev/c3decb2fe770e116/` to roll back.
