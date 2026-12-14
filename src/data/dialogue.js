// ALL GAME DIALOGUE LIVES HERE. Edit the text freely.
//
// Each conversation is a list of lines:
//   { who: 'diana', text: '...' }                       speaker + text
//   { who: 'diana', portrait: 'diana_angry', text: '...' }  same, with a different expression
//   { event: 'name' }                                   triggers something in the scene (no text)
//
// Speakers: diana, stefan, snowy, magpie, both (Stefan & Diana), unknown (???), system (no name/portrait)
// Portraits: see src/data/portraits.js
// Inside text, {key:actionName} is replaced by the current key, e.g. {key:dianaShoot} -> "ENTER / SPACE".
//
// Lines starting with [TO WRITE] are placeholders for dialogue that still has to be written.

export const DIALOGUE = {
  // ---------------------------------------------------------------- Scene 1: Christmas shopping
  gift_shop_opening: [
    { who: 'system', text: '[TO WRITE] Opening: Christmas shopping. Stefan is grumpy about it.' },
    { who: 'stefan', text: '[TO WRITE] Stefan complains about the shopping.' },
    { who: 'diana', text: '[TO WRITE] Diana answers.' },
  ],

  magpie_kidnapping: [
    { event: 'magpie_crashes_in' },
    { who: 'magpie', text: 'You were right about me HaHaHa!' },
    { who: 'magpie', text: '...' },
    { who: 'magpie', text: 'I stole your little pink plushie cat years ago! YoU wErE rIgHt AbOuT mE! Craaaaaa!' },
    { who: 'magpie', text: '...' },
    { who: 'magpie', text: 'Now I come to steal Stefan' },
    { who: 'stefan', text: 'Diana! Save me from this ugly bird!!' },
    { who: 'magpie', text: 'UgLy ?! I aM NoT UgLY ... My MoM aLwAyS sAyS I aM BeAuTiFuL ...' },
    // Speaker of the next three lines still to be decided (Magpie, Diana or Stefan?).
    { who: 'unknown', text: 'My mom was a pathological lier.' },
    { who: 'unknown', text: '...' },
    { who: 'unknown', text: '...' },
    { who: 'magpie', text: "He'S MiNe NoW! HeHeHe! SaY GoOdByE tO hIm! HE'S DINNER!" },
    { who: 'diana', portrait: 'diana_angry', text: 'NOOOOOOOO!' },
    { event: 'magpie_takes_stefan' },
  ],

  // ---------------------------------------------------------------- Scene 2: Bike crossing
  bike_street_end: [
    { who: 'diana', text: "I'm so hungry!" },
    { who: 'diana', portrait: 'diana_happy', text: "A kibbeling shop, Perfect! Let's go in." },
  ],

  // ---------------------------------------------------------------- Scene 3: Kibbeling shop
  kibbeling_snowy: [
    { who: 'snowy', text: 'Goedemiddag, How can I help you miss?' },
    { who: 'diana', text: 'Snowy!' },
    { who: 'diana', text: "Snowy what are you doing here?! Does Mali know you're here?" },
    { who: 'snowy', text: 'Meow! Meow!' },
    { who: 'diana', portrait: 'diana_angry', text: 'Snowwwy!? >:(' },
    { who: 'snowy', text: 'Ok, Ok I got a job, I was getting tired of kibbel, so I got the next best thing, Kibbeling!' },
    { who: 'diana', portrait: 'diana_angry', text: "I'm gonna have a talk with Mali, you're so grounded." },
    { who: 'snowy', text: "Meooow, don't do it! I would do anything!" },
    { who: 'diana', text: 'No way, I will tell Mali, and I also want kibbeling!' },
    { who: 'snowy', text: 'B-b-but, please!' },
    { who: 'diana', portrait: 'diana_angry', text: 'Snowy, Kibbeling, NOW!' },
    { who: 'snowy', text: "Ok Diana, Meow, I see how things are Meouw... I'll show you how I live..." },
    { who: 'snowy', text: "LET'S SEE HOW YOU LIKE KIBBEL!" },
  ],

  // ---------------------------------------------------------------- Scene 4: Catch the kibbeling
  catch_win: [
    { who: 'diana', portrait: 'diana_happy', text: 'I won! come here snowy!' },
    { who: 'system', text: 'Snowy retrieved. Hunger satisfied.' },
    { who: 'diana', text: 'Snowy, I need to find Stefan, have you seen him? A big ugly magpie kidnapped him!' },
    { who: 'snowy', text: 'I saw a big bird yes! It was carrying a weird animal.' },
    { who: 'diana', text: "That's it that's Stefan! Which way did the Magpie go?" },
    { who: 'snowy', text: 'He went right... But that was a long time ago... Meow...' },
    { event: 'snowy_looks_at_diana' },
    { who: 'diana', text: 'What is it Snowy?' },
    { who: 'snowy', text: 'Do I really need to come?' },
    { who: 'diana', portrait: 'diana_angry', text: 'YES YOU DO!!!' },
  ],

  // ---------------------------------------------------------------- Scene 5: The canal
  canal_banter_1: [
    { who: 'diana', text: '[TO WRITE] Canal banter 1: Diana...' },
    { who: 'snowy', portrait: 'snowy_plain', text: '[TO WRITE] ...and Snowy.' },
  ],
  canal_banter_2: [
    { who: 'snowy', portrait: 'snowy_plain', text: '[TO WRITE] Canal banter 2.' },
    { who: 'diana', text: '[TO WRITE] ...' },
  ],
  canal_banter_3: [
    { who: 'diana', text: '[TO WRITE] Canal banter 3.' },
    { who: 'snowy', portrait: 'snowy_plain', text: '[TO WRITE] ...' },
  ],
  canal_tree_confrontation: [
    { who: 'system', text: '[TO WRITE] Confrontation at the Christmas tree, before the boss fight.' },
    { who: 'magpie', text: '[TO WRITE] ...' },
    { who: 'diana', portrait: 'diana_angry', text: '[TO WRITE] ...' },
  ],

  // ---------------------------------------------------------------- Scene 6: Boss fight
  boss_phase1_end: [
    { who: 'diana', portrait: 'diana_angry', text: 'STUPID MAGPIE!' },
    { who: 'magpie', text: 'BhAhAhA YoU WiLl NeVeR DeFeAt Me. YoU aRe ToO aFrAiD!!' },
    { who: 'diana', portrait: 'diana_angry', text: 'Shut up! Snowy any suggestions?' },
    { who: 'snowy', portrait: 'snowy_plain', text: "Hmmmmm ... I know a way. But no, it's not appropriate." },
    { who: 'diana', text: 'What is it?' },
    { who: 'snowy', portrait: 'snowy_plain', text: "No, it wouldn't work ..." },
    { who: 'diana', portrait: 'diana_angry', text: 'SAY IT CAT, MY BOYFRIEND IS IN DANGER!' },
    { who: 'stefan', portrait: 'stefan_taped', text: '...' },
    { who: 'snowy', portrait: 'snowy_plain', text: "I have these bitterballen, from my workplace, they're still warm ..." },
    { who: 'diana', text: 'Give them here!' },
    { who: 'magpie', text: 'WhAt ArE BiTtErBaLlEn?' },
    { who: 'diana', portrait: 'diana_angry', text: "Wouldn't you like to know retard!" },
    { who: 'snowy', portrait: 'snowy_plain', text: 'Woah, that was too much ...' },
    { who: 'diana', portrait: 'diana_angry', text: "You're done for!" },
  ],
  boss_phase2_tutorial: [
    { who: 'system', text: 'Hold {key:dianaShoot} to throw bitterballen!' },
  ],
  boss_phase2_half: [
    { who: 'magpie', portrait: 'magpie_bitterballen', text: 'WhAt ArE tHoSe?!?!?!??!' },
    { who: 'magpie', portrait: 'magpie_bitterballen', text: '...' },
    { who: 'magpie', portrait: 'magpie_bitterballen', text: 'WhY aRe ThEy So FuCkInG hOT!?!!?!?!??' },
    { who: 'diana', portrait: 'diana_angry', text: 'Suck it dumb bird!' },
    { who: 'diana', text: 'Stefan, are you ok?' },
    { who: 'stefan', text: 'That hurt! But yes.' },
    { who: 'diana', portrait: 'diana_happy', text: 'Here are some bitterballen!' },
    { who: 'both', text: "You're in for a world of pain!" },
  ],
  boss_phase3_tutorial: [
    {
      who: 'system',
      text: 'Stefan joins! Stefan: move with {key:stefanUp} {key:stefanLeft} {key:stefanDown} {key:stefanRight}, hold {key:stefanShoot} to throw.',
    },
  ],

  // ---------------------------------------------------------------- Scene 7: Ending
  ending: [
    { event: 'plushie_falls' },
    { who: 'system', text: '[TO WRITE] Ending dialogue. The pink plushie cat falls out of the nest.' },
    { who: 'diana', portrait: 'diana_happy', text: '[TO WRITE] ...' },
    { who: 'stefan', text: '[TO WRITE] ...' },
  ],
};
