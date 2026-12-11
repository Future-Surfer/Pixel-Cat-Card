# Cat flap

Turn on **Cat flap** under **Make them at home**. Tap the flap to invite a guest onto the resident’s floor. The live guest shows through the frosted pane. The top hinge lifts during the crossing, falls after clearance, and can reverse if a guest arrives while it falls. An occasional guest can arrive on its own while the flap is visible and there are no other guests at that home. Each guest gets its own coat, personality, and randomly timed visit of about five to ten minutes. Guests can roam and use the dashboard’s shared toys. Occasionally a guest arrives carrying a temporary mouse and leaves it for the other cats. When a visit ends, the cat heads back to the flap and walks out.

The card controls still belong to its resident. Guests exist for the current dashboard session. With reduced motion enabled, the flap stays closed.

Open the [cat flap lab](../../prototype/cat-flap-lab.html) through the local gaze-lab server. It has two enabled homes, a default home, and an **Add toy** button. In Frame Studio’s **Props lab**, the editable frames are **Cat flap · closed**, **Cat flap · ajar**, and **Cat flap · open**. The frames and their provenance are in the [flap artwork snapshot](../../frame-studio/user-sequences/cat-flap-first-pass.json). Keep their sizes and floor edges aligned when editing.

Testing → Cat Flap A/B offers two Dev-only trial cards. Both use one shared floor. In B, the raised sill is illustrated and the guest’s forward hop settles its front paws before its hind paws, then turns into its side-on walk. The [A/B lab](../../prototype/cat-flap-raised-lab.html) uses the same renderer, and the [trial poses](../../prototype/cat-flap-raised-poses.json) import into Frame Studio.

The MIT-licensed [LEM-HUB fork](https://github.com/LEM-HUB/Pixel-Cat-Card-Fork) uses permanent residents, per-cat personalities, and a shared dock. The flap implementation uses this repository’s cat runtime and original artwork.
