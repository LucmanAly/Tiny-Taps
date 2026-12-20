# Tiny Taps architecture

Tiny Taps is a static, offline-first toddler learning PWA. It runs directly as
ES modules with no framework, bundler, account, server API, or analytics service.
State that persists is stored locally with `localStorage` or IndexedDB.

## Animal artwork

The 60 storybook assets in `assets/animal-art/` replace the original shared SVGs,
animal flashcard images, Shark Family illustrations, Play House bird drawings
and animal-shaped toys. `js/data/animal-art.js` owns canonical IDs and aliases
(such as puppy → dog and goldfish → fish). Shared games and child avatars use
transparent WebP cutouts; Shadow Match applies its black filter to the same
alpha. My First Words keeps its existing card IDs, bundled recordings, filters
and practice history, with animal cards resolved to this library and everyday
object photographs retained. Play House uses matching perched and flying
bird art when the birdhouse is tapped.

Coloring retains its original twelve inline animal sketches in
`js/games/coloring.js`, plus the supplied parrot and Daddy Shark SVG pages in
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

`index.html` provides `#app`, `#screen`, and the celebration Canvas, loads the
main, games and studio stylesheets, and starts `js/app.js`. `js/app.js` imports the game registry and
engine modules, owns screen transitions, and passes a small context object into
each game's `start(ctx)` function. A game owns everything it adds to `ctx.stage`
and returns a cleanup callback for timers, animation frames, listeners, or speech.

The shared context contains `stage`, `audio`, `speech`, `celebrate`, `setReprompt`,
`exitToMenu`, adaptive `difficulty`, and `recordOutcome`. Game modules should use
these services rather than reaching into the app shell.

`js/games/index.js` is the authoritative registry. It currently exports 25 games.

## Voice and audio

### Computer voice boundary

`js/engine/speech.js` deliberately separates active single-value synthesis from
legacy narration. `speak()` returns a resolved promise without producing audio;
old calls remain harmless so unrelated games do not need invasive rewrites.
`speakWord()` is the only active computer-speech function during gameplay.

There are exactly four gameplay modules:

1. `js/games/counting.js` calls `speakWord(WORDS[counted])` when a counted
   object lands. The utterance is only `one` through `ten`.
2. `js/games/bigsmall.js` calls `speakWord` after rendering each new round. The
   utterance is only `Big` or `Small`; idle reprompting does not repeat it.
3. `js/games/trace.js` awaits `speakWord(current.spoken)` after the final valid
   stroke. The utterance is only the completed letter, number word, shape, or animal.
   In the My Name set each letter says itself and the last letter says the
   whole name (one name value).
4. `js/games/playhouse.js` sends a single name for a toy, family member, food,
   animal or weather change through `say(word)`. The same name is suppressed
   for 1.6 seconds. Only the entry point calls `speech.speakWord`.

`js/games/animals.js` and `js/games/numberbook.js` do not use browser speech.
My First Words loads Piper MP3s from `assets/audio/animals/` (its Find it mode plays the same
clip as the only prompt); Number Book loads 111 Piper MP3s from
`assets/audio/numbers/`. Both use the same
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
and `encourage` categories in IndexedDB. At boot, `js/app.js` loads and decodes
them through `js/engine/audio.js`, then registers their buffer names with
`speech.setRecordedCategory()`.

`speech.praise()` and `speech.encourage()` play only those saved category clips.
They never synthesize fallback phrases. Quick games throttle recorded praise;
slower completions can pass `{ quick: false }`. Celebrations call parent praise
through `js/engine/celebrate.js` `big()`. This must remain separate from the
computer-voice triggers.

### Other audio

`js/engine/audio.js` owns Web Audio effects, decoded buffers, global volume, and
per-game mute state. Things That Go adds one effect per vehicle (`siren`,
`beepBeep`, `puttPutt`, `chopChop`, `foghorn`, `jet`, `ringRing`, plus the
existing `honk` and `toot`); Things That Go, Paint Pots and Silly Faces use
effects only. The Play House vegetable patch adds `trickle` (pouring water),
`sprout` (a plant growing a stage) and `pluck` (pulling up a harvest); its
garden adds `chirp` for the birdhouse. Authentic animal sounds and the bundled My First Words
Piper MP3s are data/media sounds, not browser narration. `js/data/animals.js`
records which animals have authentic sound files.

