# Integrated toy button and placement awareness

4 December 2026. Dev trial on Testing → Toy Button and Toy Tree.

- **Spawn toy** sits in the card corner outside the diagnostic row. The button has its own visibility switch. Existing cards inherit the controls setting until a specific choice is saved. The on-card control and HA Button helper share the selected toy, lifetime, support checks, physics, and per-view cap. The helper still deduplicates one timestamp across cats.
- The yarn strand starts inside the sprite and uses its rendered pixel grid in flight, on the floor, and while carried. The feather sweeps back and forth while descending, with pose and tilt tied to sideways motion.
- A successful player drop on furniture or close to a toy or companion can bias the dropped cat's next choices for five seconds. Beds favour resting poses, trees favour sitting and surveying, and nearby toys or peers favour looking and eligible existing interactions. The cue is specific to the landing. A toy hunt still needs real visual awareness, a safe approach and return, and a voluntary play choice. Existing social availability and pair cooldowns still apply.
- The first layout added a row and could cover Pause on tightly stacked fixtures. The corner placement keeps the dock and Pause in their original flow. Desktop and narrow regression checks cover it, reduced motion, cached view reconnect, shared tree drops, and helper and on-card toy placement. All 134 Node suites and 40 Chromium checks passed. Two full builds reproduced the same outputs.
- For a later refinement pass, prop support resolution is repeated in the scene renderer, mouth affordance and physical motion helpers. Consider consolidating these once all three agree on home-floor aliases and shared tree identity.

The served dev SHA-256 is `0c64be7eb026169c9080bd483bbc1073e3b78ec6811fa67c4fd66ecacc706fe1`. Local, Samba and HTTP checksums match. All 63 unrelated resource rows matched on readback. Chrome verified the final corner placement and a successful spawn. The prior registration and exact bundle are backed up in `.release/placement-dev-backup-20261204/`. To return to the pre-trial build, restore the dev URL under `/local/pixel-cat-card-dev/7e8742c23342fcb3/`.

### Editor follow-up

