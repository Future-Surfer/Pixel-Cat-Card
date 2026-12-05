# Household entity triggers

The [roadmap](../ROADMAP.md#household-entity-triggers) owns priority. The [shared toy motion trial](../history/SHARED_TOY_MOTION_DEV_2026-12-03.md) covers repeated presses, home-only dashboards and toy physics.

## Editor and setup

Add a collapsed **Household interactions** section to the Companion editor, with both entity fields empty by default. Put the on-card toggle, button style, toy and lifetime under **Make them at home**. Use searchable Home Assistant entity pickers with names and IDs. Allow clearing a selection and preserve unrelated and advanced YAML fields on save.

| Field | First supported inputs | Help text |
| --- | --- | --- |
| **What gets your cat’s attention?** | One Home Assistant entity | “Pick a light, switch, remote button or sensor. The cat only reads its state.” |
| **When to notice** | **Automatic**, **Turns on**, **Turns off**, or **Any state change** | Automatic uses a fresh button press or a light, switch or binary sensor turning on. Use **Any state change** for another type of entity. |
| **Show Add toy on the card** | Optional card control. Older configurations inherit their general controls setting until this is set explicitly. | “Add a separate button to put out a temporary toy.” |
| **Add toy button style** | **Icon only** or **Icon and text** (default). | “Choose how the button looks on this card.” |
| **Toy button helper** | One Home Assistant Button helper (`input_button`) | “Add this helper as a button on any dashboard. A press puts a temporary toy out for the cats on this view.” |
| **Toy** | Ball, mouse, fish, yarn ball, feather or **Surprise me**. Default is **Surprise me**. | “Choose which toy appears on a button press.” |
| **Toy lifetime** | Visible when the card button is enabled or a helper is selected. Default 5 minutes, proposed range 1–30 minutes. | “Unused button toys fade out. A cat can finish playing before the toy disappears.” |

The ball uses the existing roll and bat behaviour. The mouse can wander. Fish, yarn and feather settle after spawning and can move when a cat or player interacts with them. Fish, yarn and feather reuse the existing paw and mouth interactions with their own pixels and hit extents. The dev trial reads the exact first-revision gallery drafts without altering their pixels, origin or review status. **Surprise me** shuffles all five toy types and uses each one before starting the next round. Explicit toy choices use that toy every time.

Create a [Button helper](https://www.home-assistant.io/integrations/input_button/) in HA and use a button card for it on the tablet. The cat card reads the helper's state. The dashboard button presses the helper. Missing or unavailable sources get a quiet explanation in the editor. Edit previews do not spawn actors, accept cues or create toys.

```yaml
# Optional additions to a cat card's existing YAML
attention_entity: light.hallway
attention_rule: auto
show_spawn_toy: true
spawn_toy_style: icon
spawn_toy_button: input_button.cat_toy
spawn_toy_kind: mixed
spawn_toy_minutes: 5
```

Existing `attention_sensor` YAML still works. A physical remote can be picked directly when its integration exposes an `event` or `button` entity. Device triggers that have no entity can still be bridged through a Button helper and an HA automation. [HA event entities](https://www.home-assistant.io/integrations/event/) · [HA button entities](https://www.home-assistant.io/integrations/button/)

## When an entity gets the cat’s attention

- A matching state change gives an eligible cat one brief opportunity at its next safe pose boundary. For example, turning on the hallway light and detecting motion there can each serve as a cue if that entity is selected. The cue contains no direction. The card never turns on the light or presses a device button.
- A dozing cat can stay asleep. A loafing or alert-lying cat can hold a small acknowledgement, sit into the existing yawn when the authored transition fits, or occasionally choose the existing paws-up roll on a clear support. Use the current back-roll clearance and furniture checks. A seated cat can yawn in place. Avoid new eye or ear animation tracks and a fixed acknowledgement sequence.
- Cats make their own choices. Start with a short cue window of around 5 seconds and a per-cat cooldown around 30 seconds. Drop cues during committed movement or play, pickup, Pause, editing, blocking dialogs, hidden views and reduced motion. A cue must never cut off a landing, pull a cat out of an enclosed rest, or override settling. Allow a calm response at a safe boundary when eligible.

## When someone presses the toy button

- A new Button helper timestamp represents one press. Register at most one spawn per helper per live view, even if several cats select it. Check a bounded set of nearby visible supports using known routes and direct reach checks. Skip the press if none has a checked way there and home. Spawn and expiry update only the affected prop points. Cats can notice the toy through existing perception and play choices.
- Both buttons share a cap of **24 temporary toys per view** and accept repeated presses. At the cap, a successful spawn replaces the oldest idle temporary toy. Skip the press if every toy is in use or no eligible cat and safe placement are available. Configured furniture and ordinary toys are outside this cap.
- Record a deadline for each button toy. After it expires, give an idle ball a short fade, then remove it. When a toy is in use, wait for a safe end to the current bat, roll, claim or carry before retiring it. While retirement is pending, stop new claims after the current interaction ends. Reuse existing cancellation and release cleanup if a surface disappears or the view is torn down. Remove the toy's visual, advertised route points, and ownership references together.
- A ball can roll off a support, land below or leave the play area through the existing physics. That makes an occasional natural ending. The expiry and cap provide reliable cleanup even when cats ignore the ball or a lower surface catches it. Button toys are temporary per-view props and are not saved in dashboard YAML.

## Delivery and checks

1. Add the attention-sensor picker and safe-pose trial to the HA dev card. Compare the yawn and back-roll on the actual hallway view, including quiet outcomes and multiple residents.
2. Add the Button helper picker, lifetime control, and temporary-ball lifecycle. Try it on a real shared tablet, including a burst of presses and a press while the cat is occupied.
3. For both trials, establish the first HA state as the baseline and require a fresh change after reload, editor save, reconnect or an unavailable period. A never-pressed helper can start at `unknown` and accept its first press. Ignore repeated HA updates and skip arrivals or presses while the view is hidden, in edit mode or blocked by a dialog, or all relevant cats are paused or running in reduced motion. Use only configured entity states and existing lifecycle boundaries. Test save, clear and reopen, existing YAML round trips, missing entities, and that an unrelated HA state update has no effect.
4. Check multiple cats sharing one helper, the cap under sustained presses, expiry during play, lost supports, removal and returning to a cached view. Watch native controls, dialog opens, Pause and Reduce Motion. Confirm repeated events leave no extra overlay nodes, claims or stale route points. Use the dev card for household feedback before considering stable rollout.