Play House's children have recorded voices too: the baby's giggles, delighted
squeals, babble, coos, gulps, a yawn and a sneeze, the brother's laughs, and
the real beads of her rattle, in `assets/audio/playhouse/`. They are wordless
vocalisations cut from public-domain and Creative Commons recordings
(`scripts/cut-playhouse-voices.py`, credits in `assets/CREDITS.md`), so like
the animal recordings they are not computer narration and carry no words,
instructions or praise. `audio.playVoice(name, { channel })` plays them over
other sound instead of taking turns like `audio.play`: one at a time per
channel, and softer while a parent recording is speaking. It returns false
when a clip is not loaded so the caller can fall back to the synthesized
`giggle`, `babble`, `coo`, `sleepyCoo`, `glug` or `rattleShake`.

## Navigation and lifecycle

`showSplash()` unlocks audio on the first gesture and opens `showMenu()`, or
`showWhoIsPlaying()` first when more than one child is set up. With several
children the menu shows the playing child's avatar chip (top-left; avatar only
on phones), which returns to that chooser.
`showMenu()` filters the registry by the selected learning profile and hidden
games, builds the card grid, and anchors Settings, Mix, and Info controls.
Every preset profile includes Baby Boo and the Sticker Book; My First Words, Things That Go
and Silly Faces are on the younger home screens, Paint Pots and Number Book on
the older ones. While the bedtime timer is winding down, the menu shows only
`calm.CALM_GAMES` (title "Wind-down time"), and `mixPool()` applies the same
filter to Mix. `showGoodnight()` replaces any screen when the timer ends, and
boot shows it instead of the splash while the goodnight lock is active.

`startGame()` guards against multi-touch duplicate launches, clears the previous
screen, creates the game stage and chrome, records a play, constructs `ctx`, and
stores the cleanup returned by the game. Mix mode wraps cleanup with its own
90-second switch timer.

`clearScreen()` runs cleanup, cancels reprompts and computer speech, stops active
buffer playback, and removes the prior DOM. `makeHomeButton()` returns to the
menu immediately on one pointerdown; there is no hold timer.

The mute control resets to audible for each newly opened game unless a parent
turned on "Keep sound muted between games" (`calm.savedMute()`). Muting cancels
speech and affects both Web Audio and speech synthesis through engine checks.

## Game architecture

Games with specialized gestures implement their own `start(ctx)`. Simple
prompt/choice games can use `js/engine/roundgame.js` `makeRoundGame()`, which
handles target construction, answer buttons, feedback, parent voice, progress,
stickers, fade transitions, and reprompt registration.

`js/engine/drag.js` `makeDraggable()` (Sort It and Puzzle Fit Animals) also provides tap-to-place: a press that moves less than 10 px in
under 600 ms is a tap. With one destination the item glides straight there;
otherwise it is lifted (`.tap-selected`) and every destination pulses
(`.tap-target`) until a capture-phase document listener sees the next tap —
on a destination it glides there, anywhere else it is put down. Arrival goes
through the same `onDrop` verdict as a real drop, so wrong choices bounce home
with the usual feedback. Parents can switch it off (`tinytaps-tap-place`).

### Peekaboo

`js/games/peekaboo.js` cycles animal groups. A covered tile reveals its animal,
plays an authentic recording when available, records success, and advances after
the group is open.

### Animal Sounds

`js/games/sounds.js` preloads recorded animals, plays the target sound from a
listen button, and builds adaptive two- or three-animal choices.

### Colors

`js/games/colors.js` shows a target swatch and balloon choices. Difficulty controls
choice count. Legacy narration calls are silent; visual prompting drives play.

### Shapes

`js/games/shapes.js` shows a dashed target outline and filled shape options.
Correct selection fills the target and advances; difficulty controls choices.

### Counting