The **Make them at home** section now groups button visibility, button style, toy and lifetime. The external helper remains in **Household interactions**. Existing configs default to **Icon and text**. **Icon only** keeps the accessible name. The [next release draft](../RELEASE_NOTES.md#next-release-draft) leads with this feature and the shared toy improvements.

Dev SHA-256 `3fe165a710d41936342e17cbfc17ed9e62855f0d48e9dca3b2ddae10396929a2` matched the local, Samba and HTTP copies. Chrome verified the labelled card and the icon-only editor preview without saving a dashboard change. The previous bundle and registration are backed up in `.release/spawn-style-dev-backup-20261204/`.

### Crowded dashboard follow-up

Charlie used the unset toy type, which previously meant ball. Nori was explicitly configured for mice. The default now shuffles all five toys without repeats within a round. Explicit picks still work, and the Toy Tree test card now uses **Surprise me**. A clear home floor gets first choice and less occupied checked nearby supports can share later drops.

Placement drops and throw returns land on the chosen support. Shared homes use a consistent toy-floor identity across observers. Short layout gaps keep temporary toys pending, and a failed placement can recover directly without repeating its pop. An off-page throw may pop back once.

Dev SHA-256 `e2e8b8469cc8ecca4fc82ac155633cca9152e02a7ddc91d1c56cf5f4601756cc` matched the local, Samba and served copies. On the 28-cat stress view and Toy Tree, Chrome verified one full five-toy rotation and all five visible landings. Initial presses while the stress view was still discovering surfaces could be declined. Exact previous bundle, registration and Toy Tree card backups are in `.release/toy-landing-dev-backup-20261204/`. Only the dev resource and Toy Tree card's toy selection changed.

### Feather flight follow-up

Feathers can stay airborne for up to 60 simulated seconds. When a lower support remains below the feather, passing the old vertical cutoff does not trigger recovery. Other toys retain the 2.4-second limit. The runtime regression throws a feather onto a support more than 160 native cells below its starting ledge and checks that the original throw lands. The same feather also landed after a pointer toss on the live Toy Tree view.

Dev SHA-256 `bca1256a6da300438051f6fec7af6f027adf41ac44291b220423640e38be1bd3` matched the local, Samba and HTTP copies. The prior URL and exact JS are in `.release/feather-flight-dev-backup-20261204/`.

### Yarn attachment follow-up

The previous grid alignment still let the scroll and depth manager move the yarn body independently of the strand. Both canvases now share one positioned element for scrolling, depth, carrying, fading and removal. The body canvas still handles pointer input. Browser coverage checks their relative position across a fractional scroll offset and verifies the worn strand and cleanup. Chrome on Toy Tree verified the same pixel offset at rest, during a pointer toss and after landing.

Dev SHA-256 `ff2d63f4385259b3fa9c124b47085b5af82ed40d738fe1ae4a65e68453c3c0d7` matched local, Samba and HTTP copies. The exact previous JS and registration are backed up in `.release/yarn-group-dev-backup-20261204/`.

### Yarn surface follow-up

The strand uses the existing held, carried and airborne states to distinguish free motion from grounded motion. When supported, it lays along the landing face, trails in the direction opposite a roll, and turns inward or shortens at an edge. A browser regression measures the bottom painted pixel against the floor. The live Toy Tree check confirmed the same strand switched to free motion on pickup and returned to the surface after a toss.

Dev SHA-256 `443188a74e9900c8bb1b99b6b0a839e9d9c6e931a413a4d05e93ffd12888ca7f` matched local, Samba and HTTP copies. The exact previous JS and registration are backed up in `.release/yarn-surface-dev-backup-20261204/`.

### Toy pounce follow-up

Stationary fish, yarn and feathers no longer have to pass the moving mouse’s facing check. A cat can use a shorter clear approach and hunt from its actual home floor when the prop uses the floor alias. After approaching, the cat turns to watch and must see the target before committing. Moving mice keep their pause-and-facing check, balls use batting, and the ordinary hunt cadence remains the same. The regression checks an autonomous hunt and landing contact on each of the three toy types. A live **Hunt a toy** invitation on Toy Tree recorded yarn contact after watch, sneak, wiggle and pounce. Natural frequency on the live dashboard was not measured.

Dev SHA-256 `b1e01f526f4c7cb9fea9ef73406a0d0350e3e219beb4c65420e1cfcbf4fb88f6` matched local, Samba and HTTP copies. The previous JS and resource are in `.release/toy-pounce-dev-backup-20261204/`.

### Close-range spawn reflex

A button spawn creates a short, local opportunity on the same support. A very close pop can prompt a look. An alert cat that actually sees the landed toy can choose a short pounce without the full stalk. Balls use the existing bat if already within paw range. Mood, reach, sight, occupied landing space and a per-cat cooldown keep responses optional. Sleep and ongoing actions retain priority. Automated controller tests cover regular and reflex pounces on fish, yarn and feather, and check that a cat can decline, stay asleep or look without striking. A fresh live Toy Button trial recorded a look at a nearby pop. Automatic pounce frequency on the live dashboard remains unmeasured.

Dev SHA-256 `12464d3f637929ddc665fa0998c68041b25cde75c76f0be151a6c77f6a166c0d` matched local, Samba and HTTP copies. Exact previous resource and JS are backed up in `.release/toy-reflex-dev-backup-20261204/`.

### Toy startle and watch follow-up

A visible spawn or return pop and the first physical landing can send separate local disturbance cues. Distance, contact speed and the existing prop-reaction setting and cooldown control responses. Rebounds reuse the impact record and recovery placements do not emit a fake impact. A nearby pop drew a watch on the live Toy Button view. Both event paths, impact strength and bounce deduplication passed in the simulation.

Toy hunts now share a seated posture between watch and notice. Brief breaks in visual observation preserve the phase, and transitioning back to watch preserves the seated animation clock. A live Toy Tree mouse hunt stayed seated while waiting for an opening.

Dev SHA-256 `3530e07ce59a381b3f2fc5c71604b801a6ecabfc46ea5287f3e2843bf2de2361` matched local, Samba and HTTP copies. Exact previous JS and resource are backed up in `.release/toy-reactions-dev-backup-20261204/`.

### Pounce followed by chewing

5 December 2026. A landed pounce on a pristine fish or yarn toy has a 35% chance to hand the claim straight to the existing chew action when a safe mouth stance is within seven native cells. Physical mouth contact still triggers the existing damage state and fibre effect. The toy persists and the cat records no meal. Node tests cover both variants and misses. Desktop and narrow Chromium verified an actual fish pounce followed by chewing and the same toy becoming torn. All 134 Node suites and 40 browser checks passed.

Dev SHA-256 `4a5ce4ac67cad34c40d092b1a3b93c3bffb14fd8d6e38781da99120137ec7f19` matched local, Samba and HTTP copies. The live Toy Tree view loaded and accepted a fish hunt invitation. The previous exact JS and resource are in `.release/pounce-chew-dev-backup-20261205/`.
