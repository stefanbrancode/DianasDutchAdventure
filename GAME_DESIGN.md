# Game Design Document — Diana's Christmas Rescue (working title)

A short top-down pixel art Christmas game, made as a gift for Diana.
Target length: 11–13 minutes, plus retries.

---

## 1. Overview

| | |
|---|---|
| Genre | Top-down story adventure with minigames |
| Style | Pixel art, dialogue box at the bottom of the screen with a character portrait (Undertale-like presentation) |
| Setting | A snowy Dutch town at Christmas: shops, bike paths, a kibbeling shop, a canal, a giant Christmas tree |
| Playable | Diana (whole game); Stefan joins in boss phase 3 (local co-op, same keyboard) |
| Platform | Diana's laptop, in the browser, with the built-in keyboard |
| Tech | JavaScript + Phaser 3, hosted privately (e.g. a restricted itch.io page) |
| Resolution | Low internal resolution (e.g. 320×180), scaled up pixel-perfect to fill the screen |

### Story in one paragraph
Diana and Stefan are Christmas shopping. Stefan is grumpy about it. A big, ugly, loud Magpie crashes in, brags that it once stole Diana's little pink plushie cat, and kidnaps Stefan. Diana chases it: she crosses a street full of Dutch cyclists, gets hungry and finds Snowy (Mali's cat) secretly working in a kibbeling shop, wins her food in a minigame, and drags Snowy along. They follow the Magpie along a canal to a giant Christmas tree, where the Magpie has its nest (with the pink plushie in it). In a three-phase boss fight, Diana — and then Stefan too — defeat the Magpie with warm bitterballen. The plushie falls out of the nest. Merry Christmas Diana ❤️

---

## 2. Controls

Every key can be changed in the **Controls** menu (title screen and pause menu). Settings are saved in the browser.

| Action | Default keys |
|---|---|
| Diana — move | Arrow keys |
| Diana — shoot (hold for auto-fire) | Enter and Space |
| Stefan — move (boss phase 3 only) | W A S D |
| Stefan — shoot (hold for auto-fire) | Left Shift |
| Advance dialogue / interact | Space or Enter |
| Pause menu | Esc |

### Control rules
- **Aiming:** auto-aim at the Magpie (for now). Alternative to try during testing: shoot in the direction you last walked. Final decision after playtesting.
- **Shooting is hold-to-fire.** Nobody needs to tap Shift repeatedly.
- **Dialogue safety:** a new dialogue box ignores input for ~0.3 s and needs a fresh key press, so holding a shoot key during a fight does not skip lines.
- **Key test screen** (in the Controls menu): shows every key the laptop currently registers as held. Use it to check that the laptop keyboard can handle both players holding keys at the same time (ghosting). If keys drop out, change the bindings.

### Before giving the gift
- Turn off the **Sticky Keys shortcut** on Diana's laptop (Settings → Accessibility → Keyboard), so pressing Shift 5 times does not open a Windows popup mid-fight.
- Run the key test on her laptop.

---

## 3. Menus and system screens

- **Title screen:** game title over a snowy background. Options: Start / Continue, Controls, (Volume).
- **Controls menu:** list of actions with their keys; select one and press a new key to rebind. "Reset to default" button. Key test screen.
- **Pause menu (Esc):** Resume, Controls, Restart this minigame, Quit to title.
- **Checkpoints:** progress is saved at the start of every scene and every boss phase. If the browser is closed, Continue resumes there.
- **Failing:** never a game-over screen. A short funny line, then an instant restart of the current minigame or boss phase.
- **Hidden scene select** (for Stefan, for testing): a secret key combination on the title screen.

---

## 4. Scenes

Speaker names in **bold**. `[TO WRITE]` marks dialogue Stefan still has to write. Stage directions in *italics*.

### Scene 1 — Christmas shopping (opening)
*Location:* inside a shop full of Christmas decorations and gifts. Diana can walk around; Stefan stands near the exit, looking grumpy.
*Gameplay:* walk, look at a few items (optional little flavour lines), talk to Stefan to trigger the cutscene.

`[TO WRITE]` A few lines of Christmas shopping where Stefan is pissy about it.

