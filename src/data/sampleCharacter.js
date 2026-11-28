export const SAMPLE_CHARACTER = {
  name: "Nawe Ironshell",
  playerName: "Evan",
  classes: [{classId: "srd_paladin", name: null, subclassId: null, subclass: "Oath of the Ancients", level: 10, hitDie: null, slots: null,
    spellcastingAbility: null}],
  race: {raceId: null, name: "Tortle", speed: 30},
  background: "Outlander",
  alignment: "Neutral Good",
  scores: {str: 20, dex: 10, con: 19, int: 8, wis: 12, cha: 16},
  saveProficiencies: ["wis", "cha"],
  skillProficiencies: ["athletics", "insight", "intimidation", "perception", "survival"],
  skillAbilities: {religion: "wis"},
  armorClass: 19,
  maxHp: 106,
  attacks: [
    {name: "Trident +1", ability: "str", magicBonus: 1, damageDice: "1d6", damageBonus: 2, damageType: "P"},
    {name: "Mace", ability: "str", magicBonus: 0, damageDice: "1d6", damageBonus: 2, damageType: "B"},
    {name: "Claws", ability: "str", magicBonus: 0, damageDice: "1d6", damageBonus: 2, damageType: "S"},
    {name: "Staff", ability: "str", magicBonus: 0, damageDice: "1d4", damageBonus: 2, damageType: "B"}
  ],
  spellcasting: {
    spells: [
      {id: null, name: "Compelled Duel", level: 1, isAlwaysPrepared: false, isPrepared: true, text: ""},
      {id: "srd-2024_ensnaring-strike", name: "Ensnaring Strike", level: 1, isAlwaysPrepared: true, isPrepared: false, text: ""},
      {id: "srd_protection-from-evil-and-good", name: "Protection from Evil and Good", level: 1, isAlwaysPrepared: false, isPrepared: true, text: ""},
      {id: "srd_speak-with-animals", name: "Speak with Animals", level: 1, isAlwaysPrepared: true, isPrepared: false, text: ""},
      {id: null, name: "Thunderous Smite", level: 1, isAlwaysPrepared: false, isPrepared: true, text: ""},
      {id: null, name: "Wrathful Smite", level: 1, isAlwaysPrepared: false, isPrepared: true, text: ""},
      {id: "srd_misty-step", name: "Misty Step", level: 2, isAlwaysPrepared: true, isPrepared: false, text: ""},
      {id: "srd_moonbeam", name: "Moonbeam", level: 2, isAlwaysPrepared: true, isPrepared: false, text: ""},
      {id: "srd-2024_searing-smite", name: "Searing Smite", level: 2, isAlwaysPrepared: false, isPrepared: true, text: ""},
      {id: null, name: "Blinding Smite", level: 3, isAlwaysPrepared: false, isPrepared: true, text: ""},
      {id: "srd_plant-growth", name: "Plant Growth", level: 3, isAlwaysPrepared: true, isPrepared: false, text: ""},
      {id: null, name: "Crusader's Mantle", level: 3, isAlwaysPrepared: false, isPrepared: true, text: ""},
      {id: "srd_protection-from-energy", name: "Protection from Energy", level: 3, isAlwaysPrepared: true, isPrepared: false, text: ""},
      {id: "srd_revivify", name: "Revivify", level: 3, isAlwaysPrepared: false, isPrepared: true, text: ""}
    ]
  },
  features: [
    {id: "mimic_tortle_shell-defense"}, {id: "mimic_oath-of-the-ancients_channel-divinity"},
    {id: "mimic_oath-of-the-ancients_aura-of-warding"}, {id: "mimic_tortle_hold-breath"}
  ],
  hiddenFeatures: ["srd_paladin_fighting-style", "srd_paladin_spellcasting", "srd_paladin_sacred-oath", "srd_paladin_ability-score-improvement"],
  otherProficiencies: [
    "Languages: Common, Aquan, Orc (picked up living near the Moonsea)",
    "Weapons: simple and martial"
  ],
  equipment: [
    "Explorer's pack",
    "Holy symbol: Ilmater, God of Endurance",
    "Amulet of Health",
    "Potion of Slipperiness",
    "1 Greater Healing Potion",
    "2 Healing Potions",
    "1 Diamond",
    "Ember",
    "1 Molotov"
  ],
  coins: {cp: 0, sp: 0, ep: 0, gp: 207, pp: 0},
  personality: {
    traits: "Kind and loyal. Quiet, but inquisitive. Nomadic, but longing for a permanent home.",
    ideals: "Nature and a sense of belonging. Always willing to learn new skills and knowledge brought by new people.",
    bonds: "A profound respect for the power and beauty of the natural world. Very protective of the friends he makes, and will use violence to keep them safe.",
    flaws: "Distrustful of new people. Stubborn when confident he's right."
  },
  appearance: {age: "28", height: "5'8\"", weight: "412 lbs", eyes: "Blue/Gray", skin: "Brown/Green", hair: "n/a"},
  allies: ["Ilmater, God of Endurance (Lawful Good)"],
  backstory: "Born on a small uncharted island south of the Nelanther Isles and the Irphong. Nawe Ironshell was one of many siblings. However, Nawe Ironshell was born with a defect that quickly left him isolated from his family.\n\nHe was born with a perfectly smooth shell.\n\nHis brothers and sisters mocked and tormented him telling him his shell would crack soon and he wouldn't make it a year. His mother, although still loving of him she was glad to know he would be off on his own in a year.\n\nOne year came and he set off on his own, saddened by the loneliness, but emboldened to prove the world he would not crack. In fact, Nawe Ironshell had an abnormally hard shell that some said could be has tough has a Tarrasque carapace.\n\nOver the years Nawe Ironshell ventured through the Wealdath, along to the Deepwash, toward the Sea of Fallen Stars. After meaning many walks of but never truly feeling at home, he finally made his way further north into the Moonsea.\n\nMaking his home just outside of Thentia, it is there he met a kind Owlin orphan named Aurora living nearby in the woods. Living a solitary life, he discovered her wounded and desperately trying to escape a pack of men attempting to capture and sell her.\n\nHe fought them off with his trident and claws and protected her until they left. After that they quickly became close friends.\n\nHe learned of her background as a paladin, trained by her father who was killed by a troll in some area north of The Sword Coast. She was never given details of his death, only a message sent to her by suspicious with golden eyes.\n\nNawe Ironshell in turn explained his profound shame for having a smooth shell and Aurora sought to change that.\n\nThrough the years, Aurora began carving beautiful images of nature and animals they discovered in their adventures. Eventually his shell had become a beautiful mural of the beauty in the world.\n\nAs they got older, they decided to venture away from Moonsea to the west, where Nawe Ironshell was born and where Aurora's father was killed.\n\nThey crossed over Anauroch, through the High Forest and past the Grandfather tree, finally settling along the River Dessarin just outside Waterdeep.\n\nFor many more years they inquired about Aurora's father to see if anyone could give her any information about his death or even the location of grave (if there was one).\n\nOne evening, Aurora was gliding through the moonlight when she noticed an odd man with golden eyes traveling to the north. She quickly told Nawe Ironshell about it and they followed him up into a dark dangerous place they had not been to: The Mere of Dead Men.\n\nAlthough spry for his age, Aurora was driven by her curiosity and she flew off ahead of Nawe Ironshell in the dark.\n\nNawe Ironshell did his best to keep up, but lost Aurora in the hazy, murky, dark waters of the Mere.\n\nHe still has not found any sign of Aurora in the Mere and fears she has been slain, just as her father.\n\nHe has defended himself against giant leeches, been zapped by will'o wisps and has befriended some of the local bullywugs. Though he tends to keep to himself most of the time.\n\nHe knows these lands well and yet he still feels lost.\n\nNawe Ironshell now lives in the Mere and continues to search regularly through the swampy waters hoping to find the only true friend he ever had.",
  treasure: []
};

export const SAMPLE_NOTES = {text: "Progress toward a benefit: +1", drawing: null};