The Counting, Matching and Patterns adapters share `js/games/playpark/stage.js`.
It loads the current pictures before each round, places labelled buttons over
the canvas using `layout.js`, and uses the same actions for touch and keyboard.
Each round owns its timers. Switching themes, returning Home and exiting a mix
cancel the old work. The static scenery is rendered separately from moving
pieces. Each scene also has a reduced-motion presentation.

`js/games/counting.js` supplies the number words. In `playpark/rules.js`,
`reserve` assigns a tapped or dragged item to the next slot immediately.
`land` increments the numeral once per arrival, even if the child picked the
last egg first. Tapping the basket, bus or nest moves the next available item.
Holding the range button for two seconds changes the child's existing
`tinytaps-count-max` setting. Difficulty chooses a range within that limit.

### Number Book

`js/games/numberbook.js` is a round-free page deck with a top mode switch.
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

`js/games/puzzle.js` keeps the Animals/Shapes toggle in local storage. Animals
mode creates four silhouette slots and draggable matching animal pieces.

Shapes mode is the Shape Builder. `js/data/builds.js` defines `BUILDS`: toys
(car, boat, fish, snowman, duck, turtle, house, ladybug, rocket, robot,
butterfly, plane, train) made of 3–6 primitive parts (circle, oval, rectangle,
square, half circle, triangle). Each part is positioned by its bounding-box
centre, so its path doubles as its dashed `sb-slot` outline; parts with
identical paths (a pair of wheels) are interchangeable. Size matters as much
as shape (the snowman's three circles, the train's big and small wheels).

`buildShapes()` renders one SVG sized 1:1 to the content box. `layout()` splits
it into a build area and a tray (beside it in landscape, under it in portrait),
fits the build at scale `s`, and shelf-packs the remaining pieces at a smaller
uniform scale `t` so their relative sizes stay true; a lifted piece grows to
`s` so it matches its outline exactly. A `ResizeObserver` re-lays the round out
on rotation while keeping placed pieces. Dragging is custom pointer handling in
SVG space (one piece at a time). With tap-to-place on, a quick tap lifts a
piece (`.sb-picked`) and makes every empty outline glow (`.sb-target`, so no
answer is given away); tapping an outline glides the piece there and resolves
it like a drop, tapping elsewhere puts it down. A drop near a matching empty outline snaps in
with a thud and a rising bell note; a drop on a different outline boings, plays
the throttled parent encouragement, pulses the piece's own outline, and glides
it home; a drop elsewhere just glides home. The idle re-prompt silently wiggles
one piece and pulses its outline. Level 1 (`ctx.difficulty()`) tints outlines
with the piece colour and draws only level-1 builds; levels 2–3 use plain
outlines and add bigger builds. Wrong drops and completed builds are recorded
through `ctx.recordOutcome` as `build:<id>`.

When the last piece lands, the toy bounces, `celebrate.big({ quick: false })`
runs, and the toy comes alive according to `go.kind` (drive, chug, sail,
paddle, swim, walk, hop, dance, fly, plane, launch, peek) using Web Audio toy
effects (`honk`, `toot`, `rumble`, …) or an authentic animal recording — the
house opens its door and a random farm animal from `VISITORS` pops out with
its real sound. There is no computer speech, sequence, or pattern-continuation
logic in this mode.

### Feed Me

`js/games/feedme.js` starts the café through `js/games/care/stage.js`. The
picture order uses one of the 18 existing diet pairs. The child chooses from
two foods at level one or three at higher levels. Tapping the board prepares
three bites. Each tap or drag serves one bite and animates the guest's mouth.
A mismatch points back to the order and keeps the same guest. The final bite
is the only win. The parent's tap-to-place setting applies to food pieces.

Both care games use a shuffled bag, a single captured pointer, focusable
buttons and illustrated prompts. `care/model.js` owns the rules and coordinates
on each animal. `layout.js` maps them into the current safe area. A resize
keeps the round and cancels the gesture. `art.js` and `paint.js` share the
existing animal cutouts. The two Canvas layers separate the background from
the moving pieces. Frames run only during feedback, with static poses for
reduced motion. Neither game waits on an audio promise to advance.

### Coloring