*The window/door bursts open. The Magpie flies in. The pink plushie cat is visible in its claws or on it (cosmetic).*

> **Magpie:** You were right about me HaHaHa!
> **Magpie:** ...
> **Magpie:** I stole your little pink plushie cat years ago! YoU wErE rIgHt AbOuT mE! Craaaaaa!
> **Magpie:** ...
> **Magpie:** Now I come to steal Stefan
> **Stefan:** Diana! Save me from this ugly bird!!
> **Magpie:** UgLy ?! I aM NoT UgLY ... My MoM aLwAyS sAyS I aM BeAuTiFuL ...
> **(?):** My mom was a pathological lier. *(speaker to confirm)*
> **(?):** ...
> **(?):** ...
> **Magpie:** He'S MiNe NoW! HeHeHe! SaY GoOdByE tO hIm! HE'S DINNER!
> **Diana:** NOOOOOOOO!

*The Magpie grabs Stefan and flies out. Diana regains control and walks out of the shop.*

### Scene 2 — Crossing the bike paths (Minigame 1)
*Location:* a wide snowy Dutch street seen from above: several lanes of bike paths (and maybe a road), with safe snowy strips between them. Shop exit at the bottom, the kibbeling shop at the top.

*Rules:*
- Diana starts at the bottom and must reach the kibbeling shop door at the top.
- 5–6 lanes of cyclists, each lane with its own direction and speed. Cyclists ring their bell ("tring tring").
- Getting hit: Diana is knocked back to the last safe strip, with a short funny line. Unlimited tries.
- Lanes further up are faster.
- Expected time: 1–2 minutes.

*At the top:*
> **Diana:** I'm so hungry!
> **Diana:** A kibbeling shop, Perfect! Let's go in.

### Scene 3 — The kibbeling shop
*Location:* a tall, narrow room (taller than wide), Christmas decorations and a small Christmas tree. The counter is at the far end; behind it stands Snowy — a grey Scottish Fold with a moustache and a chef's hat.
*Gameplay:* Diana walks around a bit, then talks to the chef.

