# Tiny Taps architecture

Tiny Taps is a static, offline-first toddler learning PWA. It runs directly as
ES modules with no framework, bundler, account, server API, or analytics service.
State that persists is stored locally with `localStorage` or IndexedDB.

## Animal artwork

The 60 storybook assets in `assets/animal-art/` replace the original shared SVGs,
animal flashcard images, Shark Family illustrations, Play House bird drawings
and animal-shaped toys. `js/data/animal-art.js` owns canonical IDs and aliases
(such as puppy → dog and goldfish → fish). Shared games and child avatars use
transparent WebP cutouts; Hide and Seek applies its black filter to the same
alpha. My First Words keeps its existing card IDs, bundled recordings, filters
and practice history, with animal cards resolved to this library and everyday
object photographs retained. Paint Pots turns them into white plaster and into
any color on a canvas, keeping their shading. Play House uses matching perched/flight bird
art, preserves its movement and feeding logic, and tints garden birds at draw time.

Coloring retains its original twelve inline animal sketches in
`js/games/coloring/pages.js`, plus the supplied parrot and Daddy Shark SVG pages in
`assets/art/`. The generated alternatives in `assets/animal-art/coloring/`
are archival files only and are neither loaded nor precached. Saved child
pictures remain their own snapshots. The original shark SVG and card picture
are preserved in `assets/art/shark.svg` and `assets/art/shark-original.jpg`;
the new storybook shark stays available.
`docs/animal-art-prompts.json` records the prompts and generation provenance;
`scripts/prepare-animal-art.mjs` frames and compresses cutouts, and
`scripts/trace-animal-coloring.mjs` produced the archived coloring alternatives. These tools
require Sharp only during asset preparation. The application still has no build
step or runtime dependency. All active cutouts and external coloring pages are
precached. The release gate permits the restored Coloring pages while rejecting
runtime references to the other retired animal libraries.

## Application shell and module boundaries

`index.html` provides `#app`, `#screen`, and the celebration Canvas, loads
`css/main.css` and one stylesheet per game from `css/games/`, and starts
`js/app.js`. That file only boots: it registers the screens in `js/shell/` and
opens the first one. `js/shell/screens.js` owns `#screen`; `go(view, ...args)`
shows a registered view (`splash`, `who`, `menu`, `game`, `goodnight`), so the
views never import each other in circles. `js/shell/game.js` passes a small
context object into each game's `start(ctx)` function. A game owns everything it adds to `ctx.stage`
and returns a cleanup callback for timers, animation frames, listeners, or speech.

The shared context contains `stage`, `audio`, `speech`, `celebrate`, `setReprompt`,
`exitToMenu`, adaptive `difficulty`, and `recordOutcome`. Game modules should use
these services rather than reaching into the app shell.

`js/games/index.js` is the authoritative registry. It currently exports 20 games.

## Voice and audio

### Computer voice boundary

`js/engine/speech.js` has one computer-speech function, `speakWord()`, for single
number or name values. There is no sentence narration anywhere in the app.

There are exactly two gameplay modules:

1. `js/games/bigsmall.js` calls `speakWord` after rendering each new round. The
   utterance is only `Big` or `Small`; idle reprompting does not repeat it.
2. `js/games/playhouse.js` routes every Play House cue through one `W.say(word)`
   helper wrapping a single `speakWord(word)` call. Each cue is one name: a
   weather word, an outfit, a toy, an animal (including a fed bush animal, a
   "Bee" or a "Butterfly"), a photo's name, a crop from the
   vegetable patch (its toy's word), or "Water" from the watering can. Repeated words
   are suppressed for 1.6 s. The modules in `js/games/playhouse/` call `W.say`
   and never `speakWord`.

`js/games/animals.js`, `js/games/bubblepop.js`, `js/games/numbers.js`,
`js/games/paintpots.js`, `js/games/puzzle.js` and `js/games/trace.js` do not use browser speech.
My First Words loads Piper MP3s from `assets/audio/animals/` (at the fair the
clip is the only prompt), Bubble Pop plays nine color and size
words, Paint Pots seven of those colors, Puzzle Fit nine shape words and Trace It its letters, shapes and animals from the same folder, and Numbers counts,
counts down, names its planets and reads its number book with 111 Piper MP3s from `assets/audio/numbers/`. All use the same
`en_US-amy-medium` voice and remain consistent across devices. A failed clip
load remains silent rather than falling back to device-dependent system speech.

Settings uses `speakWord()` for parent-facing voice/rate previews; that is not a
gameplay trigger. `scripts/check.mjs` enforces the permitted game modules and one
active trigger in each. Every synthesized utterance uses the selected voice's
English locale, with `en-US` as a fallback while a device's voice list loads;
this prevents number names from inheriting a non-English system locale.

### Parent voice

Parent praise and encouragement are independent of computer speech. Settings
records blobs with `MediaRecorder`; `js/engine/recordings.js` stores the `praise`
and `encourage` categories in IndexedDB. At boot, `js/shell/settings-voice.js` loads and decodes
them through `js/engine/audio.js`, then registers their buffer names with
`speech.setRecordedCategory()`.

`speech.praise()` and `speech.encourage()` play only those saved category clips.
They never synthesize fallback phrases. Quick games throttle recorded praise;
slower completions can pass `{ quick: false }`. Celebrations call parent praise
through `js/engine/celebrate.js` `big()`. This must remain separate from the
computer-voice triggers.

### Other audio

`js/engine/audio.js` is the one sound module games use. Behind it,
`js/engine/audio/core.js` owns decoded buffers, global volume and mute,
`effects.js` every synthesized one-shot, `voice.js` a singing voice, `band.js` a whole band (see Music), and `weather.js` the rain and wind beds. Things That Go has one effect per vehicle (`siren`,
`beepBeep`, `puttPutt`, `chopChop`, `foghorn`, `jet`, `ringRing`, plus the
existing `honk` and `toot`, and `digger`, `grinder`, `crane` and `jingle`) and one per
kind of work (`hose`, `sizzle`, `scoop`, `strain`, `drain`, `crash`, `rollDoor`, `phone`,
`rev`, `skid`); Paint Pots adds the recorded color words. Silly Faces has `slap`, `twang`, `glass`, `unstick`
and `bigBurp`, and `voice.js` `sing()`: a voice without words that follows a finger, note by note. The Play House vegetable patch adds `trickle` (pouring water),
`sprout` (a plant growing a stage) and `pluck` (pulling up a harvest); its
garden and house add `chirp` (a bird's tweet) and `click` (the lamp's pull
cord). Authentic animal sounds and the bundled My First Words
Piper MP3s are data/media sounds, not browser narration. `js/data/animals.js`
records which animals have authentic sound files.

Play House's children have recorded voices too: the baby's giggles, delighted
squeals, babble, coos, gulps, a yawn and a sneeze, the brother's laughs, and
the real beads of her rattle, in `assets/audio/playhouse/`. They are wordless
vocalisations cut from public-domain and Creative Commons recordings
(`scripts/cut-playhouse-voices.py`, credits in `assets/CREDITS.md`), so like
the animal recordings they are not computer narration and carry no words,
instructions or praise. Silly Faces lets its rubber faces laugh and sneeze with the same
clips, higher or lower for each head. `audio.playVoice(name, { channel })` plays them over
other sound instead of taking turns like `audio.play`: one at a time per
channel, and softer while a parent recording is speaking. It returns false
when a clip is not loaded so the caller can fall back to the synthesized
`giggle`, `babble`, `coo`, `sleepyCoo`, `glug` or `rattleShake`.

## Navigation and lifecycle

`js/shell/splash.js` unlocks audio on the first gesture and opens `showMenu()`, or
`showWhoIsPlaying()` first when more than one child is set up. With several
children the menu shows the playing child's avatar chip (top-left; avatar only
on phones), which returns to that chooser.
`showMenu()` asks `library.js` `menuGames()` for the games the learning stage,
hidden games and bedtime allow, builds the card grid, and anchors Settings, Mix, and Info controls.
Every preset profile includes Baby Boo, Numbers and the Sticker Book; My First Words,
Things That Go and Silly Faces are on the younger home screens, Paint Pots on the
older ones. While the bedtime timer is winding down, the menu shows only
`calm.CALM_GAMES` (title "Wind-down time"), and `mixPool()` applies the same
filter to Mix. `showGoodnight()` replaces any screen when the timer ends, and
`go()` leads there instead of anywhere else while the goodnight lock is active.

`startGame()` guards against multi-touch duplicate launches, clears the previous
screen, creates the game stage and chrome, records a play, constructs `ctx`, and
stores the cleanup returned by the game. Mix mode wraps cleanup with its own
90-second switch timer.

The idle re-prompt fires after 9 quiet seconds, and never while a finger is down,
so rubbing and holding are not interrupted.
Changing view (`openScreen()`) runs cleanup, cancels reprompts and computer speech, stops active
buffer playback, and removes the prior DOM. `makeHomeButton()` returns to the
menu immediately on one pointerdown; there is no hold timer.

The mute control resets to audible for each newly opened game unless a parent
turned on "Keep sound muted between games" (`calm.savedMute()`). Muting cancels
speech and affects both Web Audio and speech synthesis through engine checks.

## Game architecture

Games with specialized gestures implement their own `start(ctx)`. Simple
prompt/choice games can use `js/engine/roundgame.js` `makeRoundGame()`, which
handles target construction, answer buttons, feedback, parent voice, progress,
stickers, and fade transitions.