`js/games/coloring.js` mixes hand-built and cleaned external SVG pages with
large `data-region` targets. Repeated region names join split vector paths into
one logical fill (for example, every piece of a leg changes together). A
collapsible sidebar displays every page as a thumbnail and filters All Pictures
or Characters. It starts closed on every screen, overlays the canvas when
opened from Pictures, and closes immediately on every sketch tap (including
the selected sketch), before loading any external SVG. Viewport changes never
reopen the picker or shrink the drawing area. The standard palette has twelve colors.
Once the active child mixes paint, a palette button swaps the standard colors
for the exact shades from `studio/palette.js`. Both palettes use the same
fill, Undo, draft and gallery paths. Selecting a page restores its unfinished colors for the current
session; stale asynchronous loads cannot replace the latest selection. The animal
pages use the original chunky sketches. The supplied parrot has six logical fill
groups, and Daddy Shark has seven, with fixed ink and eye details that pass taps through.
Palette taps fill regions. Each page's fills are an ordered list of
`[region, color]` pairs in `tinytaps-coloring-drafts`: the picture is rebuilt
by resetting every region to its original fill and replaying the list, Undo
pops the last pair, and a repeat tap with the same color adds nothing. Lists
over 200 steps fold into one fill per region. Drafts survive leaving the game;
the game reopens on the last unfinished page (`tinytaps-coloring-last`) and
picker thumbnails with a draft show a paint dot. A separate Done control above
the picture saves one completed SVG snapshot (with the page name) to the
bounded local gallery, clears that draft, then advances to the next sketch in
the active category after celebration (wrapping after the last one). The
picker stays closed. Done and Undo are disabled until a region is colored and
during celebration. In the gallery, holding ⤓ for 0.65 s renders the snapshot
to a 1600 px PNG (re-serialized as namespaced XML, drawn on white) and hands it
to the share sheet on release, falling back to a download. Cleanup cancels
completion timers and removes open gallery overlays. All page assets are
precached offline.

### Matching

`js/games/memory.js` starts a board with two, three or four pairs. The
opening peek begins after loading. While the pictures are hidden, button names
give only the door number. Two open doors lock input during comparison.
A match stays open with a check mark. A miss closes both doors after a pause.
After repeated misses the next matching door glows. The theme changes after
a completed board. Difficulty is read at the start of the next board.

### Music

`js/games/music.js` is round-free play. Eight large bars trigger synthesized
notes and occasional visual bursts. Every tap is remembered as `[bar, pause]`
pairs; 3.5 s of quiet (or a new instrument) starts a new tune, capped at 24
notes. The green replay button plays the current or previous tune with its
timing (pauses clamped to 110–1200 ms), lighting each bar; any bar tap stops
it. The star keeps the tune as a chip (six at most, `tinytaps-music-tunes`).
The instrument button cycles the xylophone and recorded animals (dog, cat,
cow, duck, sheep, pig), whose recording plays at 0.75–1.5× speed per bar
(`tinytaps-music-instrument`). The controls sit between Home and mute.

### Bubbles

`js/games/bubbles.js` owns a responsive Canvas animation loop. Pointer hits pop
bubbles, play effects, and update the free-play scene.

### Sticker Book

`js/engine/stickers.js` keeps the existing collection and awards one sticker
every fifth win until complete. Animal IDs, `toy:<build>` and `food:<id>`
still identify earned pieces. The nine `gift:` IDs in `studio/scenes.js`
belong to a separate starter pack. The album shows them above the child's
collection. Each tray starts with the local animal, vehicle and fruit, then
the newest earned stickers and the rest of the starter pack.

`js/games/stickers.js` opens the last scene or Farm. Tap a sticker to add it
in free space, or drag it up from the tray. Tap a placed sticker to hear and
select it, then tap open space to move it. Drag it back to the tray to remove
it. Arrow keys move a focused sticker and Delete removes it. Each scene has
up to 40 undo steps per visit. A full scene keeps all 40 placements.

`tinytaps-sticker-scenes` keeps the original per-child lists of `{id,x,y}`
with proportional coordinates. Fit to the current viewport at display time.
Only edits save a page. Keep the last scene in `tinytaps-sticker-view`.

