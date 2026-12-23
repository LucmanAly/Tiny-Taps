# Tiny Taps contributor guide

Tiny Taps is an offline-first toddler learning PWA built with vanilla JavaScript,
DOM/SVG/Canvas APIs, CSS, Web Audio, and browser speech synthesis. There is no
framework or build step. Keep interactions forgiving, touch-first, private, and
usable without reading.

## Folder map

- `index.html` — app shell and PWA metadata links.
- `js/app.js` — boot only: registers the screens and starts the opening.
- `js/shell/` — everything around the games: `screens.js` (the one `#screen`,
  `go(view)`, cleanup, idle re-prompt), `menu.js` (menu, Who's playing),
  `library.js` (learning stages, hidden games, Home/More groups, card tints),
  `game.js` (Home, mute, the `ctx` a game receives), `settings.js` with
  `settings-*.js` for its sections, `goodnight.js`, `splash.js`, `credits.js`,
  `device.js` (offline worker, wake lock, storage size).
- `js/games/` — one module per mini-game plus the registry in `js/games/index.js`.
- `js/games/babyboo/` — `model.js` owns serializable item/boat/adventure rules; `peekaboo.js` owns interruptible round timing/choices; `grove.js` owns temporary musical-log responses and sound coalescing; `world.js` owns lifecycle, gestures, movement, scene transitions and accessible hit targets; `art.js` draws scenery and animates anchored approved cutouts. `assets/babyboo/manifest.json` records layers, pivots, joints and provenance; `docs/baby-boo/` contains the game brief, combined project bible and asset catalog.
- `js/games/care/` — Animal Care: `world.js` (scene, the measurements for every
  screen shape, the animal, thought bubble, scenery taps), `wash.js`, `feed.js`,
  `home.js` (one step each: `begin(level, done)`, `hint()`, `end()`), `art.js`
  (garden, tub, blanket, homes drawn in code), `cast.js` (who visits, what they
  eat, where their faces are).
- `js/games/hideseek/` — Hide and Seek: `layout.js` (where the hiding places
  stand and how an animal sits in one), `art.js` (the meadow by season and by
  night, the hiding places, the cloud), `cast.js` (who hides, whose shapes are
  too alike, how much of a picture is head).
- `js/games/bubblepop/` — Bubble Pop: `cast.js` (the bubble colors, who rides in
  bubbles, the rounds; its sharks are in `js/data/sharks.js`),
  `eater.js` (what a shark does from hungry to gone), `bubbles.js` (how bubbles
  move and are drawn), `sealife.js` (chest, crab, whale, seaweed, friends),
  `art.js` (the reef in three lights).
- `js/games/numbers/` — Numbers: `trip.js` (one trip per number, from counting
  aboard to the party), `layout.js` (the plan of a rocket with n windows, and
  every position), `rocket.js`, `space.js` (stars, friends, planets), `party.js`,
  `pictures.js` (faces in windows, helmets, numerals), `art.js`, `cast.js`, and
  `book.js` (the number book).
- `js/games/puzzle/` — Puzzle Fit: `layout.js` (the toy, its toy box and every
  piece's place), `pieces.js` (loose shapes with faces: carry, throw, spit out),
  `toy.js` (one toy: its painted parts, how it moves, its face, the pile of
  friends on top), `ride.js` (the ride after it wakes), `scenery.js` (the moving
  world), `art.js` (what that world is painted with, in three lights),
  `cast.js` (who rides along, shape words, the animal bus).
- `js/games/memory/` — Matching: `layout.js` (the blanket and everybody's place),
  `cast.js` (pairs per level, lookalikes, the five places, lid colors), `art.js`
  (places, blanket, hiding places, food, cake), `cloth.js` (the blanket as a
  trampoline), `boxes.js` (one hiding place and who springs out of it), `hug.js`
  (two that match), `sky.js` (from the clouds to the moon), `flight.js` (the
  jumps, the moon, the fall), `cream.js` (the screen full of cream and the tongue).
- `js/games/words/` — My First Words: `fair.js` (the round: ask, act, board,
  ride), `cast.js` (each word's level, acts and lookalikes, choices per level, the
  four fairs), `layout.js`, `art.js` (dragon, cars, fair, big wheel, tunnel,
  castle), `waiting.js` (words on balloons),
  `acts.js` (what a word does when it comes to life), `dragon.js` (the train as a
  puppet), `ride.js` (track, camera, bouncy castle), `cards.js` (the picture cards).
- `js/games/vehicles/` — Things That Go: `town.js` (the telephone, the garage, the
  race through town, the parade), `fleet.js` (13 vehicles as puppets with faces),
  `cast.js` (which vehicle helps with what, doors per level, who lives in town, the
  four towns), `layout.js`, `art.js`, and `jobs/`: one file for each of the nine
  things a finger can do there, `kit.js` with what they share.
- `js/games/paintpots/` — Paint Pots: `studio.js` (the round: mix, paint, come alive,
  battle, wipe), `cast.js` (paints, mixes, levels, who is painted, three lights),
  `layout.js`, `art.js` (studio, pot, tins), `creature.js` (paints that are alive),
  `pot.js`, `flood.js` (the explosion), `paint.js` (everything that sticks to the
  wall or the glass), `model.js` (the plaster animal and what is painted of it),
  `tools.js` (balls, hose, brush), `alive.js` (the four things an animal does),
  `battle.js`, `cover.js` (the screen to wipe), `paper.js` (quiet finger painting).
- `js/games/faces/` — Silly Faces: `show.js` (the round: a head lands, parts are
  thrown, it wakes, acts, hangs), `pen.js` (a pen whose lines are rubber), `parts.js`
  and `heads.js` (43 parts, 12 heads), `face.js` (one face that can be pulled),
  `crowd.js` (the front row), `acts.js` (the five things a face does), `party.js`,
  `cast.js` (who sits there, levels, the four theatres), `layout.js`, `art.js`, and
  `mirror.js` (the quiet dressing room).
- `js/games/music/` — Music: `concert.js` (the round: who joins, the song, a turn, the
  bow), `cast.js` (who
  plays, which tone each animal sings, levels, the four festivals), `instruments.js`
  (ten instruments and how each is held), `dancer.js` (one dancing animal with its
  instrument), `crowd.js`, `lights.js` (floor, beams, speakers, notes), `layout.js`,
  `art.js`, `turns.js` and `turns/` (one file for each of the five turns), `choir.js`
  (the end), and `xylophone.js` (the quiet side).
- `js/games/trace/` — Trace It: `park.js` (the round: a slide, a race, a surprise, a toy,
  the party), `follow.js` (the rule that a stroke is only finished by going along it),
  `sets.js` (what to trace and how far the child has come), `path.js` (a drawn line as
  points on the screen), `slide.js` (the tube, its water, how it wobbles), `rider.js`
  (animals in swim rings, how anything floats and falls), `water.js` (the pool as a wave
  that can be pushed, drops, splashes, wet glass), `rush.js`, `acts.js` and `acts/` (one
  file for each of the five surprises), `toy.js` (the traced thing with a face),
  `party.js`, `cast.js` (who slides, the four parks, levels), `layout.js`, `art.js`.
- `js/games/coloring/` — Coloring: `room.js` (the round: color, wake, a surprise, hang it
  on the line, dance), `pages.js` (every page; `person` marks a drawing of a real person),
  `sheet.js` (the page as a live SVG and paint that runs), `paints.js` (12 colors, 6 magic ones,
  crayons with faces), `store.js` (album, unfinished pages, PNG), `cutout.js` (a picture cut
  out like a sticker), `acts.js` and `acts/` (one file for each of the five surprises and
  `sway.js` for bedtime), `party.js`, `picker.js` (all pages), `album.js`, `layout.js`, `art.js`
  (four doodle worlds, as lines and in color).
- `js/games/stickers/` — Sticker Book: `book.js` (the round: a packet, sticking, a surprise,
  home, the next page), `scenes.js` (what is saved), `cast.js` (faces, how a toy sets off,
  who fits which page, what a packet deals), `life.js` (a sticker that is alive: jumps,
  tricks, eating, driving, being held), `cuts.js` (their pictures, small and big),
  `things.js` and `things/` (what answers on each page, one file per page), `acts.js` and
  `acts/` (one file for each of the five surprises, `crew.js` for who takes part, `drift.js`
  for bedtime), `packet.js`, `tray.js` (the sheet), `pit.js` (the heap), `album.js` (the
  collection), `layout.js`, `art.js` (the four pages in cut paper).
- `js/games/homes/` — Animal Homes: `layout.js` (every position and which home a
  point belongs to, shared by the picture and the game), `art.js` (the whole
  world in one drawing, in three lights), `cast.js` (who lives where).
- `js/games/playhouse/` — Play House's world modules (camera/input, scenery art,
  sky and weather, house, garden, vegetable patch, toys, characters, photo
  wall, pet bird and cage (`petbird.js`), outside-fence visitors (`visitors.js`),
  the children's recorded voices in `voices.js`); the entry and its
  single voice trigger stay in `js/games/playhouse.js`.
- `js/engine/` — audio (with `audio/band.js`, a whole band worked out in code, `audio/songs.js`, six old songs and
  four ways to play them, `arrange`, and `audio/stream.js`, running water), speech, dragging (with tap-to-place), rounds, progress,
  celebrations, stickers, calm & bedtime (`calm.js`), child profiles
  (`children.js`), merged-game save migration (`migrate.js`), the storybook
  drawing kit shared by scenes drawn in code (`storybook.js`), scene particles
  (`fx.js`), smoke, flames and fireworks on a game's own canvas (`sparks.js`),
  animal pictures at two sizes for a canvas (`cutouts.js`), a picture cut out with a white
  rim like a sticker (`papercut.js`),
  landscape pieces such as the barn, palms, pines and clouds (`scenery.js`), the
  drawn face of things that come alive (`face.js`), a cutout as a puppet that chews,
  swells and swims (`puppet.js`), and UI helpers.
- `js/data/` — animal catalog, trace catalogs (including the My Name
  helpers), number lists, words and clip paths (`numbers.js`), My First Words' cards (`words.js`), Puzzle Fit Shape Builder blueprints (`builds.js`, whose `buildSvg`
  also draws the Sticker Book's toy stickers), the sharks that eat with the outline of their
  lower jaw (`sharks.js`), and displayed version.
- `css/main.css` — global screens, chrome, settings, safe areas, and shared controls.
- `css/games/` — one stylesheet per mini-game, plus `shared.css` (option cards, tap-to-place, round fade, sticker toast). Each is linked in `index.html` and cached in `sw.js`.
- `assets/` — generated storybook animal art, editable coloring SVGs, licensed animal audio, and credits.
  `assets/animal-art/` is the single animal-image library; `js/data/animal-art.js`
  resolves shared and flashcard aliases. All animal displays use its transparent WebP cutouts.
  Coloring keeps its original inline sketches in `js/games/coloring/pages.js` and
  its original parrot and Daddy Shark SVGs in `assets/art/`. The generated
  alternatives in `assets/animal-art/coloring/` are archived and never loaded.
  `assets/playhouse/` holds sprites sliced from the uploaded Play House sheets
  by `scripts/slice-playhouse-art.py`; `assets/audio/playhouse/` holds the
  children's giggles, coos, babble, yawns and sneezes (and a real rattle) cut
  from Commons recordings by `scripts/cut-playhouse-voices.py`.
- `scripts/check.mjs` — import, offline-asset, manifest, voice-boundary, and
  Play House voice-clip checks.
- `scripts/test-games-browser.mjs` (`npm run test:games`) — opens and plays every
  registered game at phone and tablet size. Each game needs a driver in
  `scripts/browser/drivers.mjs`. `scripts/test-migration-browser.mjs`
  (`npm run test:migration`) — updates a two-child device full of 5.33 data and
  checks nothing a child made is lost. `scripts/test-offline-browser.mjs`
  (`npm run test:offline -- <game>`) — installs the offline copy, cuts the network and
  plays a game to its end. `scripts/test-all.mjs` (`npm run test:all -- <game>`) — all of
  these and `npm run check` side by side, in about six minutes; `<game>` is the one
  played offline.
- `sw.js` — offline precache and network-first code/cache-first media strategy.
- `docs/ARCHITECTURE.md` — deeper system and game behavior reference.

## Shipped mini-games

The current registry contains 20 games: these 19 and Boo Crew (at the end of this file).

1. Hide and Seek — animals hide in a meadow (bush, log, hay, flowers, snow heap, barn, mushroom house) that changes with the seasons. Level 1 is pure peekaboo: every tap finds somebody. Level 2 plays a voice, level 3 shows a shadow in a cloud or, at night, turns whoever hides into a shadow; heads look out and the right one leaps out as big as the screen. A wrong one jumps up, wobbles, says who it is and ducks again. Replaces Peekaboo, Animal Sounds and Shadow Match; `js/games/hideseek.js` `start`, modules in `js/games/hideseek/`.
2. Bubble Pop — a coral reef, a hungry shark and bubbles everywhere. Each popped bubble shoots a pearl into its snapping jaws; it swells like a balloon, then whizzes around the screen popping everything. Level 1 eats every color (and names it), level 2 wants its own color or one size and spits the rest back out, level 3 has more colors and two sharks at once. Touching water blows a bubble, holding makes it boom, swiping counts, a rainbow bubble pops them all; four sharks bring the family parade and a new light. Replaces Bubbles and Colors; `js/games/bubblepop.js` `start`, modules in `js/games/bubblepop/`.
3. Numbers — a rocket for every number from 1 to 20: that many animals leap into its numbered windows as they are tapped (or swept) and counted, a big red button counts down, it blasts off, a finger steers it through stars, and a planet with the same number (one, two or three to choose from by level) is where everybody lands and parties under fireworks shaped like the number. A picture button switches to the quiet number book (0–100, or tens and place values through one trillion). Replaces Counting and Number Book; `js/games/numbers.js` `start`, modules in `js/games/numbers/`.
4. Puzzle Fit — build a toy, then ride it. 3–6 shapes with faces rain into a toy box; dragged, thrown or tapped into its dashed hole each says its recorded name and turns into part of the toy (a circle becomes a wheel); a wrong hole spits it out again. The last piece wakes the toy and it drives, sails, swims or flies off: a tap jumps or steers, a held finger is a turbo, animals leap onto a wobbling pile on top, there are ramps, mud, whales, hoops and block towers, and a wall of shape blocks to smash at the end. 19 toys by level, eight worlds, three lights. The picture button swaps the toys for a bus whose windows wait for animals. Replaces Shapes; `js/games/puzzle.js` `start`, modules in `js/games/puzzle/`, blueprints in `js/data/builds.js`.
5. Animal Care — one story per animal in one garden: wash it (every finger is a sponge that takes off exactly the mud it touches; then the shower waits, and only pours while a finger holds it), feed it (2–4 foods by level; a wrong one is pushed back and a thought bubble shows its favorite), take it home (2–3 of barn, pond, jungle and sky; whoever lives in a wrong one pops out and waves). Drag or tap throughout; replaces Wash the Animal, Feed Me and Sort It; `js/games/care.js` `start`, steps in `js/games/care/`.
6. Coloring — a doodle world in lines and a page as big as the screen. Living crayons (12 colors and a magic one that changes its pattern with every tap) flood a part from the finger; sliding fills what is still white, only a tap repaints; rubbing beside the picture colors the world. The star, or a few seconds of waiting once nothing is white, wakes the picture: everything turns to color, the picture is saved, cut out and jumps off the paper into one of five surprises (steals the crayon and has to be caught, a giant stamp, a kite, a crumpled ball, a chain of paper dolls) with a band that grows with every touch, then hangs on a line. Three on the line dance with older ones from the album under fireworks, and the world changes. Level 2 adds a wish for a color in a bubble, level 3 for a part too; nobody has to follow one. Drawings of real people are never crumpled up or made dizzy. Undo takes one color back, unfinished pages persist, the picture button opens all pages (All or Characters; starts closed, closes on every choice), the frame the album, where grown-ups hold ⤓ to export a PNG; near bedtime the picture only floats; `js/games/coloring.js` `start`, modules in `js/games/coloring/`.
7. Matching — a picnic: animals drop onto the blanket in baskets, pots, eggs, presents or under silver domes, show themselves and hide. A tapped lid flies off and somebody shoots out on a spring; two that match hug as big as the screen, two that do not get a pie, a dizzy spin or a sneeze that lifts every lid. Then the blanket throws everybody to the moon and back into the cake, and a giant tongue licks the screen clean. Level 1 has 2–3 pairs and the missing one giggles, level 2 up to 5, some big and little, level 3 up to 6, some with a shadow; five places; `js/games/memory.js` `start`, modules in `js/games/memory/`.
8. Music — a festival of animals. Whoever is touched leaps up as big as the screen, plays a flourish and lands in the band, and the song grows with every one of them; when the band is whole the lights go out, four clicks, and the song breaks loose (flames, fireworks, a dancing floor, lamps that follow a finger, every tap a note that fits, a tapped musician gets a solo). Then one instrument gets its turn over the whole screen, one of five: drums as trampolines, guitar strings to pull, a tuba that shoots animals against the glass, a piano to run over, a record to spin fast, slow and backwards. After three songs twelve animals sing and the child conducts, a note per tap. Level 1: three play and everybody fits; level 2: a shining place shows the missing instrument; level 3: a box only lets it be heard. Four festivals, six songs, four ways to play them, all sounds worked out in code. The picture button opens the quiet rainbow xylophone (remembers the tune just tapped, replay button, six tunes as chips, animal recordings instead of notes), which opens first near bedtime; `js/games/music.js` `start`, modules in `js/games/music/`.
9. Sticker Book — a pop-up book with four pages (farm, jungle, ocean, space). A packet falls in, a finger tears it open and stickers rain onto the sheet at the bottom, a newly earned one first; a tap sticks one, a pull puts it anywhere, it shoots up as big as the screen, calls and does a trick, and four things on every page do something with whoever is dropped on them (the barn fires it, mud, a plant that chews, a whale's fountain, a black hole). A treat makes everybody run, and its fan swells up and burps; toys drive, fly and stomp off with riders. Playing curls the corner of the page; then one of five surprises takes everybody along (a sticky ball, a paper plane, the book slams shut, a slingshot, a whirlwind), they fly home and the page turns. After three pages a heap of all the child's stickers. Level 1 shows the shadow of a sticker in faint color, level 2 dark, level 3 two turned ones; nobody has to follow it. Every child starts with six stickers and earns the other 46 in all games; the picture button opens the collection and the choice of pages. Near bedtime there is no packet and everybody only floats under balloons; `js/games/stickers.js` `start`, modules in `js/games/stickers/`, sets in `js/engine/stickers.js`.
10. Big or Small — choose the requested size; `js/games/bigsmall.js` `makeRoundGame` config.
11. Patterns — select the next color in a sequence; `js/games/pattern.js` `makeRoundGame` config.
12. Trace It — a water park where every letter, number, shape and animal is a slide. An animal in a swim ring waits at the start of a stroke; a finger pulls it along, the way it is written, a snack on the slide is a note of a song and joins the train, and the water comes in behind them. A glowing drop shows each stroke first (level 1), later only the first one or after a quiet spell. Whole, it says its recorded name, everybody races down (a finger on the slide is a dam), and one of five surprises follows: a heavy animal gets stuck, the slide becomes a snake that eats after the finger, it freezes and is smashed, a whale lifts it on a fountain, a shark slurps it up and burps. What is left is a toy with a face in the pool; after three (or a whole name) the pool runs over, a finger lifts the wave, and all sail out. Level 1 shows the whole tube, level 2 a faint one, level 3 only dots. Four parks (lagoon, chocolate, slime, ice). The picture button chooses the playing child's own name (from Settings → Children), letters, numbers, shapes or animals; parents choose the path width; `js/games/trace.js` `start`, modules in `js/games/trace/`.
13. Play House — a pannable dollhouse and garden: carry toys and both children, the baby's picture-bubble wishes, a brother's lullaby that puts her to sleep on demand, the baby's cot with a music-box mobile (she goes to it at bedtime), a pull-cord lamp, a weather cloud (rain over the whole garden, snow, rainbow) that follows the view, a sun and moon that stay on screen for day-night anywhere outside, bushes with animals that come out to be fed produce, an eight-apple tree that regrows while away, colourful perching birds, trampoline, pram, a persistent ten-photo sibling wall, real children's giggles, coos, babble and yawns for both siblings, and a per-child vegetable patch (plant seed packets, water with rain or the watering can, plants grow in daylight and shoot up at sunrise, bees and butterflies visit the flowers, the brother comes from anywhere to help and carries the harvest to his sister, a harvest basket); `js/games/playhouse.js` `start`, world in `js/games/playhouse/`, patch in `patch.js`.
14. Baby Boo — connected house/path/pond adventure with optional Pumpkin Patch peekaboo and Firefly Grove musical-log branches, carrying, glow, candy sharing, leaf-boat gifts and homecoming; `js/games/babyboo.js`, modules in `js/games/babyboo/`, approved layered art in `assets/babyboo/`; per-child saves under `childKey('tinytaps-babyboo-v1')`.
15. My First Words — a funfair with a dragon that is a roller coaster. Words hang from balloons, the dragon says one, and the right one comes to life as big as the screen in one of 24 acts (a lion roars, the sea comes in for a whale, chairs pile up, a bed is a trampoline) before it jumps into a car on the dragon's back; a wrong one says its own name and whizzes off like a leaking balloon. When every car is taken the dragon rides: up the hill, down, loops, a pool, a yawning mountain and off into a bouncy castle, where each word is thrown up and named once more. Level 1 starts with a single word, level 3 shows up to four with lookalikes; missed words come back more often. The picture button opens the quiet picture cards (swipe, tap to hear, decks Animals, Shark Family, Objects or All behind ⚙), which open first near bedtime; `js/games/animals.js` `start`, modules in `js/games/words/`, words in `js/data/words.js`.
16. Things That Go — a rescue town. The telephone rings, a bubble shows what went wrong and the garage opens 1–4 doors (by level); the wrong vehicle races once around the town, the right one bursts out and speeds through the street (a tap is a jump and a turbo). Then a finger does the job, one of nine: hose the naughty flames, dig a sleeping dinosaur out of a heap, hang a chain of friends under the helicopter, tug out a giant vegetable, draw the train's rails, feed litter to the garbage truck until it burps out a robot, swing the wrecking ball, sail through the flooded street and pull the plug, fly the plane through rain clouds until the sun comes out. After three jobs everybody is in the parade. At level 3 one call is only the sound of the vehicle; day, sunset, night and snow; `js/games/vehicles.js` `openTown`, modules in `js/games/vehicles/`.
17. Paint Pots — a white art studio. Two paints, alive and with faces, leap into a big pot (tap, drag or throw), a finger stirs until it explodes in the new color and says its recorded name; with that color a huge plaster animal is painted exactly where a finger goes (paint balls, hose or giant brush) and comes alive: it shakes, bounces off the walls, paints a rainbow or bursts into nine. After three animals come a paint battle, a rainbow bomb and a screen to wipe clean. Level 1: every mix is right; level 2: a bubble asks for a color, a wrong one is a giant sneeze; level 3: white too, and the bubble shows a thing of that color. The picture button opens a quiet sheet where finger paints mix, which opens first near bedtime; `js/games/paintpots.js` `start`, modules in `js/games/paintpots/`.
18. Silly Faces — a theatre of rubber faces. A blank head lands on the stage and the animals in the front row throw eyes, noses, mouths and hats at it (tap or drag); the old part flies off onto somebody's own nose. Whole, the face wakes up and does one of five things as big as the screen: shot from a catapult against the glass, singing as high as the finger goes until the lamps burst, a giant sneeze that blows its own face off, eating until it burps a rainbow, or bursting into fifteen little faces that sing. After three faces the animals get silly noses too and a photograph. Any face can be pulled like chewing gum at any time. Level 1: everything fits; level 2: copy a poster, a wrong part is blown back; level 3: four mixed choices. The picture button opens the quiet dressing room (a mirror, a tray with 43 parts, 12 heads, dice), which opens first near bedtime; its face is saved and opens the show; `js/games/faces.js` `start`, modules in `js/games/faces/`.
19. Animal Homes — sort animals into farm, jungle, sea and air: one full-screen world, one animal at a time in the middle, drag it or tap a place; it moves in and lives there. A wrong place is a joke (balloon, bubble, hay bounce, spin) and then a see-through copy shows the way. 4, 6 or 8 animals by level, then everybody dances and the light changes; `js/games/homes.js` `start`, modules in `js/games/homes/`.

Play House also has a pet budgie beside the trampoline: tap its cage to open
or recall it, tap the seed bowl to have the baby crawl over and feed it from
her hand, and tap the bird to make short flights and play with her. Outside
the house stands an interactive Halloween festival banner (`visitors.js`):
tapping it turns on Halloween mode with glowing jack-o'-lantern pumpkins,
fence bunting, porch cobwebs, and storybook ghosts, zombies, skeletons, and
vampires moving around the outside of the house; touching any creature makes
it run away from the house towards the windmill side (and pause roaming under
Calm or reduced motion). These are Play House features, not extra games.

## Core conventions

- Every game exports `{ id, title, icon, start(ctx) }`; `start` returns cleanup.
- Use pointer events and large targets. Prevent duplicate completion and stale timers.
- Record outcomes through `ctx.recordOutcome`; do not add scores or cloud tracking.
- Anything that belongs to one child (progress, stickers, pictures, tunes, faces,
  photos, the Play House garden, learning stage, menu layout, game mode choices) is read and written
  through `childKey(KEY)` from `js/engine/children.js`. Parent and device
  settings (volume, voice, recordings, tap-to-place, calm, bedtime) stay on
  plain keys. Child one keeps the original un-suffixed keys.
- Drag games use `js/engine/drag.js` `makeDraggable`, which also gives tap-to-place
  (tap an item, then a destination; a single destination receives a tap directly)
  unless a parent turns it off. Custom drag code (Shape Builder) mirrors it via
  `tapPlaceEnabled()`.
- Merging games: add the old ids to `MERGED` in `js/engine/migrate.js`. It copies
  progress and menu places to the new id for every child, once, and never
  deletes the old entries. A game that takes in another one under its own name
  lists itself with `''` (see `puzzle`). Extend `scripts/test-migration-browser.mjs` with it.
- Celebrations and motion follow `js/engine/calm.js`: confetti scales with the
  Celebrations setting and the device's reduce-motion preference; Play House
  skips its camera flash and hint sparkles under `quietMotion()`.
- For Baby Boo continuation, start with `docs/baby-boo/NEXT_SESSION.md` and its linked current sources.
- Baby Boo keeps the approved front-view cast and lavender house. Follow `docs/baby-boo/PROJECT_BIBLE.md`; no image generation or Sora. The original renderer/atlases were not supplied: preserve the extracted stock art and its shared anchors. Do not treat game adventures as Episode 1 history.
- Computer voice and saved parent voice are separate systems.
- Computer voice uses `speech.speakWord` only in two gameplay modules:
  Big/Small round-start target and Play House interaction cues (one name each, routed through
  `W.say` in `js/games/playhouse.js`; `js/games/playhouse/*` must not call
  `speakWord` directly). Numbers and My First Words
  use bundled Piper recordings and must not fall back to browser speech; so does
  Bubble Pop, for single color words, "big" and "little", Paint Pots, for
  single color words, Puzzle Fit, for single shape words, and Trace It, for the finished
  letter, number, shape or animal. New words go in `scripts/words.json`; the audio workflow
  records them on push.
- Those triggers contain one number/name value only. Do not add instructions or computer praise.
- No computer ever says a child's name. Trace It says its letters; the whole name is a
  parent's recording (Settings → Your voice, `rec:name:<child id>`), or a chime without one.
- Music has no words: instruments worked out in code, and animal recordings sung in tune.
- Silly Faces has no words: Web Audio effects, animal recordings, and the recorded
  children's laughs and sneezes of Play House. Things That Go and Animal
  Homes add animal recordings; no vehicle or category names are spoken.
- Parent praise/encouragement uses `speech.praise` and `speech.encourage`; preserve it.
- Authentic animal recordings and Web Audio effects are not computer narration.
  Neither are Play House's recorded children's vocalisations (giggles, coos,
  babble, gulps, yawns, sneezes): keep them wordless, play them through
  `W.voice` / `audio.playVoice`, and credit any new clip in `assets/CREDITS.md`.
- Trace progress must be sequential movement along the active path; a tap cannot complete it.
- Puzzle Fit is negative-space piece fitting (several pieces build one toy), never
  sequence continuation, and never a single-choice quiz. A new toy in
  `js/data/builds.js` also becomes a sticker; `npm run check` says what it needs.
- Bump `js/data/version.js` and the cache name in `sw.js` together for releases.
- Add runtime files needed offline to `sw.js` and run `npm run test:all -- <the game you changed>` (or `npm run check`, `npm run test:games`
  and `npm run test:migration` one by one).

## Display-mode constraints

Support both mobile Safari tabs and Added-to-Home-Screen standalone/fullscreen mode.
Use `100dvh` with a `100%` fallback, preserve `env(safe-area-inset-*)`, and keep
Home, mute, Settings, Mix, and Info controls out of notches and home indicators.
Avoid transformed ancestors around fixed controls because they change containing blocks.

## Read this when relevant

| Topic | Read | Main code entry points |
|---|---|---|
| Voice or parent recordings | `docs/ARCHITECTURE.md` Voice and audio | `js/engine/speech.js` `speakWord`, `praise`, `encourage`; `js/engine/recordings.js` |
| Navigation or game lifecycle | `docs/ARCHITECTURE.md` Navigation | `js/shell/screens.js` `go`, `openScreen`, `onLeave`; `menu.js` `showMenu`; `game.js` `startGame` |
| Shared round behavior | `docs/ARCHITECTURE.md` Game architecture | `js/engine/roundgame.js` `makeRoundGame` |
| Trace detection or catalogs | `docs/ARCHITECTURE.md` Trace It | `js/games/trace/park.js` `nextItem`, `advance`, `finish`, `whole`, `startAct`; `trace/follow.js` `nextPathPoint`; `trace/water.js`; `trace/acts.js` (what a surprise is); `js/data/trace-items.js` |
| Coloring | `docs/ARCHITECTURE.md` Coloring | `js/games/coloring/room.js` `open`, `dye`, `wake`, `awake`, `hung`, `startParty`; `sheet.js` `fill`, `flood`, `snapshot`; `acts.js` (what a surprise is); `pages.js` `PAGES` |
| Puzzle Fit | `docs/ARCHITECTURE.md` Puzzle Fit | `js/games/puzzle.js` `setup`, `holeAt`, `slam`, `wake`; `js/games/puzzle/ride.js` `createRide`; `js/data/builds.js` |
| Baby Boo adventure | `docs/baby-boo/GAME.md` and `ASSET_CATALOG.md` | `js/games/babyboo/model.js`, `world.js`, `art.js`; `scripts/check-babyboo.mjs`, `test-babyboo-browser.mjs` |
| Play House world | `docs/ARCHITECTURE.md` Play House | `js/games/playhouse/world.js` `createWorld`; `kids.js`, `sky.js`, `home.js`, `garden.js`, `patch.js` `createPatch` |
| Settings or local data | `docs/ARCHITECTURE.md` Settings | `js/shell/settings.js` `showSettings`; `settings-progress.js`; `js/engine/progress.js` |
| Children (profiles) | `docs/ARCHITECTURE.md` Children | `js/engine/children.js` `childKey`, `children`, `setActive`; `js/shell/menu.js` `showWhoIsPlaying`; `settings-children.js` |
| Calm mode, bedtime timer, keep mute | `docs/ARCHITECTURE.md` Calm and bedtime | `js/engine/calm.js`; `js/shell/goodnight.js`; `library.js` `mixPool` |
| Animal Care | `docs/ARCHITECTURE.md` Animal Care | `js/games/care.js`; `js/games/care/world.js` `measure`, `createWorld` |
| Hide and Seek | `docs/ARCHITECTURE.md` Hide and Seek | `js/games/hideseek.js` `newRound`; `js/games/hideseek/layout.js` `layout`, `poses` |
| Bubble Pop | `docs/ARCHITECTURE.md` Bubble Pop | `js/games/bubblepop.js` `nextRound`, `pop`; `js/games/bubblepop/eater.js`; `js/engine/puppet.js` `makePuppet`; `js/data/sharks.js` |
| Numbers | `docs/ARCHITECTURE.md` Numbers | `js/games/numbers/trip.js` `createTrip`, `setup`; `layout.js` `plan`, `measure`; `book.js` `openBook` |
| Matching | `docs/ARCHITECTURE.md` Matching | `js/games/memory.js` `prepare`, `tapBox`, `gag`, `everybody`; `js/games/memory/boxes.js` `createBoxes`; `flight.js`; `cream.js` |
| My First Words | `docs/ARCHITECTURE.md` My First Words | `js/games/words/fair.js` `choose`, `right`, `wrong`, `go`; `acts.js` `createAct`; `ride.js` `buildTrack`, `createRide`; `js/data/words.js` |
| Things That Go | `docs/ARCHITECTURE.md` Things That Go | `js/games/vehicles/town.js` `newCall`, `right`, `wrong`, `startJob`; `fleet.js` `FLEET`, `createRig`; `jobs/kit.js` (what a job is) |
| Paint Pots | `docs/ARCHITECTURE.md` Paint Pots | `js/games/paintpots/studio.js` `nextPicture`, `boom`, `hit`, `wake`; `cast.js` `mixOf`, `LEVELS`; `model.js` `mould`, `createModel`; `alive.js` `createAct` |
| Silly Faces | `docs/ARCHITECTURE.md` Silly Faces | `js/games/faces/show.js` `nextFace`, `fling`, `wake`, `startAct`; `face.js` `createFace`; `pen.js` `createPen`; `acts.js` `createAct`; `mirror.js` |
| Music | `docs/ARCHITECTURE.md` Music | `js/games/music/concert.js` `offer`, `choose`, `ready`, `go`, `startTurn`; `js/engine/audio/songs.js` `arrange`; `js/engine/audio/band.js` `createBand`; `turns.js` (what a turn is); `xylophone.js` |
| Animal Homes | `docs/ARCHITECTURE.md` Animal Homes | `js/games/homes.js`; `js/games/homes/layout.js` `layout` |
| Merging games, saved data | `docs/ARCHITECTURE.md` Children | `js/engine/migrate.js` `MERGED`, `migrateSavedGames` |
| Tap-to-place dragging | `docs/ARCHITECTURE.md` Game architecture | `js/engine/drag.js` `makeDraggable`, `tapPlaceEnabled` |
| Stickers and the Sticker Book | `docs/ARCHITECTURE.md` Sticker Book | `js/engine/stickers.js` `STICKER_SETS`, `owned`, `recordWin`; `js/games/stickers/book.js` `open`, `enroll`, `go`; `life.js` `createLife`; `things.js` (what a thing is); `acts.js` (what a surprise is) |
| Safari, PWA, or safe areas | `docs/ARCHITECTURE.md` PWA and display modes | `css/main.css`; `sw.js` `install`, `activate`, `fetch` |

At the end of any session that changes folder structure, adds/removes a mini-game, or changes a core system (voice, navigation, settings), update this file and docs/ARCHITECTURE.md accordingly before ending the session.

## Animal artwork

All 60 illustrated animal assets use the approved storybook style in `assets/animal-art/`.
Use `animalArt(id)` from `js/data/animal-art.js`; never fall back to the retired
animal SVGs or animal-photo libraries. Everyday object photos stay separate.
Silhouettes use the same alpha as the visible cutouts. Coloring is the deliberate
exception: retain the original animal sketches and their `data-region` groups,
including the supplied parrot and Daddy Shark pages. Do not replace them with
the archived generated coloring designs. `assets/art/shark.svg` and
`assets/art/shark-original.jpg` preserve the original SVG and card shark
separately; the new storybook shark remains available.
Generation prompts are recorded in `docs/animal-art-prompts.json`; the preparation
and vector tracing scripts are development tools, never runtime dependencies.


Boo Crew is available as a self-contained game in `boo-crew/`. Its game adapter lives in `js/games/boocrew.js`. The quiz uses bundled neural narration and artwork. Keep all of its runtime files in the offline cache.
