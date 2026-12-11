# Cat flap trial

Turn on **Cat flap** under **Make them at home**. A knock gives immediate feedback, then a visitor appears after a random 0.7–2 second pause. Each card holds one visit at a time. **Occasional walk-ins** is a separate opt-in and checks for a visible card after 90–180 seconds. With reduced motion, a visitor appears in a still pose.

The resident keeps its regular home, surfaces and behavior. The visitor stays in the flap lane and chooses a coat and one of three behaviors each visit. Bold cats stride farther, shy cats pause at the opening, and playful cats make a quick outward run and return. They use the existing cat sprites and disappear through the flap on departure. Named returns and visitor roaming are outside this trial.

Open [Cat flap lab](../../prototype/cat-flap-lab.html) through the local gaze-lab server. It has two enabled cards and one default card. In the local Frame Studio **Props lab**, look for **Cat flap · closed**, **Cat flap · ajar**, and **Cat flap · open**. Their initial editable assets and provenance are in [the flap artwork snapshot](../../frame-studio/user-sequences/cat-flap-first-pass.json). Keep the frame sizes and the floor edge aligned when editing the family.

The MIT-licensed [LEM-HUB fork](https://github.com/LEM-HUB/Pixel-Cat-Card-Fork) hosts a roster of permanent residents and can share one dock or omit the dock. It assigns starting slots and per-resident personalities, and it prefers the appropriate resident when a card is clicked. The flap uses independently timed, temporary visits with one existing permanent resident per card. The implementation and artwork were authored in this repository without copying fork assets or source.