`js/engine/drag.js` `makeDraggable()` (Animal Care, Animal Homes) also provides tap-to-place: a press that moves less than 10 px in
under 600 ms is a tap. With one destination the item glides straight there;
otherwise it is lifted (`.tap-selected`) and every destination pulses
(`.tap-target`) until a capture-phase document listener sees the next tap —
on a destination it glides there, anywhere else it is put down. Arrival goes
through the same `onDrop` verdict as a real drop, so wrong choices bounce home
with the usual feedback. Parents can switch it off (`tinytaps-tap-place`). For
destinations that are areas of a scene, `targetAt(x, y)` decides instead.

### Hide and Seek

`js/games/hideseek.js` merges Peekaboo, Animal Sounds and Shadow Match. `PLAN`
says what each level plays, over and over, and with how many hiding places:

- level 1: `peek` only. Everybody is hidden and every tap finds somebody;
  somebody looks out for a moment every few seconds. When all are out they dance.
- level 2: `sound`, `sound`, `peek`. Heads look out, a cloud with an ear plays a
  voice (tap it to hear it again) and the child finds who that was.
- level 3: `shadow` (the cloud shows a silhouette), `sound`, `dark` (at night the
  cloud shows the animal and everybody hiding is a silhouette), `peek`.

A whole peekaboo round records one win (`peek:<name>`), so tapping everything
does not race through the levels; the others record wins and misses as
`sound:<name>` and `shadow:<name>` (night rounds too). A wrong animal jumps up,
wobbles, makes its own sound and ducks again; then the question comes back and
the right place rustles (from the second miss on at level 3). The right one
flies to the middle of the screen, as large as fits.

`hideseek/layout.js` places everything: a zigzag on tall screens, a row on wide
ones, below the cloud when there is one. `poses()` gives each animal its
ducked, looking-out, jumping and found positions from the place it hides in.
`hideseek/art.js` draws the meadow in four seasons and at night, and the places,
all in one 300 x 240 space. A place is a stack (back, animal, front, doors); the
barn and the mushroom house have a `hole` and doors that open above a half door.
The season changes every two rounds with `crossfade()` from
`js/engine/storybook.js`. `hideseek/cast.js` leaves out animals without a
raised head when a child has to search, and never puts look-alikes such as
horse and zebra in one shadow round. All sounds are animal recordings and
effects; nothing is spoken except a parent's own encouragement.

### Bubble Pop

`js/games/bubblepop.js` runs everything on one canvas above a painted reef. The
shared object `sea` holds the size of the screen, the bubbles, the pearls in
flight and the eaters; the modules in `js/games/bubblepop/` work on it.

A popped bubble becomes a pearl. `feed()` gives it to a hungry eater that likes
it (`want.color`, `want.size`, or anything), else a tapped one to the nearest
eater, which spits it back as a new bubble. Swipes never cost anything. `promised`
counts pearls on their way, so a shark is never sent more than it `need`s. An
eater goes `hungry` → `full` → `whizz` → `dizzy` → `leave`; one full eater is one
win (a miss if at least half as many wrong pearls as it needs), filed as
`pop:<color>`, `color:<color>` or `size:<big|little>`. Rounds come from `PLAN` by
level. After four rounds `startParty()` sends the shark family through a storm of
bubbles to a small tune, and the reef changes light with `crossfade()`.

`makePuppet()` (`js/engine/puppet.js`) cuts a cutout into body and lower jaw along `jaw` in `js/data/sharks.js`,
turns the jaw on the corner of the mouth, and draws the result in upright strips
so the belly can swell and the tail can wave. `paint` moves one range of hues, so
every eater is clearly the color it asks for. To add an eater, trace its jaw as
shares of the square picture.

A finger on open water holds a growing bubble; at its largest it bursts into nine.
The chest, crab, whale and freed friends answer too, so no touch is silent.
Calm mode and reduced motion replace the flight with a sigh and stop the shaking.
Words are recorded clips from `assets/audio/animals/`, one at a time, throttled by
`say()`. `root.look()` tells the browser tests where everything is.

### Numbers

`js/games/numbers.js` switches between two views with one picture button beside
mute: the rockets (`numbers/trip.js`) and the quiet number book
(`numbers/book.js`). It opens on the rockets, or on the book while the bedtime
timer is winding down.

**The rockets.** Every number from 1 to 20 is one trip, a state machine in
`createTrip()`: `board` → `ready` → `lift` → `fly` → `arrive` → `choose` →
(`dart` → `back`) → `land` → `party`, also in `root.dataset.state`.

- `plan(n)` in `layout.js` gives the rocket exactly n windows in even columns.
  Its drawing (`rocketArt`), the seats the animals climb into and the finger's
  target all come from that plan.
- Taps on the crowd are queued and counted at most every 0.34 s, so each number
  word is heard even when a child sweeps a finger over everybody.
- The big button counts down from 3 (level 1), 5, or 10 (for 10 and 20 at level
  3); a tap anywhere counts. The camera (`cam`) then slides the sky and the
  meadow away, while everything that moves is on one canvas.
- Level 1 has one planet and goes there by itself after 7 s, level 2 has two and
  level 3 three with look-alike numbers. A wrong planet sneezes the rocket back
  and says its own number; after two misses only the right one is left. One trip
  is one outcome, filed as `count:<n>`.
- Numbers go up to 5, 10 or 20 by level and then start again. The number a child
  is at is kept in `childKey('tinytaps-numbers-at')`. The small rockets beside
  the big one, or a swipe, choose a neighbour; once somebody is aboard that takes
  two quick taps, so a stray one does not empty the rocket.
- `world` is what the modules share (size, layout, particles, `say`, `shout`).
  `visitNo` drops artwork that finishes painting after the child has moved on.
- `js/engine/sparks.js` draws smoke, flames and fireworks; a firework's shape may be a
  number, sampled from the numeral itself. Reduced motion means no shaking, no
  flash and a third of the smoke.

`js/data/numbers.js` holds the number lists, spoken forms and clip paths for both
views and for `scripts/generate-number-audio.mjs`. The old Counting maximum
(`tinytaps-count-max`) stays saved but is no longer read.

**The number book** is a round-free page deck with a top mode switch.
Counting mode contains every integer from 0 through 100. 10s & Big Numbers mode
contains 0, each ten through 100, then decimal place values through one
trillion. Tapping speaks the visible number and flips forward; Reset returns
the selected mode to zero. Each of its 111 unique values has a bundled Piper
MP3 generated by `scripts/generate-number-audio.mjs`. The page waits for that
recording to finish before turning, keeping spoken and visible values
synchronized. The current and next clips are warmed into decoded audio buffers,
and the service worker caches the entire collection for offline use. Number
formatting, responsive size tiers, and spoken phrases are deterministic.

### Puzzle Fit

`js/games/puzzle.js` is one full-screen canvas and one state machine: `load` →
`build` → `wake` → `start` → `ride` → `party` → `off`, then a wipe in the shape of
a token opens on the next toy. The state is in `root.dataset.state`, and
`root.look()` tells the browser tests where everything is.