The second and third kinds of sticker trigger a short performance. The star
suggests a missing piece or replays the story. `studio/show.js` animates
the pictures inside the buttons, leaving the saved positions alone. Quiet
mode highlights the cast in place. Only the first completed trio per scene
per visit records progress. Editing or leaving interrupts the show.

### Shadow Match

`js/games/shadow.js` configures `makeRoundGame()` with a filtered animal image
as the target and adaptive animal choices, revealing the art on success.

### Big or Small

`js/games/bigsmall.js` configures `makeRoundGame()` with large and small copies
of the same animal. `speakPrompt()` says only the requested size at the start
of every round. `reprompt()` is intentionally silent.

### Patterns

`js/games/pattern.js` uses fruit, animals and vehicles to build AB, AAB and
ABC patterns. Each distinct picture gets a bell pitch. Tap the train to
replay the visible sequence. On a narrow phone each picture is enlarged in
turn. Select or drag the last picture into the empty carriage to complete
the pattern. A miss gives a visual hint and keeps the same train.

### Sort It

`js/games/sort.js` shows two habitat targets per round and draggable animals.
Targets and outcomes use the habitat field in `js/data/animals.js`. With
tap-to-place, tapping the animal lifts it and both homes pulse.

### Wash the Animal

`js/games/wash.js` runs the bath with all 23 animals. A finger or the soap
can cross multiple dirty patches in one sweep. One tap on the guest, the
tub or the active tool handles one spot. A shower rinses all the suds,
then the towel clears three drops. The last drop wins the round. Each
gesture stops at the current step, so a swipe cannot skip the shower.
The rubber duck is a toy and does not affect progress.

### Trace It

`js/data/trace-items.js` defines alphabet, shape, number, and animal catalogs.
Every one of the 23 animals has a distinct centre-line outline emphasizing its
recognizable features; the faint animal artwork remains a visual reference.

`js/games/trace.js` samples each SVG path into ordered points. A stroke can start
only near its current expected point. Pointer movement is interpolated at short
intervals, including coalesced browser events. `advanceSample()` searches only a
bounded distance ahead, so progress is monotonic and cannot jump across a curve
or from the shared start/end point of a closed shape. Completion requires both
the final ordered point and meaningful finger travel. Multiple-stroke items
activate strokes in order. A tap without movement cannot complete anything.

After the final stroke, Trace records the outcome, speaks exactly
`current.spoken`, then runs the normal visual celebration and separate parent
praise path.

Before each stroke a glowing demo dot (`playDemo`) runs along it once, leaving
a faint trail; it only draws and never changes progress, any touch on the card
stops it, and the idle reprompt replays it silently. The parent's path width
(`tinytaps-trace-width`, per child: narrow 0.75×, normal, wide 1.4×) scales
the tracing tolerance, start tolerance and stroke widths. When the playing
child has a name (Settings → Children; A–Z are kept, up to 10 letters), a Name
tab comes first: `nameItems()` makes one item per letter, the strip above the card shows
the whole name with the current letter large, and the last letter's spoken
value is the whole name.

### Play House

`js/games/playhouse.js` mounts the cottage in the regular game stage. Home,
mute, profiles, parent praise and quiet motion come from the shared shell.
The game starts in the playroom, already at night during wind-down. Its
picture dock opens four rooms and a family album. There is no round timer.

- `playhouse/model.js` owns the session. `play` applies an action once and
  describes its visual response, sound and optional discovery. Switching
  rooms preserves recipes, bath progress and plants for this visit. Bedtime
  ends when leaving the playroom. Tapping the cot or mobile toggles sleep.
- `house.js` owns pointer capture, the keyboard buttons, the animation clock
  and cleanup. A tap on an object performs its action even without a drag.
  A tap on open floor moves the nearer sibling. Drag either child onto the
  other for a hug or use the heart. A picture above the baby offers a
  tappable suggestion after a pause. Help never speaks instructions.
