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
  }
};

export const SAMPLE_NOTES = {text: "Progress toward a benefit: +1", drawing: null};
