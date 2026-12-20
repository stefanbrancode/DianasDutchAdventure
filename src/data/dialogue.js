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
    { who: 'system', text: 'Christmas shopping. The best activity for a couple!' },
    { who: 'stefan', text: "Diana, how much longer is this going to take? I'm sooooo bored" },
    { who: 'diana', text: "Stop it! You know how much I care about Christmas!"},
    { who: 'diana', text: "The gifts have to be just right!"},
    { who: 'stefan', text: "Okk, just try to be quicker"},
    { who: 'stefan', text: "Do you hear that too? Is it a helicopter?"},
    { who: 'diana', text: "No, not really..."},
  ],

  magpie_kidnapping: [
    { event: 'magpie_crashes_in' },
    
    { who: 'magpie', text: 'ChRiStMaS iS oVeR!'},
    { who: 'diana', text: "What the ..."},
    { who: 'magpie', text: 'YoU wErE rIgHt AbOuT mE hAhAhA!'},
    { who: 'magpie', text: '...' },
    { who: 'magpie', text: 'I sToLe YoUr LiTtLe PiNk PlUsHiE cAt YeArS aGo! CrAaAaAa!' },
    { who: 'magpie', text: '...' },
    { who: 'magpie', text: 'NoW I cOmE tO sTeAl StEfAn!' },
    { who: 'stefan', text: 'Diana! Save me from this ugly bird!!' },
    { who: 'magpie', text: 'UgLy ?! I aM NoT UgLY ... My MoM aLwAyS sAyS I aM BeAuTiFuL ...' },
    { who: 'magpie', text: 'My mom was a pathological liar.' },
    { who: 'magpie', text: '...' },
    { who: 'magpie', text: '...' },
    { who: 'magpie', text: "He'S MiNe NoW! HeHeHe! SaY GoOdByE tO hIm! HE'S DINNER!" },
    { who: 'diana', portrait: 'diana_angry', text: 'NOOOOOOOO!' },
    { event: 'magpie_takes_stefan' },
  ],

  // ---------------------------------------------------------------- Scene 2: Bike crossing
  bike_street_end: [
    { who: 'diana', text: "What was that?" },
    { who: 'diana', text: "It took Stefan, I need to save him..." },
    { who: 'diana', text: "That kidnapping really made me ..." },
    { who: 'diana', text: "... Sooo hungry !!!" },
    { who: 'diana', portrait: 'diana_happy', text: "A kibbeling shop, Perfect! Let's go in." },
  ],

  // Not a conversation: short lines that pop up in a speech bubble when a bike or car hits Diana,
  // used in this order (then from the top again). who: 'diana' (bubble above her) or 'rider'
  // (bubble above whoever hit her). vehicle: only use the line for 'bike', 'bakfiets' (cargo bike),
  // 'car' or 'scooter' ('bike' lines also fit the bakfiets). Keep them short: they show for 1.5 s.
  bike_street_hit_lines: [
    { who: 'rider', vehicle: 'bike', text: 'Kijk uit! Watch out!' },
    { who: 'diana', vehicle: 'bike', text: 'Ow! Do Dutch bikes even have brakes?!' },
    { who: 'rider', vehicle: 'bike', text: 'FIETSPAD! This is a bike path!' },
    { who: 'rider', vehicle: 'car', text: 'Beep beep! Not a crosswalk!' },
    { who: 'diana', vehicle: 'bike', text: 'Rule one in Holland: the bike always wins.' },
    { who: 'rider', text: 'Sorry! Ik heb haast! (I am in a hurry!)' },
    { who: 'diana', text: 'My pride hurts more than my knees.' },
    { who: 'rider', vehicle: 'bike', text: 'I rang my bell! TWICE!' },
    { who: 'rider', vehicle: 'scooter', text: 'Scooter coming through! Vroem!' },
    { who: 'diana', text: 'Look left, look right... look left AGAIN.' },
    { who: 'diana', vehicle: 'bakfiets', text: 'Run over by a Christmas tree in a bakfiets?!' },
  ],

  // ---------------------------------------------------------------- Scene 3: Kibbeling shop
  kibbeling_snowy: [
    { who: 'snowy', text: 'Goedemiddag, How can I help you miss?' },
    { who: 'diana', text: "Hallo, I want some kibbeling, I'm soo hungry" },
    { who: 'snowy', text: 'Meow, no problem miss! We can solve that here.' },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: 'One portion of kibbeling, coming right up!' },
    { who: 'diana', text: 'Waait, Snowy?!' },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: 'Meow, Neej dit is not me...' },
    { who: 'diana', text: "Snowy what are you doing here?! Does Mali know you're here? How come you speak dutch??" },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: 'Meow! Meow!' },
    { who: 'diana', portrait: 'diana_angry', text: 'Snowwwy!? >:(' },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: "Ok, Ok I got a job, I didn't like the food anymore!" },
    { who: 'diana', portrait: 'diana_angry', text: 'What????' },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: "Yes, I got tired of kibbel, so I got the next best thing, Kibbeling!" },
    { who: 'diana', portrait: 'diana_angry', text: "I'm gonna have a talk with Mali, you're so grounded." },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: "Meooow, don't do it! I would do anything!" },
    { who: 'diana', text: 'No way, I will tell Mali, and I also want kibbeling!' },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: 'B-b-but, please!' },
    { who: 'diana', portrait: 'diana_angry', text: 'Snowy, Kibbeling, NOW!' },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: "Meeeeow, I won't let you steal my freedom! I'll show you why I left" },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: "LET'S SEE HOW YOU LIKE KIBBEL!" },
  ],

  // ---------------------------------------------------------------- Scene 4: Catch the kibbeling
  catch_win: [
    { who: 'diana', portrait: 'diana_happy', text: 'I won! come here snowy!' },
    { who: 'system', text: 'Snowy retrieved. Hunger satisfied.' },
    { who: 'diana', text: 'Snowy, I need to find Stefan, have you seen him? A big ugly magpie kidnapped him!' },
    { who: 'snowy', portrait: 'snowy_plain', text: 'I saw a big bird yes! It was carrying a weird animal.' },
    { who: 'diana', text: "That's it! That's Stefan! Which way did the Magpie go?" },
    { who: 'snowy', portrait: 'snowy_plain', text: 'He went right... But that was a long time ago... Meow...' },
    { event: 'snowy_looks_at_diana' },
    { who: 'diana', text: 'What is it Snowy?' },
    { who: 'snowy', portrait: 'snowy_plain', text: 'Do I really need to come with you?' },
    { who: 'diana', portrait: 'diana_angry', text: 'YES YOU DO!!!' },
  ],
  // Snowy's taunts when Diana loses the catch game (one per lost try, in this order, then
  // round again). Shown in a speech bubble for a moment, then the game restarts.
  catch_taunts: [
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: 'Meow! Too slow for kibbeling!' },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: 'Hihi! Kibbel is good enough for you, meow!' },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: 'Purrr... try catching with your eyes open!' },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: 'Mrrow! Even the seagulls catch better!' },
    { who: 'snowy', portrait: 'snowy_bad_moustache', text: 'Meow-ha-ha! Again, human! Again!' },
  ],

  // ---------------------------------------------------------------- Scene 5: The canal
  canal_banter_1: [
    { who: 'diana', text: 'Snowy... Why did you leave really?' },
    { who: 'snowy', portrait: 'snowy_plain', text: 'I wanted to see the world and to be independent.' },
    { who: 'diana', text: "Is that why? We can let you outside more, you could've asked" },
    { who: 'diana', text: "Also how did you end up in the Netherlands?" },
    { who: 'snowy', portrait: 'snowy_plain', text: 'I know some people ...' },

  ],
 
  canal_banter_2: [
    { who: 'diana', text: "I'm really worried about Stefan" },
    { who: 'snowy', portrait: 'snowy_plain', text: "Diana, Meow, With me by your side, we'll get him back!" },
    { who: 'diana', text: "I hope so...." },
  ],

   canal_banter_3: [
    { who: 'snowy', portrait: 'snowy_plain', text: 'Look, a christmas tree' },
    { who: 'diana', text: 'What is that on top...' },
  ],

  canal_tree_confrontation: [
    { who: 'magpie', text: "YoU fOuNd Me! ThAt DoEsN'T mAtTeR, yOuR fAtE iS sEaLeD!" },
    { who: 'diana', portrait: 'diana_angry', text: "You took my plushie, I won't let you get away with this!" },
    { who: 'magpie', text: "CrAaAaA, yOu'Re So WeAk! I'Ll MaKe ThIs QuIcK!!" },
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
    { who: 'diana', portrait: 'diana_angry', text: "Wouldn't you like to know, RETARD!" },
    { who: 'snowy', portrait: 'snowy_plain', text: 'Woah, Diana ...' },
    { who: 'snowy', portrait: 'snowy_plain', text: 'That was too much ...' },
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
  // The Magpie gloats after you lose all hearts (one line each time, in turn); then the phase restarts.
  boss_fail_lines: [
    { who: 'magpie', text: 'BhAhAhA! Is ThAt AlL yOu GoT?!' },
    { who: 'magpie', text: 'CrAaAaA! ShInY tHiNgS 1, hUmAnS 0!' },
    { who: 'magpie', text: 'YoU dOdGe LiKe A pIgEoN! aGaIn!' },
    { who: 'magpie', text: 'My MoM wOuLd Be SoOo PrOuD oF mE rIgHt NoW!' },
    { who: 'magpie', text: 'HeHeHe! TrY aGaIn, SlOwPoKe!' },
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
    { who: 'stefan', text: 'Thanks for saving me, that was incredible!' },
    { who: 'diana', portrait: 'diana_happy', text: "Christmas is saved!" },
    { who: 'diana', portrait: 'diana_happy', text: "Aaaand, there's still time for shopping!" },
    { who: 'stefan', text: "Yaaay, that's great!" },
    { who: 'magpie', text: "Was I really the bad guy after all?" },
    { who: 'trio', text: "Go Away!" },

  ],
};
