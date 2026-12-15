# Tiny-Taps

A game for my kids.

**Play it:** https://lucmanaly.github.io/tiny-taps/ — open it on a phone or
tablet, then "Add to Home Screen" to install it.

Twenty-five toddler-friendly mini-games in one small web app — no ads, no links,
nothing to buy, works offline once loaded:

1. **Peekaboo** — tap tiles to reveal animals and hear their real sounds; every tap is a win
2. **Animal Sounds** — hear an authentic recording, tap the animal that makes it
3. **Colors** — tap the balloon that matches the color
4. **Shapes** — tap the shape that fits the dashed outline
5. **Counting** — tap each animal to count it aloud; badges and a big numeral track the count (1–5 or 1–10 — press-and-hold the corner button)
6. **Number Book** — tap one giant number to hear it and turn the page; switch between every number from 0–100 and tens/place values through one trillion, with an instant reset
7. **Puzzle Fit** — choose Animals or Shapes; fit animal silhouettes, or build a toy from chunky shapes (car, rocket, boat, house, train…) and watch it come alive
8. **Feed Me** — drag (or tap) the right food to the hungry animal; one happy bite and the next friend arrives
9. **Coloring** — choose any sketch from the picture sidebar (animals or characters), fill complete grouped regions, undo one fill at a time, come back to unfinished pictures, and save with a separate Done button to an in-app gallery
10. **Matching** — flip cards to find the matching friends; two pairs at first, up to four as the child gets the hang of it
11. **Music** — a rainbow xylophone that remembers the tune just played (replay lights the bars), keeps up to six tunes, and can play its notes with a real animal sound
12. **Bubbles** — pure free play; pop the bubbles
13. **Stickers** — every fifth win in any game earns a sticker; fill the Animals, Shape Builder Toys and Feed Me Treats sets, then decorate the Farm, Jungle and Ocean scenes
14. **Shadow Match** — tap the animal that matches the silhouette
15. **Big or Small** — tap the big (or little) version of the animal
16. **Patterns** — a color sequence marches by; tap what comes next
17. **Sort It** — drag (or tap) each animal to its home: the farm, the water or the jungle
18. **Wash the Animal** — rub the mud off with a finger until it shines
19. **Trace It** — choose Alphabet, Shapes, Numbers, Animals or the child's own name and follow each dotted stroke; a glowing dot shows the way
20. **Play House** — a storybook dollhouse and garden to swipe between. Everything answers a touch and almost everything can be picked up and carried: toys, the pram, the big brother, even his baby sister. She asks for things with a picture in a thought bubble (her teddy, her bottle, her brother…); helping her, giving her a ride or playing peekaboo snaps one of ten "Play Together" photos that fill the frames on the wall. Put him to bed to bring the night, drag the sun down or tap the moon for morning, tap the cloud for rain (puddles to jump in), snow (build a snowman) and a rainbow, dress him for the weather, find animals hiding in the bushes (and feed them from the garden), bounce higher with every tap on the trampoline, lay the baby in her cot for a lullaby, and grow carrots, tomatoes, strawberries, pumpkins and flowers in the vegetable patch, then pick them with the brother for his sister
21. **Baby Boo** — explore the lavender house, jungle path and moonlit pond with Boo and Purple Monster; carry objects, glow, share candies, send a candy or flower on a leaf boat, and return to Mommy and Daddy. Side trips: peekaboo in the Pumpkin Patch and musical logs in Firefly Grove. Tap or drag, with per-child saved adventures and optional sound.
22. **My First Words** — a flashcard deck with storybook animal illustrations, everyday object photos, and Animals, Shark Family, and Objects filters; tap the pictured object to hear its name in one consistent bundled voice, or swipe anywhere on the game screen to move through the selected deck; an optional Find it mode plays a word and asks for its picture
23. **Things That Go** — open garage doors to send vehicles on their way, or listen to a vehicle sound and find its picture
24. **Paint Pots** — add two paints, stir to mix, and keep the colors made; Make it asks for a picture's color
25. **Silly Faces** — dress up a kid, monster, potato, or robot with playful face parts, hats, and extras

The animal library spans 23 friends — from cat and cow to dinosaur, shark,
giraffe and zebra. Seventeen of them come with authentic recorded sounds; when a
game shows a single animal, it says hello with its real voice.

Gameplay is intentionally quiet. Counting and Number Book speak only a tapped
number, Big or Small speaks only the target size at round start, Trace It
speaks only the completed letter, shape, number, or animal name, and Play House
says only a single name (an animal, a toy, an outfit, the weather).
Recorded parent praise and encouragement remain active. The Home button
responds immediately to one normal tap.

## Parent settings

Press and hold the gear button (bottom-left of the menu) for two seconds to
open parent settings, so a toddler's tap can't wander in. Settings holds the
children's profiles, learning stage, volume, voice, tap-to-place, calm mode and
the bedtime timer, the games on the menu, on-device progress, sound and art
credits, the app version, and — best of all — **recording your own voice** for
praise and encouragement. Recordings are stored on-device only.

Tiny Taps 3.0 adds three developmentally focused menu presets:

- **Little Explorer (18–30 months)** — six simple, success-first games
- **Early Learner (2½–3½ years)** — colors, shapes, sounds and first puzzles
- **Growing Thinker (3½–4½ years)** — patterns, sorting, tracing and memory

Parents can still make a custom menu. Colors, Shapes, Animal Sounds,
Counting, Matching and Patterns automatically adjust among three difficulty
levels based on recent play. A private parent view shows favorite games,
completed activities and concepts currently being practiced. This history
never leaves the device and can be reset at any time.

## Adding sounds for the newer animals

Butterfly, dinosaur, fish, giraffe, shark and turtle intentionally remain
voice-only. Tiny Taps does not use a fabricated dinosaur roar or substitute an
unrelated ambient recording for animals without a clear, toddler-recognizable
call. To add a verified recording later, drop an `.mp3` into
`assets/audio/` (short, trimmed, toddler-friendly; check the license and add
it to `assets/CREDITS.md`), then set the animal's `sound:` path in
`js/data/animals.js` and add the file to `sw.js`'s asset list. Every game —
including Animal Sounds — picks it up automatically.

## Running it

It's a static site — open `index.html` via any web server, or use the
[GitHub Pages URL](https://lucmanaly.github.io/tiny-taps/). On a tablet: open the URL, then "Add to Home Screen" to
install it fullscreen; it works offline afterward.

## Credits

Animal sounds and the Play House children's voices are authentic recordings
from Wikimedia Commons under CC0, public-domain, CC BY and CC BY-SA licenses —
see [assets/CREDITS.md](assets/CREDITS.md) for every file's source, author, and
license. The app shows the same credits in Settings → About & credits. Animal
artwork uses the generated storybook library; coloring pictures remain editable SVGs. Other
artwork includes original SVG scenery and supplied character illustrations.
UI sounds are synthesized in-app with WebAudio.

## License

The source code is released under the [MIT License](LICENSE). Media in
`assets/` and `source/` is not covered by it: the animal and children's voice recordings keep
the Creative Commons licenses listed in [assets/CREDITS.md](assets/CREDITS.md),
and the supplied artwork and photos are not licensed for reuse.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).