> **Snowy:** Goedemiddag, How can I help you miss?
> **Diana:** Snowy!
> **Diana:** Snowy what are you doing here?! Does Mali know you're here?
> **Snowy:** Meow! Meow!
> **Diana:** Snowwwy!? >:(
> **Snowy:** Ok, Ok I got a job, I was getting tired of kibbel, so I got the next best thing, Kibbeling!
> **Diana:** I'm gonna have a talk with Mali, you're so grounded.
> **Snowy:** Meooow, don't do it! I would do anything!
> **Diana:** No way, I will tell Mali, and I also want kibbeling!
> **Snowy:** B-b-but, please!
> **Diana:** Snowy, Kibbeling, NOW!
> **Snowy:** Ok Diana, Meow, I see how things are Meouw... I'll show you how I live...
> **Snowy:** LET'S SEE HOW YOU LIKE KIBBEL!

### Scene 4 — Catch the kibbeling (Minigame 2)
*Screen:* Diana at the bottom holding a paper kibbeling tray; Snowy at the top throwing food down.
*Controls:* left/right.

*Falling items:*
- **Fish pieces** (good) — catch 15
- **Sauce** (good) — catch 2
- **Bad items:** cat kibbel, fish bones, old socks (to be decided)

*Win:* 15 fish pieces and 2 sauces caught.
*Lose:* 3 bad items caught, **or** more than 5 fish pieces dropped (the 6th miss). A taunt from Snowy, then an instant restart.
*On screen:* counters for fish (x/15), sauce (x/2), bad items (x/3), missed fish (x/5).
*Difficulty:* items fall slowly at first and speed up a little.

*On win:*
> **Diana:** I won! come here snowy!
> *System text:* Snowy retrieved. Hunger satisfied.
> **Diana:** Snowy, I need to find Stefan, have you seen him? A big ugly magpie kidnapped him!
> **Snowy:** I saw a big bird yes! It was carrying a weird animal.
> **Diana:** That's it that's Stefan! Which way did the Magpie go?
> **Snowy:** He went right... But that was a long time ago... Meow... *(Snowy looks at Diana)*
> **Diana:** What is it Snowy?
> **Snowy:** Do I really need to come?
> **Diana:** YES YOU DO!!!

### Scene 5 — The canal
*Location:* a snowy Dutch street along a canal, with Christmas lights on the canal houses. Diana can only walk left and right along one line. Snowy follows her.
*Gameplay:* walk from left to right. Dialogue triggers at a few points along the way.

`[TO WRITE]` Banter between Diana and Snowy while walking (2–3 short conversations).

*At the far right: a giant Christmas tree. At the top is the Magpie's nest, with the pink plushie cat visible in it. The Magpie stands in the tree, holding Stefan (mouth taped).*

`[TO WRITE]` Confrontation dialogue before the boss fight.

### Scene 6 — Boss fight: Diana vs the Magpie (Minigame 3)
*Arena:* a top-down square arena in front of the Christmas tree (Binding of Isaac-style). The nest with the plushie is visible in the background.
*HUD:* Diana's hearts at top left, the Magpie's health bar at the top (from phase 2).
*Lives:* Diana has 5 hearts. Short invincibility flash after a hit. Losing all hearts restarts the **current phase**, not the whole fight.

#### Phase 1 — Dodge (Diana cannot attack)
- The Magpie **walks/hops** around (slow). Stefan sits tied up in a corner, motionless; projectiles do not hit him.
- **Projectiles:** shiny stolen junk — coins, keys, rings, spoons (they spin and glitter).
- **Patterns:** single shots aimed at Diana; later, occasional 3-way spreads.
- Survive ~30–40 seconds, then the dialogue starts.

> **Diana:** STUPID MAGPIE!
> **Magpie:** BhAhAhA YoU WiLl NeVeR DeFeAt Me. YoU aRe ToO aFrAiD!!
> **Diana:** Shut up! Snowy any suggestions?
> **Snowy:** Hmmmmm ... I know a way. But no, it's not appropriate.
> **Diana:** What is it?
> **Snowy:** No, it wouldn't work ...
> **Diana:** SAY IT CAT, MY BOYFRIEND IS IN DANGER!
> **Stefan:** *(mouth covered with tape, blushing)* ...
> **Snowy:** I have these bitterballen, from my workplace, they're still warm ...
> **Diana:** Give them here!
> **Magpie:** WhAt ArE BiTtErBaLlEn?
> **Diana:** Wouldn't you like to know retard!
> **Snowy:** Woah, that was too much ...
> **Diana:** You're done for!

*Pop-up:* "Hold ENTER to throw bitterballen!"

#### Phase 2 — Fight back (Magpie flies, carrying Stefan)
- The Magpie now **flies**, holding Stefan in its claws. It moves a bit faster than in phase 1.
- Diana throws bitterballen (auto-aim, hold to fire).
- **Attacks:**
  - **Eggs** dropped from above: a shadow appears on the ground first and grows, then the egg lands and splats.
  - **Feather rings:** bursts of feathers in all directions, with gaps to slip through.
- **Health bar:** starts at 100%. At 50% the Magpie crashes down and drops Stefan.

> **Magpie:** *(new portrait: covered in bitterballen)* WhAt ArE tHoSe?!?!?!??!
> **Magpie:** ...
> **Magpie:** WhY aRe ThEy So FuCkInG hOT!?!!?!?!??
> **Diana:** Suck it dumb bird!
> **Diana:** Stefan, are you ok?
> **Stefan:** That hurt! But yes.
> **Diana:** Here are some bitterballen!
> **Stefan & Diana:** You're in for a world of pain!

*Controls screen:* "Stefan joins! Stefan: move with WASD, hold LEFT SHIFT to throw" (shows the current bindings if they were changed).

#### Phase 3 — Together
- Both players move and shoot. Stefan uses his own walking sprite and throws bitterballen too.
- **Attacks:** everything from before, faster and denser, plus a **dive-bomb**: the Magpie flashes, then swoops across the arena in a straight line.
- **Lives:** shared heart pool (e.g. 6 hearts) — to be decided in testing. Losing all of them restarts phase 3.
- **Rule:** the Magpie cannot drop below 1 HP until **both** Diana and Stefan have hit it at least once. Small markers on the health bar show who has already landed a hit.

### Scene 7 — Ending
- The Magpie is defeated (falls over, dazed, covered in bitterballen).
- The **pink plushie cat falls out of the nest** at the top of the Christmas tree and lands in the snow. Diana picks it up.

`[TO WRITE]` Ending dialogue.

- Final screen: the Christmas tree in the snow, Diana, Stefan and Snowy (and the plushie), snow falling:

  **Merry Christmas Diana ❤️**

- Optional: short credits.

---

## 5. Art checklist

The art comes from asset packs and AI generation (no hand drawing). Pick **one tileset artist/pack family** so all locations match.

### Portraits (dialogue avatars) — AI generated, all the same size and style
| Character | Expressions |
|---|---|
| Diana (pink sweater, brown hair with highlights, skirt) | normal, angry, happy |
| Stefan (green hoodie, jeans) | normal, mouth taped + blushing |
| Snowy (grey Scottish Fold) | with chef's hat + moustache, without accessories |
| Magpie | normal, covered in bitterballen |

### Walking sprites
| Sprite | Directions / frames | Source idea |
|---|---|---|
| Diana | 4 directions, walk cycle | character generator pack |
| Stefan | 4 directions, walk cycle | character generator pack |
| Snowy (no accessories) | left/right walk | animal pack or AI + cleanup |
| Snowy (chef) | idle behind the counter | AI + cleanup |
| Magpie | walk/hop, fly, fly carrying Stefan, defeated | AI + cleanup |
| Cyclists (3–4 variants) | left/right | character pack + bike |

### Locations / tilesets
1. Christmas shop interior (Scene 1)
2. Snowy street with bike paths (Scene 2)
3. Kibbeling shop interior, tall room with counter (Scene 3, plus the background for Scene 4)
4. Canal street with houses and Christmas lights (Scene 5)
5. Boss arena in front of a giant Christmas tree with the nest (Scene 6)
6. Ending screen (can reuse the arena)

### Small items — drawn in code by Claude
Bitterballen (with throw animation), fish pieces, sauce, bad items, coins/keys/rings/spoons, eggs + shadows + splats, feathers, hearts, health bar, dialogue box frame, snowflakes, pink plushie cat.

### Portrait prompt template (for consistency)
Use the same base prompt for every portrait, changing only the character and expression:

> Pixel art character portrait, 64x64 pixels, head and shoulders, facing slightly to the right, limited palette, clean 1-pixel dark outline, flat shading, plain solid dark background, retro RPG dialogue portrait style. Character: [description]. Expression: [expression].

Clean-up afterwards: same canvas size, same background, same outline colour, scaled with nearest-neighbour (no blur).

---

## 6. Audio
- Free music from sites like itch.io, OpenGameArt or Pixabay (check the licence): a cosy Christmas theme, a tense chase tune for the minigames, a boss theme, and an ending theme.
- Sound effects: dialogue text blips (a different pitch per character), bike bell, catching food, a hit, a Magpie caw, a bitterballen throw.
- A volume slider in the menu.

---

## 7. Build order
1. **Skeleton:** title screen, Controls menu with rebinding and the key test, walking around a test room, the dialogue box with portrait and typewriter text. *Check the key test on Diana's laptop (without spoiling the surprise).*
2. **Scenes 1–3** with placeholder art and all the dialogue.
3. **Minigame 1** (bikes) and **Minigame 2** (catching food).
4. **Scene 5** (canal) and the **boss fight**, all three phases.
5. **Swap in the real art** as it comes in.
6. Audio, ending, polish, difficulty tuning, playtesting.
7. Publish privately and run the pre-gift checklist (Section 2).

---

## 8. Open questions
- Scene 1: who says "My mom was a pathological lier." and the two "..." lines after it — the Magpie, Diana or Stefan? ("lier" → "liar"?)
- Scene 1 opening lines, Scene 5 banter and confrontation, Scene 7 ending: still to write.
- Minigame 2: which bad items?
- Boss: auto-aim or aim in the walking direction (decide after testing); separate or shared hearts in phase 3.
- Title of the game.