- `scenery.js` computes the safe-area layout, draws the cached room, and
  anchors furniture interactions. `paint.js` renders action frames and
  returns the same hit targets used by pointer and accessible controls.
  `art.js` maps source rectangles to the WebP atlases in `assets/cottage/`
  and uses the shared animal library for living animals.
- `voices.js` indexes wordless clips. The children share one playback
  channel and the rattle has its own. Motion preferences suppress ambient
  animation and show a representative pose for each action.
- The album stores discovery IDs under `childKey('tinytaps-cottage-album')`.
  Matching old photo IDs carry forward on first use. Legacy photos, outfits
  and garden data remain untouched. No camera or network storage is involved.
  The first collection of a memory records a successful outcome. Opening
  an album picture takes the child straight into that activity.

The old scrolling world and its wardrobe, pram, trampoline and Halloween
visitors are retired. Legacy art remains in the repository for provenance
and is excluded from the service worker's new precache where unused.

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

`js/games/animals.js` partitions all 73 cards into three exclusive decks:
Animals includes the shared storybook animal library plus the additional illustrated animal
word cards, Shark Family includes only the five new colored family illustrations, and
Objects contains the remaining everyday items. The generic shark belongs only
to Animals.

A safe-bottom-corner configuration button opens the mode row (Flashcards or
Find it, `tiny-taps:first-words-mode`) and the deck choices. The deck
selection is stored locally, immediately reshuffles that deck, and is restored
on the next visit. Object taps play bundled Piper names; full-screen horizontal
swipes move only within the selected category.

Find it plays the target's Piper clip and shows two pictures (three from level
2) from the selected deck; the speaker button and the idle reprompt replay
only that word. A right tap records a win, bursts, plays parent praise and
counts toward stickers (the sticker engine is imported lazily because the
release check imports this module under Node). A wrong tap wiggles, plays
parent encouragement, records a miss against the target word and replays the
word. Targets are weighted by `progress.details('animals')`: a word with more
misses than wins is drawn up to four times as often. Settings → progress lists
the hardest words under "Currently practicing".

### Things That Go

`js/games/vehicles.js` draws nine original vehicles (car, bus, fire truck,
tractor, train, plane, helicopter, boat, bike) as inline SVG, each with its own
effect and a way of leaving (`drive`, `fly`, `sail`). Garage mode is a street
of four garage doors: a tap rolls a door up, the vehicle's effect plays and a
copy (`.tg-mover`, wheels and rotor spinning) leaves across the screen with the
Web Animations API, then the door closes on a new surprise; every fourth reveal
celebrates. Listen mode plays one vehicle's sound and offers two or three
vehicles (by level); a wrong tap plays that vehicle's own sound before the
target sound repeats. Mode is stored in `tinytaps-vehicles-mode`.

### Paint Pots

`js/games/paintpots.js` uses the shared pointer and keyboard handlers in
`studio/tools.js`. A jar pours on tap when tap-to-place is enabled, or on
drop over the bowl. Make a circle to stir or tap the bowl to finish. Each
pair produces one result. `studio/palette.js` maps the four jars to ten
possible shades, including two drops of the same paint. It merges each
discovery into the active child's `tinytaps-paintpots-colors` list. Only
known shade IDs can be resolved to fill colors.

Mix freely lets a child tap a picture or drag paint onto it. Turning the page
keeps the loaded brush. The palette reopens previous discoveries. The six
drawings in `studio/pictures.js` each have their own response. Make a color
uses a target droplet and automatically paints a match. Other mixes join the
palette too. The target stays in place and the two useful jars light up.
The chosen mode stays in `tinytaps-paintpots-mode` for each child.

### Silly Faces

`js/games/faces.js` builds one SVG (viewBox −20 −40 240 280) with a base face
(kid, monster, potato, robot) and up to 16 parts from five kinds (eyes, nose,
mouth, hat, extra). Tapping a tray part places it at its usual spot, swapping a
same-kind part already there; dragging places it anywhere. Placed parts drag
in SVG space, react to taps by kind (blink, honk, chatter, hop, wiggle) and are
removed by dropping them on the tray. The face blinks on its own, giggles when
tapped, and celebrates the first time it has eyes, nose and mouth. The dice
builds a surprise face; the face button changes the base. The face persists in
`tinytaps-faces`.