**Toys.** `js/data/builds.js` defines `BUILDS`: 19 toys of 3–6 primitive parts
(circle, oval, rectangle, square, half circle, triangle, star, heart, diamond).
Each part is positioned by its bounding-box centre, so its path doubles as its
dashed hole; parts with identical paths (a pair of wheels) are interchangeable.
Size matters as much as shape (the snowman's three circles). `level` is the level
that brings a toy in, `scene` the world it is ridden in (road, rails, grass, snow,
sea, under, sky, space), `go` how it moves (`gait()` in `toy.js`) and sounds,
`ground` what it stands on, `seat` where its friends sit, `face` where its face
goes when it wakes. `buildSvg` draws the same toys for the Sticker Book. The
animal bus is a build made on the spot by `busBuild()` in `puzzle/cast.js`; its
parts are animals and its holes their shadows. The choice between toys and bus is
kept in `childKey('tinytaps-puzzle-mode')`, and only a saved `animals` opens on
the bus.

**Building.** `layout.js` `measure()` gives the toy as much room as the screen
allows and shelf-packs the loose pieces into the toy box under it (upright) or
beside it (lying), at one smaller scale `t` so that their sizes stay true; a lifted
piece grows to `s` and fits its hole exactly. `pieces.js` holds the pieces: several
fingers can each carry one, a fast one flies on and is caught by its own hole. A
piece goes in when it is close (`holeAt` prefers the right hole), with a thud, a
rising bell and its recorded name (`WORDS`, clips in `assets/audio/animals/`). A
wrong hole spits it out, its own hole shines, and the parent's encouragement plays
at most every nine seconds. With tap-to-place on, a tap picks a piece up and a tap
on a hole sends it there. The idle re-prompt floats a see-through copy to its hole.
Level 1 tints the holes and shines the right one while a piece is carried; level 2
has plain holes and more pieces; level 3 has the biggest toys and tumbled pieces.
Outcomes: a finished toy counts once, filed as `build:<id>` and `shape:<name>` (or
`animal:<name>`) for what went right at the first try; the first miss with a piece
is filed as a miss for its shape.

**The ride.** `ride.js` `createRide()` moves the world, not the toy: `dist` runs
on, `world.cam` follows, and everything on the way has a place in world units.
Ground and water toys jump on a tap (a second tap in the air is a somersault);
flying and diving ones follow the finger, and what is ahead drifts toward them, so
nothing is missed. A held finger is a turbo. The plan is a list of things to meet
(`tokens`, `friend`, `ramp`, `whale`, `ring`, `tower`, `mess`, `wave`, `cloud`), each
with a handler in `TOUCH`, and always ends at the wall, where
`celebrate.big({ quick: false })` runs. Nobody has to do anything: the toy arrives
by itself after about 15 seconds. `scenery.js` paints the sky by height (`world.alt`
goes from 0 on the meadow to 1 in the clouds or in space), the long strips from
`art.js` and the ground. Under `quietMotion()` there is no shaking, flash, slow
motion or somersault, and the ride is slower.

`visitNo` drops artwork that finishes painting after the child has moved on.
Turning the screen starts the same toy over; a Safari toolbar does not.

### Animal Care

`js/games/care.js` tells one story per animal: wash, lunch, home, next animal.
The steps are separate modules in `js/games/care/` with the same three
functions: `begin(level, done)`, `hint()` (the idle re-prompt, without words)
and `end()`. `world.js` owns what they share:

- `measure(w, h)` returns every position in stage pixels for portrait and
  landscape. A step hands the world a `layout()` function, called again when the
  screen turns or resizes. The backdrop is redrawn for the new shape.
- `bringIn(animal)` builds the animal as four nested boxes, so their transforms
  never fight: `.care-actor` (where it stands and how big, by left/top/width),
  `.care-grab` (moved by `makeDraggable`), `.care-body` (one-shot reactions such
  as `hop`, `nope`, `munch`), `.care-breathe` (the picture, mud and suds).
- `think(node)` shows the thought bubble. Taps on the scenery always answer
  (bubbles, flowers, a splash), and every touch goes through one listener.

Wash paints splats onto a canvas masked by the animal's own alpha, placed clear
of its face (`cast.js`) and above the water. The painted mud is read back into an
80 x 80 grid, so progress counts exactly the mud that can be seen. The sponge
erases its own oval (`SPONGE`) along the finger's path, and the same oval marks
grid cells clean; a splat is done at 93% and its last specks melt. A resting
sponge points at mud that is left. When the mud is gone the shower comes down and
waits, swaying (`data-wash="rinse"`): it pours only while a finger holds it (a
tap pours 0.9 s), rinses the strip of suds under it, and rests over the soapiest
strip. Nothing in the wash finishes without a touch.

Lunch and home record outcomes as `feed:<name>` and `home:<name>`; the wash
records none because it is not a skill. Levels change the number of splats
(5, 7, 9), foods (2, 3, 4) and homes (2, 2, 3). At level 1 the thought bubble
shows the answer after a moment; later only after a wrong try, a tap on the
animal or a quiet spell. The wash and lunch use `celebrate.small()`, which
counts toward stickers without the full fanfare.

Homes are a barn, pond, jungle and treetop nest, one per `habitat` in
`js/data/animals.js` (`farm`, `water`, `wild`, `air`).

Scenes are drawn with `js/engine/storybook.js` (palette, ink outline, wobble and
grain, `drawing()` for a canvas element; Play House's art uses the same kit) and
particles with `js/engine/fx.js`, one canvas that only animates while something
moves and draws about a third as much under `quietMotion()`.

### Animal Homes

`js/games/homes.js` is one picture of the world with four places in it. `layout(w,
h)` in `js/games/homes/layout.js` is the single source of positions for the
drawing and the game: horizon, shore, where the animal waits, two resting spots
per home and `zoneAt(x, y)`, which says which home a finger is over. A phone held
upright stacks sky, farm beside jungle, and sea; a wide screen puts the sea in a
bay between farm and jungle. `cast.js` lists who lives where; animals with two
sensible homes (duck, frog, penguin, crocodile) are left out.

Destinations are areas, not boxes, so the game gives `makeDraggable` a `targetAt`
function, and `wayBack` for the slow return from a wrong place. A right answer
settles the animal at its spot, where its home decides how it moves (fly, swim,
graze, prowl). A wrong one plays `do-balloon`, `do-bubble`, `do-bounce` or
`do-spin`, records a miss, then `hint()` lights the right place and sends a
see-through copy there. At level 1 the hint also comes by itself after 4 s.
After 4, 6 or 8 animals (by level, at most two a home) everybody dances and the
next picture fades in: day, sunset, night.

### Coloring

`js/games/coloring.js` puts three things on the stage: the room, the panel with all
pages (`picker.js`) and the album (`album.js`). The room is paused while one of the
other two is open.

`room.js` runs the round, `load -> color -> wake -> act -> hang -> (party)`. The world
is drawn on a canvas behind the page and everything alive on one in front of it; the
page itself is a real SVG in between (`sheet.js`), so `elementFromPoint` always finds the
part under a finger.

- **Pages** (`pages.js`): twelve original sketches and the supplied drawings in
  `assets/art/`. Repeated `data-region` names are one part (every piece of a leg changes
  together). `person: true` marks a drawing of a real person, who only gets the
  surprises in `GENTLE` (`acts.js`): never crumpled up, never dizzy.
- **Paint** (`sheet.js`, `paints.js`): `fill` puts a radial gradient on the part, centered
  on the finger, and moves its stops outward; then the part gets its plain color. A magic
  paint is a pattern in the page's `<defs>` and is stored as `magic:<id>`. A tap repaints,
  a sliding finger only fills white parts. The page wobbles after a splash and hops when it
  is half full, but never within 1.8 s of a touch, so small parts can be hit.
- **World** (`art.js`): every world is drawn twice, in gray lines and in color. Rubbing
  beside the picture copies circles of the second over the first; waking the picture opens
  it all at once behind a rainbow rim.
- **Waking**: `snapshot` keeps the picture exactly as an album SVG (magic paints get ids of
  their own, so many pictures can stand on one page), `cutout.js` draws it with a white rim
  like a sticker, also in a small size for the line and the party.
- **Surprises** (`acts/`): each act has `down/move/up`, `help()`, `update(dt)`, `draw(g)` and
  sets `done` and `exit`. Every one ends by itself, also with a finger that never lets go.
  The room plays the band under it (`music`), and `world.sing` adds an instrument with
  every second touch. Under calm mode, reduced motion or near bedtime there is only `sway`.
- **Party** (`party.js`): the three on the line and up to six older ones from the album.
- **Wishes**: from level 2 a bubble asks for a color, at level 3 also for a part that
  pulses. Granting one is recorded; ignoring it is not a mistake.

Each page's colors are an ordered list of `[region, color]` pairs in
`tinytaps-coloring-drafts`: the page is rebuilt by replaying the list, and Undo takes the
last pair back. Lists over 200 steps fold into one color per part. Unfinished pages survive
leaving; the game reopens on the last one (`tinytaps-coloring-last`), and the panel marks
them with a paint dot. The panel starts closed, closes on every choice and never reopens by
itself; stale loads cannot replace the latest choice. The star saves one snapshot with the
name and id of its page to the album (`tinytaps-gallery`) and clears the draft. The album holds
24; a full one gives up the oldest repeat of the page painted most often (`spare`). In
the album, holding ⤓ for 0.65 s renders a picture to a 1600 px PNG (re-serialized as
namespaced XML, drawn on white) and hands it to the share sheet on release, falling back
to a download. For the browser tests `.cz` has `look()`, `play({ page, world, act, level })` and
`skip()`.

### Matching

A picnic on one full-screen canvas. `js/games/memory.js` runs the round
(`load -> drop -> find -> jump -> cream -> drop`), handles fingers and draws; the
modules in `js/games/memory/` each own one thing and share its `world` object
(size, clock, audio, `fx`, `sparks`, `L` the layout, `cloth`, `shake`, `after`
and `feast`, which throws food).

- `cast.js` `PLAN` says how many pairs each level has (one entry per round, the
  last one repeats) and how the two of a pair differ: `twins`, `sizes` (a big and
  a little one) or `shadow`. `alike` keeps lookalikes apart below level 3.
- `layout.js` `measure(w, h, safe, n)` tries every number of rows and keeps the
  one that gives everybody the most room.
- `boxes.js` holds one body per animal: `empty` (not there yet), `in` (dropped in
  with its lid off), `shut`, `out` (on its spring) and `found`. Lids, springs and
  the hop of a box are little spring simulations, so any tap may interrupt any
  other. `lidDown` and `peek` let a box open without counting as a choice.
- Nothing is ever locked. `first` is the one that is out; a second one either
  meets it (`meet` -> `hug.js`) or becomes `odd`, which plays `gag` and closes
  both. A third tap closes an `odd` pair at once.
- Only a slip is recorded as a miss: the other half had already been seen, and
  there were more slips than pairs. A finished picnic is recorded with the names
  of its animals.
- `flight.js` moves the camera (`cam`, stage pixels up). The ground is drawn
  shifted by it and `sky.js` places everything by height, with the moon at `MOON`
  screens. Under `quietMotion()` they hop low and there is no moon.
- `cream.js` covers the screen on a canvas of its own that fingers and then the
  tongue rub out. The next picnic is prepared and opened underneath meanwhile.
- `prepare` takes a new `visitNo`, so a picnic still being painted when the
  screen turns is dropped. Turning keeps the same guests while they are being
  looked for; a change of height alone (Safari's toolbar) waits for the next one.

`root.look()` tells the browser test where everybody is and what is going on.

### Music

`js/games/music.js` holds the icon and the picture button that swaps the concert
(`music/concert.js`) for the quiet xylophone (`music/xylophone.js`), which opens first
near bedtime. No words are spoken in either.

**The band** (`js/engine/audio/band.js`). Thirteen instruments are each worked out once as
one short sound, with nothing to download, and played higher, lower, sooner or longer. A
song is `{ steps, speed, swing, parts, chordAt, key }`, sixteen steps to a bar; `tick()`,
called every frame, starts the notes of the next 0.12 seconds. `part(name, vol)` lets an
instrument join, `rate` speeds the song up or slows it down, `vinyl` makes its pitch follow
like a record, `muffle` closes a lid on it, `sing()` plays one tone out of an animal's
recording, `wait()` says how long to hold a touch back so that it falls on the beat, and
`hear()` tells the picture which note sounds now. Its last stage is turned down, so that a
game's effects on top do not crackle.

**The songs** (`js/engine/audio/songs.js`, also played at Trace It's party). Six tunes in the public domain, written as letters with two
chords for every bar, and four styles (rock, calypso, hoedown, parade). `arrange()` works out
every part, so that any three instruments already sound like music; if nobody in the band
can carry the tune, another part (`tune:piano`, or `tune:crowd`) does. `ladder()` gives a
tone that fits the chord of this moment, which is what every touch plays.

**The round** (`concert.js`): load → pick → ready → song → turn → bow, three times, then
choir → close and the next festival. `offer()` brings animals with instruments, `choose()`
sends one up and down onto the stage (`fly`, `land`). At level 2 the waiting place shows the
missing instrument, at level 3 it is a box that only lets it be heard (`sample`), and never
two that are too alike are offered together. A wrong one plays a sad sliding note, falls
through the floor and climbs back out of the crowd. The song gives way to a turn after
fourteen touches (from the seventh bar on) or when it is over.

**A turn** (`turns.js`, `turns/`) is `{ update, draw, over?, down, move, up, help, look, stop?,
done }`. It gets fingers and frames until it says `done`, and every one ends by itself if
nobody touches it. Drums: animals bounce on them, higher each time. Strings: five to pull and
let go, or to strum. Blow: hold to fill the tuba, let go to shoot; three short taps are as
good. Keys: eight, with a star that leads along the tune. Record: a finger turns it, and the
song goes with it.

**An animal that plays** (`dancer.js`) is one approved cutout drawn in slices that sway, with
the instrument in front and two paws in its own fur color. `cast.js` measures where each
one's mouth and belly are and which tone its recording holds. The instruments are kept as
finished bitmaps in two sizes (`still`), and all beams of light are painted on one small
sheet first: both made a tablet several times faster.

**The xylophone.** Eight large bars trigger synthesized notes, and an animal on each hops. Every tap is remembered as `[bar, pause]`
pairs; 3.5 s of quiet (or a new instrument) starts a new tune, capped at 24
notes. The green replay button plays the current or previous tune with its
timing (pauses clamped to 110–1200 ms), lighting each bar; any bar tap stops
it. The star keeps the tune as a chip (six at most, `tinytaps-music-tunes`).
The instrument button cycles the xylophone and recorded animals (dog, cat,
cow, duck, sheep, pig), whose recording plays at 0.75–1.5× speed per bar
(`tinytaps-music-instrument`). The controls sit between Home and the picture button.

### Sticker Book

`js/engine/stickers.js` defines `STICKER_SETS`: Animals (plain animal ids, so older books
still count), Toys (`toy:<build>`, drawn by `buildSvg` from `js/data/builds.js`) and Treats
(`food:<id>`). One sticker is awarded every fifth win in any game until all 52 are there.
`earned()` is the saved list; `owned()` adds the six `STARTERS` every child has from the
beginning, which are never written into that list.

`js/games/stickers.js` puts the book and the button for the collection (`album.js`) on the
stage; the book is paused while the collection is open. `book.js` runs the round,
`load -> turn -> pack -> stick -> act -> home -> (pit) -> turn`. One canvas holds the page and
one everything alive on it.

- **Pages** (`art.js`, `layout.js`): cut-paper layers that pop up when the page opens. `L.k` is
  the size of the scenery and `L.s` that of a sticker, for any screen.
- **Things** (`things.js`, `things/<page>.js`): four on each page. A thing answers `tap` and
  `take(b)`, a sticker that is dropped on it; `free(b)` tells it that somebody pulled the
  sticker out again. The wrapper around `take` in `things.js` calls `free` by itself.
- **Stickers** (`life.js`): a body moves by a list of steps (`play`, `arc`, `wait`, `glass`,
  `goHome`), any of which a finger can interrupt. `feed` makes everybody run to a treat and
  whoever loves it swell and burp, `drive` sends a toy off with riders.
- **Pictures** (`cuts.js`, `js/engine/papercut.js`): each sticker in a small size, and up to
  seven in a big one for the glass; a big one is only made in place of one that has not been
  on the screen for a while. Coloring cuts its pictures out with the same `papercut`.
- **Surprises** (`acts/`): the same shape as Coloring's, `down/move/up`, `help()`,
  `update(dt)`, `draw(g)`, `done`. `crew.js` gathers who takes part: everybody on the page and,
  if they are few, guests from the child's other stickers. Each one ends by itself, also with
  a finger that never lets go. Afterward `release` sends everybody back to their saved place.
- **Fun** (`more` in `book.js`): touching, sticking and feeding fill a meter that is only
  visible as the curling corner of the page. Full, the corner is a button; left alone it goes
  off by itself after a moment, and `patience` helps a child who does nothing.
- **Wishes**: the shadow of a sticker from the sheet. Granting one is recorded; ignoring it is
  not a mistake.

Everything is per child: `tinytaps-sticker-scenes` (`{ farm: [{ id, x, y }], ... }`, shares of
the page, up to 40 on each), `tinytaps-sticker-view` (the open page) and
`tinytaps-sticker-seen` (what has been in a packet: a new sticker is unwrapped with a moment of
its own). Near bedtime, in calm mode or with reduced motion there is no packet, the only
surprise is `drift` and there is no heap. For the browser tests `.sb` has `look()`,
`play({ page, act, level, pit })` and `skip()`.

### Big or Small

`js/games/bigsmall.js` configures `makeRoundGame()` with large and small copies
of the same animal. `speakPrompt()` says only the requested size at the start
of every round. `reprompt()` is intentionally silent.

### Patterns

`js/games/pattern.js` generates AB, AAB, or ABC color sequences according to
adaptive difficulty and asks for the next color visually.

### Trace It

`js/data/trace-items.js` defines the letters, numbers, shapes and animals: an id, SVG paths in
a box of 300 by 240, and the recorded name. The 23 animal outlines come from the pictures
themselves (`scripts/outline-animals.py`), so the picture fits inside its slide. `js/games/trace.js`
holds the parent's path width and the picture button; `sets.js` remembers the chosen set
(`tinytaps-trace-category`) and how far each set has come (`tinytaps-trace-place`), so tomorrow
goes on where today stopped. When the playing child has a name (Settings → Children; accents come
off, A–Z are kept, up to 10 letters), it is the first set, one letter at a time.

**The rule** (`follow.js`). `path.js` samples each stroke into ordered points. A stroke can start
only near its current point; pointer movement, including coalesced events, is cut into short
steps, and `nextPathPoint()` searches only a bounded distance ahead, so progress is monotonic and
cannot jump across a curve or from the start to the end of a closed shape. A stroke is finished
by its last point and meaningful finger travel: a tap cannot complete anything. Letting go
keeps what is done. Width (narrow 0.75, normal, wide 1.4) and level scale the tolerance.

**The round** (`park.js`): `load` → `trace` → `whole` → `rush` → `act` → `toy`, three times (or
once for every letter of a name), then `party`. In a name every second letter goes without a surprise.
- `trace`: a rider jumps out of the pool to the start of the stroke. The water follows the
  finger, the rider the water, the snacks the rider, and each is the next note of "Row,
  Row, Row Your Boat". `show()` sends a glowing drop ahead; it never changes progress.
- `whole`: the outcome is recorded and the name played.
- `rush.js`: up to nine animals and one more for every tap run the strokes in order. A
  finger on the slide is a dam. After ten seconds nothing holds them any more.
- `acts.js` says what a surprise is (`update`, `draw`, `down`, `move`, `up`, `help`, `look`,
  `done`, `exit`); `acts/` has the five. Each of them ends without a finger too, and also with one that
  never lets go.
- `toy.js`: what was traced, with a face, floats in the pool until the party. Toys and
  letters lean but never turn over, because an upside-down letter is another letter.
- `party.js`: the pool rises, each toy says its name, and the band plays. For a name, the
  parent's recording `rec:name:<child id>` or a chime. Then a wave takes everybody away
  and the next park opens.

**The water** (`water.js`) is a row of 73 columns that pull at one another. `hit` pushes it, `lift`
raises it to a finger, and everything that floats (`rider.js` `swim`) rides on it. It is worked out
in steps of at most 7 ms, because larger ones make it blow up on a slow device. `slide.js`
draws the tube, bends it (`kick`), and shows bulges for whatever is inside. The four parks
differ in what fills the pool (`thick`, colors, the sound of a splash), in what lies on the slide and
in the style of the music.

### Play House

`js/games/playhouse.js` builds the world and owns the voice helper; the world
lives in `js/games/playhouse/`:

- `layout.js` — world geometry in world units (wu). The design band is 800 wu
  tall with y = 800 at the screen bottom; taller screens reveal sky and roof.
  The strip is 4720 wu wide: house interior 44–1600, doorway at 1630, garden
  1660–4720, with the vegetable patch (`PLACES.seeds`, `veg`, `can`, `basket`)
  past the apple tree from about 3420, and the baby's cot (`PLACES.cot`) against the
  back wall under the photo frames. Feet, toys and pram rest in a floor band (y 650–786); furniture
  sits behind it, so moving things are always drawn in front of furniture.
  `depthAt(y)` scales things further back.
- `world.js` — canvas, camera and frame loop. Landscape fits a 1600 wu view,
  portrait a 620 wu view; the child pans by swiping empty space, by carrying
  something to a screen edge, or with the round edge arrows. Drawing order:
  sky (gradient, stars, sun, moon, weather cloud), then the world (parallax
  hills, outside-fence path and visitors (`outside` layer), garden backdrop
  including the fence, ground decals, house backdrop, house decals, things
  sorted by base y, then held things), weather particles, effects, world-space
  UI (thought bubbles, polaroids) and screen-space UI (arrows, photo zoom,
  camera flash). After dusk the world is drawn on a second canvas, tinted with
  `source-atop` and lit with additive glows, so the sky behind is not darkened.
  Touches go to screen UI, soap bubbles, then the front-most thing. A press on
  a draggable gives instant feedback and becomes a tap on release or a drag
  after 10 px; a press elsewhere taps at once and becomes a pan after 14 px;
  empty space emits `tapEmpty`. The frame callback is scheduled before work
  and wrapped in try/catch so one error can never freeze the screen.
- `art.js` — the scenery as SVG strings (house, garden, hills, furniture,
  pram, tree, clouds, sun, moon, props) wrapped in a displacement "wobble" and
  a grain pass, rasterized once per pixel density (backdrops capped at 1.5×).
- `assets.js` — outfit pose tables (stand, walk, jump, sleep, magic, push,
  carry, kneel), baby poses, toys, scene art, moments, bush animals.
  `boundsOf` measures visible pixels so poses are drawn by figure height.
- `kids.js` — the brother (walk, hop, held/dangle, fall, sleep in bed,
  trampoline bounce with tap boosts, kneel, push, outfit changes and weather
  outfit wishes) and the baby (sit/look idle, crawl, wishes every 11–17 s
  preferring things in her room, toy reactions, peekaboo under the blanket,
  sleep, brother visits). She is carried around her middle, floats down
  softly when let go and stays put for 25 s before crawling off. Tapping the
  brother while he is within 330 wu of his awake sister plays a lullaby: he
  kneels beside her (or rocks her pram) and she yawns and falls asleep;
  tapping her wakes her, so it repeats on demand. Waking or lifting her
  always returns the blanket toy to the floor. In her cot (state `'cot'`,
  `baby.cot`, with the pram's `nap` flag meaning asleep) the cot draws her;
  touching her wakes her, lifting her takes her out, the brother's lullaby
  works there too (he kneels beside it), and she climbs out by herself after
  about 10 s awake. At bedtime (`boySleep`), when sleepy, or late at night in
  the house she crawls to the cot instead of sleeping on the floor (`toCot`).
  `W.kids.hum` is the shared music-box tune. Fulfilled wishes call
  `celebrate`, which plays parent praise only (`speech.praise`), the wisher's
  recorded delight (see `voices.js`) and records an outcome. The brother's
  weather outfit wish lasts 20 s, and tapping his thought bubble puts those
  clothes on where he stands (the wardrobe may be a whole garden away). When
  she drinks, the bottle's teat is at her lips and the bottle tips up and
  away from her face (`drawBottle`). The brother can carry a toy in his arms (`carry`/`putDown`,
  drawn in his carry and kneel poses); sent to do something else, picked up,
  or left standing for 2.5 s, he puts it down.  The baby eats food (apple, carrot, tomato, strawberry: it shrinks at her
  mouth and is gone), waves a flower in her raised hand, and claps at the
  pumpkin; dropping edible produce onto the brother (`boyEat`) lets him munch
  it too with chomps, his laugh, parent praise, and a `feed:boy` outcome. The
  baby can wish for any produce that exists as a toy or is ripe in the patch
  (`W.patch.ripe`), and tapping her bubble then points at it.
- `props.js` — toys with simple gravity, bounce, roll and throw physics;
  dropped toys are offered to `W.dropTargets` (baby/brother, toy box,
  trampoline, pram, harvest basket, a showing bush animal) in order before
  falling to the floor. When the rubber duck (`duck`) lands in a filled
  puddle (`W.sky.puddleAt`), it floats, bobs and drifts on the water with a
  ripple ring, and splashes + quacks in place when tapped. Produce toys carry a
  `produce` type (food, flower, big). `drawArt` paints a hidden toy in
  someone's hands; `W.removeToy` takes an eaten or basketed toy out of the
  world.
- `home.js` / `garden.js` — a pull-cord lamp (on, a golden shade, a cone of
  light and a wall halo by day; it lights the room at night), bed, the baby's
  cot (`W.cot`: glows while she is carried over it and seats her on release;
  tapping it spins the mobile and plays the tune, or calls her over from
  anywhere in the house), wardrobe with in-world outfit cards, curtains with
  window visitors, toy box spill/tidy (toys only: produce is left out), door;
  bushes with peekaboo animals (authentic recordings) who are fed from the
  garden: produce carried within about 260 wu of a bush brings out an animal
  that eats it (`EATS`, favourite first) and shows a "let go here" ring;
  dropped on them it is munched away (chomps, its recording and name, parent
  praise for a favourite, a `feed:<animal>` outcome), while the cat and frog
  sniff it and hand it back. After dark, when none of the night animals (owl,
  frog, cat) eats what is carried, a hungry daytime animal pops up instead. The apple tree holds eight apples dropped one per
  tap; a picked one regrows after 20 s in view, or quickly once the tree has
  been off screen for 2 s, and more than six loose apples are tidied into the
  basket (`W.patch.stash`). Night owl, trampoline, pram rides. Birds come in
  little colourful groups on clear days (`spawnFlock`, more at a rainbow);
  some land on the fence rail (`decal` layer), the seed-stand roof or the
  basket handle (sorted just in front of them), hop and peck, and leave after
  a while, at night or rain, or when tapped (`audio.chirp`). The pram glows with a ground ring while the
  baby is carried over it (`takes`) and seats her on release; tapping the
  empty pram has her crawl in (within 600 wu), as does wheeling it up to
  her. In the pram, `seatHit` (her, the hood and basket top) lifts her out,
  while the handle and wheels drag the pram from where it was grabbed.
- `petbird.js` — pet budgie at `PLACES.birdcage` beside the trampoline. Tapping
  the cage opens the door and sends it on a short flight to the ground;
  tapping again recalls it and closes the door only after it lands inside.
  The seed bowl calls the awake, free baby from anywhere: she crawls over,
  holds seeds out (`feedbird` state, reach pose), the bird lands at her hand
  and pecks, then she claps and it flutters to the ground. A finished feeding
  records `feed:petbird` through the shared outcome channel and plays parent
  praise. Tapping the free bird makes a short flight and the nearby baby
  claps. Lifting her or starting another activity cancels feeding; callbacks
  belong to their own crawl and cannot cancel a later one. All timing uses
  world updates. The bird stays near its cage, shelters at night or in bad
  weather, and has lower, slower flights with Calm/reduced motion.
- `visitors.js` — exterior cobblestone country lane, hillside trail to the
  windmill, and an interactive arched Halloween festival banner (`W.halloween`)
  outside the house. When tapped on, glowing jack-o'-lantern pumpkins, fence
  bunting, and porch cobwebs appear, and twelve storybook creatures (ghosts,
  zombies, skeletons, and vampires) move around the outside of the house.
  Touching any creature startles it and sends it running away from the house
  up the hillside trail towards the windmill side (`fleeToWindmill`),
  returning after a short pause while the banner stays on. Ambient roaming
  pauses with Calm/reduced motion.
- `sky.js` — day/night (`W.dayT`), sun/moon tap or drag, weather cloud
  (rain → snow cover and snowman → rainbow), rain weather bed, fireflies,
  tappable porch lantern (`sky.porchOn`), and the turning/tappable windmill on
  the far hills (`W.windmillAngle`, `W.sprites.windmillSails`). Tapping a
  firefly at night makes it twinkle brightly, chime and dart playfully (paused
  under `quietMotion()`). The sun and moon are screen-anchored (`anchor(f)`, sun 0.72 and
  moon 0.3 of the view, never left of x 1900 so they are never behind the
  house), glide to another spot when the apple tree's canopy would hide them
  (`placeBodies`), and ride higher on tall screens (`sunTop`). In rain or snow
  the sun slips behind a little cloud of its own, its eyes peeking over the
  top (`sky.veil`, `drawVeil`). Rain falls over
  the whole visible garden (about 170 drops per 1600 wu, none indoors), fills
  every puddle, greys the sky (`sky.gloom`, mixed in by `skyStops` in
  world.js) and shows through the bedroom window (`windowWeather`, as does
  snow). The rainbow is centred on the view (`sky.rainbowX`), emits
  `rainbow`, and fades with the daylight if the sun is sent down. A tap on
  snowy lawn starts the snowman there; tapped at the vegetable patch, he is
  built at the edge of the lawn (x 3240) and the view eases over to show him. The cloud can be dragged over the whole garden; once the view has
  rested for 2 s with the cloud off screen, behind the tree or in front of the
  sun or moon, it floats (`cloud.glideTo`, at most 900 wu/s) to the best clear
  spot in view (`followView`).
- `patch.js` — the vegetable patch. A seed stand holds six packets (carrot,
  tomato, strawberry, sunflower, tulip, pumpkin); a raised bed has four plots.
  A packet dragged onto a plot plants it; a tapped packet is chosen (it lifts,
  says its name, and empty plots glow for 6 s) and a tapped empty plot then
  gets it; a packet tapped twice tosses its seeds into the next empty plot; an
  empty plot tapped with nothing chosen plants the next crop from a shuffled
  bag. The brother, if free, comes over from anywhere to kneel and help plant.
  Each plot has `water` (0–1) and growth `g` from 1 (seed) to 5 (ripe):
  stage 2 sprout, 3 leafy, 4 buds or green fruit, 5 ripe. Plants grow only in
  daylight with water and no snow (4.5 sunny s per stage, slower in rain),
  drinking a full plot in 10 s; at sunrise each watered plant grows one stage.
  Rain waters every plot. The watering can pours while
  carried over a plot (tipping toward it) and, tapped, flies to the
  thirstiest plant and pours. Dry plants droop under a big bouncing water
  drop; tapping one points a sparkle trail at the can. Plants are drawn on canvas; produce, packets' pictures, the
  can, bed, stand and basket are painted sprites in `art.js`. Tapping a ripe
  plant tugs it; if the brother is free in the garden within 1300 wu he walks
  over, kneels and pulls it, otherwise it pops after 0.4 s and he comes over
  from wherever he is (`fetch`) to pick it up. The produce
  becomes a toy that arcs onto the path (stars, `pluck`, its name, fanfare,
  parent praise, `garden:<crop>` outcome, confetti the first time a crop is
  ever grown); the baby claps if she is within 750 wu. A brother who pulled it
  picks it up and carries it to his sister if she is free in the garden, who
  then eats it, waves it or claps; otherwise he puts it in the basket and
  steps back beside the seed stand, clear of the can and basket. The
  basket is a drop target for produce (apples too) and keeps a heap of the
  last 14; dragging from it takes the top one out again. More than six loose
  crops are tidied into the basket. Plots, the heap and the crops ever grown
  persist per child in `tinytaps-playhouse-garden` (saved on change, every
  6 s while growing, and on leaving); on return, watered plants have grown at
  half pace for the time away until their water ran out. A first visit starts
  with a nearly ripe strawberry and a carrot seedling. Once the view has
  rested on the patch for 3 s, an idle brother far away walks over to the
  seed stand (`tagAlong`, once per visit to the patch). Bees and butterflies
  (`BEE` / `BUTTERFLY` art, at most two) visit open flowers on sunny days: a
  ripe sunflower or tulip, or the strawberry's stage-4 blossoms (`bloomsOf`);
  they settle 4–8 s, move on or leave, and leave at once if the flower is
  picked or it turns to night, rain or snow. Tapped, a bee leaves with its
  recording and `Bee`, a butterfly with two shimmers and `Butterfly`.
- `moments.js` — the ten sibling photos. `snap(id)` is rationed to one per
  7 s; the polaroid flies to its fixed frame. Collected ids persist in
  `localStorage` (`tinytaps-playhouse-photos`); the last outfit persists in
  `tinytaps-playhouse-outfit`.
- `voices.js` — the children's recorded voices (`W.voice.baby(kind)`,
  `W.voice.boy('laugh')`, `W.voice.rattle()`; files in
  `assets/audio/playhouse/`, listed by `VOICE_FILES`). The baby laughs when
  tapped or lifted and after a toy's own sound, babbles when she wishes for
  something or points at it, coos when set down, woken or settled, gulps her
  bottle, yawns as she falls asleep, sneezes now and then at a flower or the
  first snow, and squeals with delight at a granted wish, peekaboo or the end
  of a pram ride; the brother laughs when lifted, hopping, waving, splashing,
  at the top of a big bounce, with his sister, and when he gets his clothes.
  Each kind has several takes (never the same twice running, pitch varied by
  ±4%), one sound at a time per child: a bigger moment cuts in over a smaller
  one, a smaller one is skipped rather than chopping the last off (the rattle
  always answers). Until a clip loads the old synthesized sound plays.

After seven seconds without a touch, an on-screen interactive thing wiggles
with a sparkle every few seconds as a hint (a smaller wiggle and no sparkle
under `calm.quietMotion()`, which also suppresses the photo camera flash in
`fx.flash()`). During bedtime wind-down Play House starts at night. Play
House never sets a reprompt.

### Baby Boo

`js/games/babyboo.js` registers the game in the normal menu. `world.js`
mounts a responsive 2x Canvas world plus real, labelled, minimum-48px DOM
buttons over its interactive objects. The shared app retains Home/mute.
The house, jungle path and pond are connected by path signs; an optional
pumpkin picture sign branches from the path to Pumpkin Patch, and a firefly
picture sign leads to Firefly Grove. A short fade
changes the scenery. The child guides Boo; Monster follows with smooth
movement and alternating feet. The four models retain their approved front
views, anchored layers, relative scale, colors and accessories.

`model.js` owns the serializable item locations, single carried item, boat
phase/cargo and memories. Tap-to-carry and forgiving drag/drop use the same
rules. Pending pickups can queue a destination; new movement replaces stale
intentions. A leaf becomes the boat, candy/flower becomes cargo, water taps
start or assist its gentle journey, Monster receives the gift, and the empty
boat returns. Empty voyages are replayable too. Boat progress pauses outside
the pond. Rapid taps cannot duplicate consumption or delivery outcomes.

The per-child `tinytaps-babyboo-v1` save captures the world on meaningful
actions, lifecycle exit and pagehide. Restoring validates data and reconciles
item ownership. First candy sharing, first boat gift and first homecoming
record outcomes and may play the parent's praise. All other sound uses shared
Web Audio effects; Baby Boo adds no synthesized narration. Muting, reduced
motion and Calm are respected; Baby Boo appears in all presets and wind-down.

`art.js` draws new scenery in the franchise palette. Approved character and
house drawings were extracted from supplied references by
`scripts/prepare-babyboo-art.py`; the original renderer and atlases were not
available. `assets/babyboo/manifest.json` records consistent canvases, pivots,
layer joints, animation durations and provenance. Source references are kept
for reproduction and are not precached. All runtime layers and the manifest
are cached. See `docs/baby-boo/ASSET_CATALOG.md` and `GAME.md`.

Cleanup cancels the animation loop, aborts loading, disconnects observation,
removes lifecycle/pointer listeners, and preserves that child's save. A load
failure has a retry control. Pointer cancellation/rotation keeps item ownership
intact. Responsive layout keeps both orientations playable.

`peekaboo.js` owns the patch's temporary hiding/reveal round and gentle wrong
choices. Boo floats behind a pumpkin, leaving his curl visible beside the stem;
the correct pumpkin or curl target reveals him. Replays rotate through three
spots. There is no timeout or failure. The current button action is refreshed
when a reusable hit target changes hiding spots, for both pointer and keyboard
activation. Round progress is intentionally not saved: leaving/reloading ends
it safely. Only `memories.peekaboo` persists with the existing version-one save;
old saves default that field to false. Carry/drop/share rules are unchanged,
the patch accepts carried/dropped props, and boats stay paused outside the pond.

`grove.js` owns transient log strikes, smoothed light levels, Monster's sway,
and a short input cooldown. Each accepted tap immediately calls one shared
`audio.bell` note (C/E/G); no background tune or delayed note is scheduled.
Tapping Monster with empty hands plays a note; carrying a prop retains the
ordinary gift behavior. All three logs remain usable with tap-to-place off,
keyboard input and mute. Fireflies respond to notes and Boo's existing glow.
Quiet mode suppresses movement while preserving soft light/color feedback.
Only the first musical interaction memory (`memories.music`) is saved, using
the existing per-child version-one schema; older saves default it false.
Grove props are ordinary owned items, and the pond boat stays paused here.
Small props/controls explicitly outrank character hit areas for both DOM
pointers and drag hit-testing, so an item dropped at Boo's feet remains
pickable after reload regardless of target creation order.

### My First Words

`js/data/words.js` holds all 73 cards and partitions them into three exclusive
decks: Animals includes the shared storybook animal library plus the additional
illustrated animal word cards, Shark Family includes only the five colored family
illustrations, and Objects contains the everyday items. The generic shark belongs
only to Animals. Objects have two pictures: `photo` for the cards and `art`, the
same photo cut out of its background by `scripts/cut-word-photos.py`, for the fair.

`js/games/animals.js` only switches between two sides, each on a stage of its own
(`.game-view`, `.view-switch`, shared with Numbers): the fair (`fair.js`) and the
picture cards (`cards.js`), which open first while `isWindingDown()`. The modules
in `js/games/words/` share one `world` object (size, clock, audio, `fx`, `sparks`,
`L` the layout, `shake`, `after`, `say`, `voiceOf`).

**The fair.** One full-screen canvas,
`load -> arrive -> ask -> act -> board -> ask ... -> ride -> flood -> arrive`.

- `choose` picks the words of a ride: the saved deck if a parent ever chose one,
  otherwise every word that suits the level (`cast.js` `wordsFor`). Words are
  weighted by `progress.details('animals')`: one with more misses than wins comes
  up to four times as often. `PLAN` says how many words wait for each question;
  `alike` keeps lookalikes apart below level 3 and brings one in at level 3.
- The spoken word is the only prompt: the bundled Piper clip, moving the dragon's
  mouth. It is repeated by the dragon when tapped, by the idle reprompt, after a
  wrong word, and at level 1 after a few quiet seconds, when the right one glows.
- `right` records a win, except for a word that hung there alone. `wrong` records
  at most one miss per question against the word that was asked for.
- `acts.js` maps an act name to `{ end, step(a), draw?, tap?, move? }`. `step`
  sets the pose of the big one from the act's own clock; `add` and `friend` throw
  in extras with simple physics. Each word lists the acts it can do in `cast.js`
  and never does the same one twice in a row.
- `js/engine/cutouts.js` (shared with Things That Go) keeps every cutout at two
  sizes, because drawing a 768-pixel picture dozens of times per frame is slow.
- `dragon.js` draws the train along any path: `draw(g, k, place)` asks `place(d)`
  for the spot `d` pixels behind its nose, so the same puppet stands in the
  station and rides the track. `lift` floats the riders over a crest.

**The ride.** `buildTrack` draws the track with a turtle (`turn`, `straight`,
`slope`, `loop`, `air`) as points six units apart, in a new order every time, with
higher hills on an upright screen. Speed follows height, a tap adds a turbo. The
first frame matches the station, so there is no cut. The track ends above the
bouncy castle: `land` throws the riders out, and each gets a turn to fly up while
its name is said. `celebrate.big()` gives the sticker there. Under `quietMotion()`
the loops become hills, the ride is slower and the camera does not tilt or shake.

`flood` covers the screen in balloons while `prepare` paints the next fair, and
waits behind them if that takes longer. A new `visitNo` drops anything still being
painted when the screen turns; the same words then start over at the new size. A
change of height alone (Safari's toolbar) waits for the next fair.

**The cards.** One picture at a time; tapping the pictured object (not the white
around it) says its name, swiping anywhere turns the cards of the chosen deck. The
⚙ panel in the safe bottom corner picks the deck
(`tiny-taps:first-words-category`), which the fair then uses too. The old
`tiny-taps:first-words-mode` key is no longer read, and not deleted.

`root.look()` tells the browser test what is where.

### Things That Go

A town where something is always going wrong, on one canvas in `.tg`.
`js/games/vehicles.js` only holds the icon and starts `town.js`:

`load → call → leap → drive → job → call … → parade → call`

Between two scenes a big roll-up door (`curtain`) comes down over the screen and
waits until the next one is painted; tapping it rattles it.

**The call.** The telephone rings and a bubble shows the trouble: the job itself,
drawn small around its `focus`. Below it (beside it on a wide screen) the garage
opens the doors `PLAN` in `cast.js` gives for the level and the turn: 1, 2, 2 at
level 1, 3, 4, 4 at level 3, where `ALIKE` puts vehicles side by side that are
easily mixed up and one call (`listen`) is only the helper's sound. The helper's
sound is the only prompt; no word is spoken. A wrong vehicle races once around the
town and skids back into its bay, and a parent's encouragement may play. The
right one wins `recordOutcome` unless there was only one door; a call counts at
most one miss. Progress details use the vehicle's name (`fire truck`), as the old
game did.

**The drive.** Three seconds through the street. A tap is a jump (or a looping for
whatever flies), the vehicle's sound and a turbo; two slower cars ahead are flung
over the top. The camera stops where the job was all along, so there is no cut.

**The jobs.** `cast.js` `HELPERS` pairs each with its vehicle and `jobs/index.js`
lists them; `npm run check` keeps the two in step. The contract is written at the
top of `jobs/kit.js`. In short, `create(world, kit)` returns `park` (where the
vehicle stops), `focus`, `start(rig)`, `update`, `draw(g, rig, coming)`, `down`,
`move`, optional `up` and `over2` (drawn over the smoke), `targets()`, `left`,
`ending` and `done`. `draw` is called without a rig while the job is only a
picture in the bubble or still ahead in the street. `roof` keeps whatever is to be
touched out from under the round buttons.

- `fire` — water flies to the finger; flames shrink, hop to another window, and
  end with one on the roof; then the engine flies off on its own jet of water.
- `dig` — the heap is a bitmap with exactly what the bucket touched erased from
  it; a dinosaur sleeps inside.
- `lift` — a chain of friends as a rope of points, each held by the one before.
- `tug` — every tap pulls, every few bring another friend; the vegetable is then
  eaten bite by bite from the tip up.
- `track` — the finger's path becomes rails and the train follows them; at the end
  the track closes a loop by itself.
- `trash` — litter flies into the truck's mouth and comes out as a robot.
- `smash` — the ball is a pendulum that is pulled to the finger; blocks fall when
  hit or when nothing holds them up.
- `flood` — the boat sails to the finger; the plug drains the water, and whoever
  swam in it lies in the street.
- `clouds` — the plane follows the finger and bursts clouds; the last one is a
  giant that throws it back until it has been hit 3 to 5 times.

Every job counts down to something enormous, and friends who were helped ride
along (`rig.take`). Bigger counts, more friends and tougher last ones come with the
level. The fire engine opens the first visit; after that all nine jobs come once
before any comes again.

**The parade.** Three jobs on, the vehicles come back with whoever they carried:
piled on top of each other on an upright screen, in a row on a wide one, with
fireworks where a finger touches. `celebrate.big()` gives the sticker there. The
next round is painted meanwhile, in the next of the four `PLACES` (day, sunset,
night, snow).

**The fleet.** `fleet.js` draws each vehicle once as SVG, facing right, standing on
`y = 0`, about 250 units long, with wheels, rotor, ladder, lid, arm and ball as
separate pictures. `createRig` is the puppet: position, scale `k`, squash, jump,
flips, a drawn face (`face.js`) and riders. All animal cutouts face left, so riders
are flipped.

`world.raster` never makes a picture larger than 1500 pixels, which keeps big
tablets quick. A turned screen repaints and gives the same call again; a change of
height alone (Safari's toolbar) waits. `quietMotion()` takes away the shaking and
the speed lines and thins out the fireworks. The old `tinytaps-vehicles-mode` key is
no longer read, and not deleted. `root.look()` tells the browser test what is where
and `root.play(jobs, place)` lets it choose the jobs.

### Paint Pots

`js/games/paintpots.js` only holds the icon and the picture button, which swaps the
studio (`studio.js`) for a sheet of paper (`paper.js`). Near bedtime the paper opens
first, and the game is one of `calm.CALM_GAMES`.

**A picture.** `load -> mix -> (sneeze -> mix) -> paint -> alive -> hang`, three
times, then `battle -> burst -> wipe -> bow`. In `mix` the paints are creatures
(`creature.js`) in tins: a tap makes one leap into the pot, a drag or a throw does the
same, and one thrown at the wall bursts there and wells up in its tin again. With two
in the pot (`pot.js`) any stirring counts, round or to and fro, and taps do too.
At 1 the pot explodes: `flood.js` covers the whole screen with the new color and a
face, and everything behind it changes meanwhile. The recorded name of the color is
said there, when the bubble is tapped, and when two paints first meet on the paper.

**Levels.** `cast.js` `LEVELS`: at level 1 whatever comes out is right; level 2 shows a
splat of the wanted color in a thought bubble; level 3 adds white, six colors and a
thing instead of a splat. A wrong color covers the animal, it itches and sneezes
everything onto the glass; then the two right paints show under the bubble and the
others fall asleep. `MIXES` is picked by hand, so yellow and blue make green, not grey.
Outcomes keep the detail names `mix:<color>` and `make:<color>`.

**Painting.** `model.js` `mould` turns an animal cutout into white plaster and into any
color, pixel by pixel: light and shade stay, the tone most of the body has becomes
the color, and the brightest spots stay nearly white. A dab copies a ragged
patch out of the colored picture, so paint is exactly where the finger was; a 24 by 24 grid of solid
cells says how much is done and where it is still bare, and above 93 percent the
rest fills itself in. `tools.js` has the three tools; what misses lands on the wall.

**Alive.** `alive.js`: `shake`, `bounce`, `pump`, `rainbow`, each once before any comes
again, and each plays along with a finger. The painted animal then hangs in its frame
at the top. `battle.js` lets the three pop up behind planks, at the sides and from the
ceiling; `cover.js` is the rainbow paint that a finger wipes off, and the next studio
(day, evening, night) is already underneath.

**The paint layer.** `paint.js` keeps one canvas for the wall (splats, strokes, drips
that run while they are drawn, the rainbow) and a short list of splats on the glass that
slide off by themselves. It is `world.paints`; `world.paint` draws a sprite.

**The paper.** Finger paint on a grid that remembers which two paints are where, so
colors mix where they meet; the sponge wipes it. Nothing is asked and nothing is saved.

A turned screen repaints and starts the same animal again with the finished ones still in
their frames. `quietMotion()` takes away the shaking and slows the shaking animal. The
old `tinytaps-paintpots-mode` key is no longer read, and not deleted.
`root.look()` tells the browser test what is where, `root.play({ cards, room, tool, act })`
lets it choose, and `colorAt(x, y)` reads the paper.

### Silly Faces

`js/games/faces.js` holds the icon, the picture button and the child's book of faces.
The button swaps the theatre (`show.js`) for a quiet dressing room (`mirror.js`), which
opens first near bedtime; the game is one of `calm.CALM_GAMES`. No words are spoken.

**Saved faces.** `tinytaps-faces` is still `{ base, parts: [{ id, x, y }] }`, the face made
in the dressing room, with every old id at its old place (`check.mjs` guards them). New is
`wall`, the last three faces of the show; they never overwrite the one from the mirror.
`book.star()` picks who opens the show: the face just made, otherwise one of these.

**The rubber.** `pen.js` draws everything on a face. It cuts each outline into short pieces
and moves every point through `bend`, so skin, eyes and hats stretch alike when
`face.js` is pulled (`grab`, `pull`, `letGo`), hit (`knock`) or set trembling (`jelly`).
`parts.js` has 43 parts (9 eyes, 8 noses, 8 mouths, 10 hats, 8 extras), each a drawing for
a feeling (blink, look, open, react); `heads.js` 12 heads with their voice. `portrait()`
paints a face into a small canvas for frames, the poster and crowds.

**A show.** `load -> enter -> dress -> wake -> act -> hang`, three times, then
`party -> close`. A blank head lands; three or four animals of the front row (`crowd.js`)
hold parts up in bubbles. Tapped, one is thrown; dragged, it lands where it is let go.
A part that was already there is knocked off and lands on somebody's own nose.

**Levels.** `cast.js` `LEVELS`: at level 1 every part fits. At level 2 a poster shows whose
face it has to be, one kind at a time; at level 3 the four choices are of any missing
kind. A wrong part is blown back onto the nose of the animal that threw it. Outcomes: one
`face` for each face at level 1, `part:<kind>` with a poster; a face that was already
finished when the show opened is not counted.

**The acts.** `acts.js`: `sling` (shot from a catapult, flat against the glass), `opera` (sings as
high as the finger is, until the lamps burst), `sneeze` (tickled until eyes, nose and mouth
fly off and come back in the wrong places), `feast` (eats whatever is thrown and burps a
rainbow), `many` (pumped up until it bursts into 15 faces). Each comes once before any
comes again, plays along with a finger, and goes on by itself when nobody helps.
`party.js` then dresses five animals up and takes their photograph; the next of four theatres opens.

A turned screen keeps the theatre, the finished faces and what is already on the current one.
`quietMotion()` takes away the shaking and the camera flash and thins out the fireworks.
`root.look()` tells the browser test what is where, `root.play({ base, act, show, faces, party })`
and `root.next(act)` let it choose; `.fc-room` has its own `look()`.

## Settings and local state

`js/shell/settings.js` `showSettings()` creates the modal dynamically; its larger
sections live in `settings-children.js`, `settings-games.js`, `settings-voice.js`
and `settings-progress.js`. Its red sticky Close
button is the first control. Settings includes learning profile, volume, voice
speed/voice selection, optional Mix, local progress, offline/install status,
parent recordings, and per-game menu visibility.

Settings opens with Children, then holds tap-to-place, the Trace It path
width, and the Calm & bedtime section (celebrations, keep mute, bedtime timer).
Learning stage, path width, the menu editor and the progress view belong to
the playing child and say so ("for <name>") when there are several.

Preferences use namespaced `localStorage` keys. `js/engine/progress.js` stores
plays, outcomes, detail difficulty, and local observations. The progress view is
informational and can reset data after confirmation. Recordings (praise, encouragement and
one name per child, `name:<child id>`, which goes when the child is removed) use IndexedDB
because audio blobs are unsuitable for localStorage.

## Children

`js/engine/children.js` keeps up to four children in `tinytaps-children`
(`{ active, list: [{ id, name, avatar }] }`); avatars are animal cartoons.
`childKey(base)` returns the storage key for the playing child: child one
(`c1`) uses the original key, everyone else `base::<id>`, so a device used
before profiles existed keeps its data as child one (and the old Trace It name
becomes child one's name). Per-child keys: progress, stickers and wins,
Coloring gallery/drafts/last page/category, sticker scenes and view, Music
tunes and instrument, Silly Faces' faces, Play House photos, outfit and garden, learning
stage, hidden games and the custom menu groups, and each game's mode choice
(My First Words, Puzzle Fit, Trace It category, place in each set and width,
the number book's mode, the number Numbers is at). Shared keys: volume, voice and
rate, Mix, tap-to-place, calm and bedtime, offline status, the number book's page
delay, and the IndexedDB parent recordings.

Settings → Children lists every child with a tap-to-change avatar, a name
field, Play (switch) and remove (not child one). Switching or adding reopens
Settings, because the settings below belong to whoever is playing. Removing a
child deletes every `::<id>` key after a confirmation. Names are escaped
wherever they are shown.

### Merged games

`js/engine/migrate.js` runs at boot, before anything reads saved data. For every
child and every entry in `MERGED` it copies the old games' progress to the new
id (plays, wins and misses add up, the level is the lowest and an old game never
played counts as level 1, details get a prefix) and places the new id in the
saved menu: hidden only if every old game was hidden, otherwise in front of the first old game still visible. Old entries
stay, so an earlier version still works. `puzzle` is on its own list because Puzzle Fit
took in Shapes under its old name: its own entry becomes the sum, and it moves up to
where Shapes stood if that was earlier. `tinytaps-merged-games` (per child)
lists what has been done, so a parent's later choices are never undone.

## Calm and bedtime

`js/engine/calm.js` keeps three parent choices:

- Celebrations (`tinytaps-celebrations`): Full, Gentle or Calm.
  `celebrate.js` scales confetti by `confettiScale()` (1, 0.4, 0; always 0 under
  the device's reduce-motion setting) and plays `tada`, `softFanfare` or
  `gentleGift` in `big()`. `quietMotion()` is true for Calm or reduced motion.
- Keep mute (`tinytaps-keep-mute`, `tinytaps-muted`): the mute button's state
  carries into the next game.
- Bedtime timer (`tinytaps-bedtime-minutes`: off, 10–60): counted from app
  open or from choosing a time, checked against the wall clock every 10 s. The
  last five minutes (or last third of a short timer) are wind-down: calm games
  only, volume easing to about 55 %. At the end the goodnight screen (moon,
  stars, sleeping mascot, one soft lullaby) appears and `tinytaps-goodnight-at`
  keeps it up across reloads for eight hours. Holding the moon for two seconds
  unlocks it and snoozes the timer until the app is opened again.

## PWA, caching, and display modes

`manifest.webmanifest` runs with `display: fullscreen`, relative scope/start URL,
and portrait/landscape support. `sw.js` precaches the shell, modules, styles,
animal art/audio, and icons. Code requests are network-first with offline cache
fallback; immutable media is cache-first. When the offline copy of a new version
takes over, the app reloads the next time a game is left (`whenGameEnds()` in
`screens.js`), never during one; a first visit does not reload at all. Release changes must bump both
`js/data/version.js` and the service-worker cache name.

Mobile Safari and standalone iOS PWAs report viewport and safe-area geometry
differently. `css/main.css` therefore gives `html`, `body`, `#app`, and `#screen`
both `100%` and `100dvh` sizing. Menu/chrome positions include
`env(safe-area-inset-top/right/bottom/left)`. Settings, Mix, and Info are fixed
to safe corners/edges; standalone mode adds menu breathing room. Screen entry
animation changes opacity only so it does not create a transformed containing
block that would displace fixed controls.

Game-specific top padding in `css/games/` keeps toggles below Home and mute.
Any layout change must be checked in a normal Safari tab and an Added-to-Home-
Screen launch, in both orientations where the game supports them.

## Validation

Run `npm run check`, `npm run test:games` and `npm run test:migration` after every
change, or all of them at once with `npm run test:all -- <game>`, which also plays that
game without a network (`npm run test:offline -- <game>`). The first two browser tests use the preinstalled Playwright Chromium: the first
plays every registered game at phone and tablet size (drivers in
`scripts/browser/drivers.mjs`), the second loads two children's saved data from
version 5.33 (`scripts/browser/saved-family.mjs`) and checks every keepsake,
hidden game and hand-made menu survives. `npm run check` (it normalizes Windows path separators
and CRLF line endings, so it runs the same on every OS) verifies relative JS imports, service
worker assets, animal media references, manifest icons, the four-game
computer-speech boundary, the exact My First Words category partition, and that
every Play House voice clip exists and is precached. Also
run JavaScript syntax checks and `git diff --check`. `npm run check` also runs
Baby Boo item ownership, replay, save recovery, layer-anchor and offline-asset
checks. Optional `node scripts/test-babyboo-browser.mjs` uses Playwright and a
local HTTPS server to exercise the complete adventure, four viewport layouts,
rotation, drag, per-child saves, shared mute, replay and a fresh offline launch.
For tracing/catalog work, verify all 23 animal IDs have non-empty, unique path
sets and that pointerdown alone cannot advance or finish a stroke.


## Boo Crew

Boo Crew is loaded by `js/games/boocrew.js` into an isolated same-origin frame from `boo-crew/index.html`. It includes the porch, monster gallery, and picture quiz with bundled recordings. The adapter removes the frame on exit. Its audio control is inside the game.
