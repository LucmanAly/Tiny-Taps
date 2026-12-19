'use strict';
// Each row matches a quadrant of its corresponding friends sheet, in reading order.
// Text and recordings share the same cue keys. Each clue has a different visual hint.
// a–c ask about something in the picture, d is a “Who am I?” riddle and e is a
// fun fact or a pretend question. Words between *asterisks* are shown in yellow;
// the asterisks are not shown or spoken.
const booClues = {
  witch: {
    a: "Who flies on *a broom?*", ha: "Look for the big purple hat!",
    b: "Who has *a pointy hat?*", hb: "Can you see her broom?",
    c: "Who has curly *orange hair?*", hc: "Look under the purple hat!",
    d: "I wear *stripy socks!* Who am I?", hd: "Find the gold star on her hat!",
    e: "Who stirs a *bubbly pot?*", he: "Look for the flying broom!",
    yes: "Yes! It’s *the witch!*"
  },
  vampire: {
    a: "Who has *two long teeth?*", ha: "Look for the red cape!",
    b: "Who wears *a red cape?*", hb: "Look for two pointy teeth!",
    c: "Who has a *red bow tie?*", hc: "Find the smiling vampire!",
    d: "I smile with *pointy teeth!* Who am I?", hd: "Look for shiny black shoes!",
    e: "Who wears a cape like a *superhero?*", he: "Look for the red bow tie!",
    yes: "You found *the vampire!*"
  },
  pumpkin: {
    a: "Who’s round *and orange?*", ha: "Look for a green leaf on top!",
    b: "Who has *a glowing smile?*", hb: "Find the round orange one!",
    c: "Who has *a curly stem?*", hc: "Look on top of the pumpkin!",
    d: "I have a *leaf on my head!* Who am I?", hd: "Find the glowing smile!",
    e: "Who could *roll down a hill?*", he: "Look for a curly green stem!",
    yes: "That’s right! *A pumpkin!*"
  },
  ghost: {
    a: "Who says *“Boo”?*", ha: "Look for the white one floating!",
    b: "Who floats with *no feet?*", hb: "Find the one who says *“Boo”!*",
    c: "Who has both *arms up?*", hc: "Look for the floating ghost!",
    d: "I float like a *cloud!* Who am I?", hd: "Look for two arms up high!",
    e: "Who can go *through walls?*", he: "Look for the wavy white tail!",
    yes: "Boo! It’s *the ghost!*"
  },
  bat: {
    a: "Who has *purple wings?*", ha: "Look for two big pink ears!",
    b: "Who sleeps *upside down?*", hb: "Look for *purple wings!*",
    c: "Who flies *at night?*", hc: "Look for the big pink ears!",
    d: "I fly, but I’m *not a bird!* Who am I?", hd: "Find the big pink ears!",
    e: "Who goes *“Squeak, squeak”?*", he: "Look for wings spread wide!",
    yes: "Yes! You found *the bat!*"
  },
  cat: {
    a: "Who says *“Meow”?*", ha: "Look for *whiskers!*",
    b: "Who wears *a little bell?*", hb: "Find the one who says *“Meow”!*",
    c: "Who has *whiskers?*", hc: "Look for the little gold bell!",
    d: "I *purr* when you pet me! Who am I?", hd: "Look for the orange collar!",
    e: "Who loves a bowl of *milk?*", he: "Look for the curly black tail!",
    yes: "Meow! It’s *the cat!*"
  },
  skeleton: {
    a: "Who’s made *of bones?*", ha: "Can you see an orange bow tie?",
    b: "Who wears *a bow tie?*", hb: "Look for all those bones!",
    c: "Who has *bony fingers?*", hc: "Look for the waving skeleton!",
    d: "I *rattle* when I dance! Who am I?", hd: "Find the orange bow tie!",
    e: "Who has *ribs* you can see?", he: "Find the bony arms and legs!",
    yes: "You got it! *A skeleton!*"
  },
  spider: {
    a: "Who spins *a web?*", ha: "Look for lots of little legs!",
    b: "Who has *a pink bow?*", hb: "Find the one with *eight legs!*",
    c: "Who has *eight legs?*", hc: "Look under the pink bow!",
    d: "I climbed up the *water spout!* Who am I?", hd: "Look for the pink bow!",
    e: "Who would need *eight shoes?*", he: "Count the eight fuzzy legs!",
    yes: "There’s *the spider!*"
  },
  mummy: {
    a: "Who’s all *wrapped up?*", ha: "Look for lots of *bandages!*",
    b: "Who wears *bandages?*", hb: "Look for the one wrapped up tight!",
    c: "Who is waving *hello?*", hc: "Look for a long white bandage!",
    d: "I’m wrapped up like a *present!* Who am I?", hd: "Find the waving hand!",
    e: "Who sleeps in a *pyramid?*", he: "Look for the white bandages!",
    yes: "You found *the mummy!*"
  },
  zombie: {
    a: "Who has *green skin?*", ha: "Look for *purple hair!*",
    b: "Who has *purple hair?*", hb: "Find the green face!",
    c: "Who wears *orange shoes?*", hc: "Look below the green hands!",
    d: "I have *stitches* on my cheek! Who am I?", hd: "Look for messy purple hair!",
    e: "Who forgot to *brush their hair?*", he: "Find the green hands!",
    yes: "That’s it! *A zombie!*"
  },
  werewolf: {
    a: "Who howls at *the moon?*", ha: "Look for a big fluffy tail!",
    b: "Who wears *a red shirt?*", hb: "Find the big fluffy tail!",
    c: "Who has big *furry paws?*", hc: "Look for the red shirt!",
    d: "I howl *“Awoooo!”* Who am I?", hd: "Look for big furry paws!",
    e: "Who would love to *play fetch?*", he: "Find the checkered red shirt!",
    yes: "Yes! It’s *the werewolf!*"
  },
  owl: {
    a: "Who says *“Hoo, hoo”?*", ha: "Can you see *a green scarf?*",
    b: "Who wears *a green scarf?*", hb: "Look for the little *orange beak!*",
    c: "Who has an *orange beak?*", hc: "Look above the green scarf!",
    d: "I can turn my head *way around!* Who am I?", hd: "Look for big orange eyes!",
    e: "Who keeps asking *“Who? Who?”*", he: "Find the green scarf!",
    yes: "You got it! *An owl!*"
  },
  dragon: {
    a: "Who can *breathe fire?*", ha: "Look for the green wings!",
    b: "Who has a *yellow belly?*", hb: "Find the little dragon!",
    c: "Who has two *gold horns?*", hc: "Look above the green face!",
    d: "I flap my wings and *roar!* Who am I?", hd: "Look for the curly green tail!",
    e: "Who could light the *birthday candles?*", he: "Find the yellow belly!",
    yes: "You found *the dragon!*"
  },
  pirate: {
    a: "Who wears *an eye patch?*", ha: "Look for a big black hat!",
    b: "Who sails *a ship?*", hb: "Look for one eye hiding!",
    c: "Who has *a telescope?*", hc: "Find the pirate hat!",
    d: "I say *“Ahoy, matey!”* Who am I?", hd: "Find the skull on the black hat!",
    e: "Who looks for *buried treasure?*", he: "Look for the telescope!",
    yes: "Ahoy! It’s *the pirate!*"
  },
  fairy: {
    a: "Who has a *magic wand?*", ha: "Look for the little gold star!",
    b: "Who has *pink wings?*", hb: "Find the pink dress!",
    c: "Who has a flower *in her hair?*", hc: "Look for the fairy wings!",
    d: "I can make *wishes come true!* Who am I?", hd: "Find the white daisy!",
    e: "Who has wings like a *butterfly?*", he: "Find the gold star wand!",
    yes: "Yes! It’s *the fairy!*"
  },
  monster: {
    a: "Who has just *one eye?*", ha: "Look for *blue fur!*",
    b: "Who has *orange horns?*", hb: "Find the big round eye!",
    c: "Who has *blue fur?*", hc: "Look for the orange feet!",
    d: "I have *one eye* and *two horns.* Who am I?", hd: "Find the big fuzzy blue one!",
    e: "Who looks like a *blue teddy bear?*", he: "Look for the orange horns!",
    yes: "You found *the monster!*"
  },
  scarecrow: {
    a: "Who wears *a straw hat?*", ha: "Look for a yellow flower!",
    b: "Who scares the *birds away?*", hb: "Find the blue *overalls!*",
    c: "Who wears blue *overalls?*", hc: "Look for the straw hat!",
    d: "I say *“Shoo, birds, shoo!”* Who am I?", hd: "Look for the big sunflower!",
    e: "Who is stuffed with *straw?*", he: "Look for hands made of straw!",
    yes: "Yes! *A scarecrow!*"
  },
  robot: {
    a: "Who says *“Beep, beep”?*", ha: "Look for *a red heart!*",
    b: "Who has a *square head?*", hb: "Find the shiny robot!",
    c: "Who has *a red heart?*", hc: "Look on the silver tummy!",
    d: "I run on *batteries!* Who am I?", hd: "Look for the red ball on top!",
    e: "Who is made of *metal?*", he: "Look for the silver square head!",
    yes: "Beep, beep! It’s *the robot!*"
  },
  wizard: {
    a: "Who has a *white beard?*", ha: "Look for stars on a hat!",
    b: "Who has a *magic stick?*", hb: "Find the long *white beard!*",
    c: "Who has stars *on his hat?*", hc: "Look for the blue hat!",
    d: "I say *“Abracadabra!”* Who am I?", hd: "Look for the magic stick!",
    e: "Who could turn you into a *frog?*", he: "Look for a fluffy white beard!",
    yes: "You got it! *A wizard!*"
  },
  frog: {
    a: "Who says *“Ribbit”?*", ha: "Find the gold crown!",
    b: "Who jumps into *a pond?*", hb: "Look for a green face!",
    c: "Who wears *a crown?*", hc: "Find the little frog!",
    d: "I catch flies with my *tongue!* Who am I?", hd: "Find the little green frog!",
    e: "Who might turn into a *prince?*", he: "Find the frog with a crown!",
    yes: "Ribbit! It’s *the frog!*"
  },
  fox: {
    a: "Who has *orange fur?*", ha: "Find the white tip on the tail!",
    b: "Who has an *orange tail?*", hb: "Look for a fluffy white tip!",
    c: "Who wears a *warm scarf?*", hc: "Find the orange fox!",
    d: "I curl up in my *fluffy tail!* Who am I?", hd: "Look for the cozy scarf!",
    e: "Who could hide in *orange leaves?*", he: "Look for the fluffy tail!",
    yes: "There’s *the fox!*"
  },
  bunny: {
    a: "Who has *a carrot?*", ha: "Look for two *long ears!*",
    b: "Who has *long ears?*", hb: "Find the orange carrot!",
    c: "Who hops in *the garden?*", hc: "Look for pink ears!",
    d: "I *wiggle* my nose! Who am I?", hd: "Look for the little pink nose!",
    e: "Who would love a *carrot cake?*", he: "Look for long pink ears!",
    yes: "Yes! *A bunny!*"
  },
  raven: {
    a: "Who says *“Caw, caw”?*", ha: "Find the little red hat!",
    b: "Who has a *yellow beak?*", hb: "Look for dark feathers!",
    c: "Who wears *a red hat?*", hc: "Find the bird with yellow feet!",
    d: "I’m a bird in a *top hat!* Who am I?", hd: "Look for yellow bird feet!",
    e: "Who has feathers as *dark as night?*", he: "Look for the yellow beak!",
    yes: "You found *the raven!*"
  },
  unicorn: {
    a: "Who has *rainbow hair?*", ha: "Look for one shiny horn!",
    b: "Who has *one horn?*", hb: "Look for a rainbow tail!",
    c: "Who has *pink hooves?*", hc: "Look at the unicorn’s feet!",
    d: "I’m like a pony with a *horn!* Who am I?", hd: "Look for the pink hooves!",
    e: "Who could gallop on a *rainbow?*", he: "Find the golden horn!",
    yes: "Wow! *A unicorn!*"
  }
};