## Settings and local state

`js/app.js` `showSettings()` creates the modal dynamically. Its red sticky Close
button is the first control. Settings includes learning profile, volume, voice
speed/voice selection, optional Mix, local progress, offline/install status,
parent recordings, and per-game menu visibility.

Settings opens with Children, then holds tap-to-place, the Trace It path
width, and the Calm & bedtime section (celebrations, keep mute, bedtime timer).
Learning stage, path width, the menu editor and the progress view belong to
the playing child and say so ("for <name>") when there are several.

Preferences use namespaced `localStorage` keys. `js/engine/progress.js` stores
plays, outcomes, detail difficulty, and local observations. The progress view is
informational and can reset data after confirmation. Recordings use IndexedDB
because audio blobs are unsuitable for localStorage.

## Children

`js/engine/children.js` keeps up to four children in `tinytaps-children`
(`{ active, list: [{ id, name, avatar }] }`); avatars are animal cartoons.
`childKey(base)` returns the storage key for the playing child: child one
(`c1`) uses the original key, everyone else `base::<id>`, so a device used
before profiles existed keeps its data as child one (and the old Trace It name
becomes child one's name). Per-child keys: progress, stickers and wins,
Coloring gallery/drafts/last page/category, mixed paint colors, sticker scenes and view, Music
tunes and instrument, Silly Faces, Play House album, learning
stage, hidden games and the custom menu groups, and each game's mode choice
(My First Words, Puzzle Fit, Trace It category and width, Things That Go,
Paint Pots, Number Book mode, Counting max). Shared keys: volume, voice and
rate, Mix, tap-to-place, calm and bedtime, offline status, Number Book page
delay, and the IndexedDB parent recordings.

Settings → Children lists every child with a tap-to-change avatar, a name
field, Play (switch) and remove (not child one). Switching or adding reopens
Settings, because the settings below belong to whoever is playing. Removing a
child deletes every `::<id>` key after a confirmation. Names are escaped
wherever they are shown.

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
fallback; immutable media is cache-first. Release changes must bump both
`js/data/version.js` and the service-worker cache name.

Mobile Safari and standalone iOS PWAs report viewport and safe-area geometry
differently. `css/main.css` therefore gives `html`, `body`, `#app`, and `#screen`
both `100%` and `100dvh` sizing. Menu/chrome positions include
`env(safe-area-inset-top/right/bottom/left)`. Settings, Mix, and Info are fixed
to safe corners/edges; standalone mode adds menu breathing room. Screen entry
animation changes opacity only so it does not create a transformed containing
block that would displace fixed controls.

Game-specific top padding in `css/games.css` keeps toggles below Home and mute.
Any layout change must be checked in a normal Safari tab and an Added-to-Home-
Screen launch, in both orientations where the game supports them.

## Validation

Run `npm run check` after every change (it normalizes Windows path separators
and CRLF line endings, so it runs the same on every OS). It verifies relative JS imports, service
worker assets, animal media references, manifest icons, the four-game
computer-speech boundary, the exact My First Words category partition, and that
every Play House voice clip exists and is precached. The cottage checks also
cover recipe permutations, the bath sequence, harvests, bird flight, artwork,
target placement, motion settings and room changes. Also
run JavaScript syntax checks and `git diff --check`. `npm run check` also runs
Baby Boo item ownership, replay, save recovery, layer-anchor and offline-asset
checks. Optional `node scripts/test-babyboo-browser.mjs` uses Playwright and a
local HTTPS server to exercise the complete adventure, four viewport layouts,
rotation, drag, per-child saves, shared mute, replay and a fresh offline launch.
For tracing/catalog work, verify all 23 animal IDs have non-empty, unique path
sets and that pointerdown alone cannot advance or finish a stroke.


## Boo Crew

Boo Crew is loaded by `js/games/boocrew.js` into an isolated same-origin frame from `boo-crew/index.html`. It includes the porch, monster gallery, and picture quiz with bundled recordings. The adapter removes the frame on exit. Its audio control is inside the game.
