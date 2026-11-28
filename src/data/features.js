export const MIMIC_SOURCE = "mimic";

export const SRD_FEATURE_EXTRAS = {
  "srd_paladin_divine-smite": {
    summary: "On a melee hit, spend a spell slot for radiant damage. +1d8 against undead or fiends.",
    tracker: {kind: "slotSpend", die: "d8", baseDice: 2, maxDice: 5}},
  "srd_paladin_lay-on-hands": {
    summary: "Restore hit points from the pool by touch. 5 points cures one disease or poison.",
    tracker: {kind: "pool", max: {perLevel: 5}, recharge: "long", isHealing: true, fixed: [{label: "Cure", cost: 5}]}},
  "srd_paladin_divine-sense": {
    summary: "Until the end of your next turn, know the location of any celestial, fiend or undead within 60 ft not behind total cover.",
    tracker: {kind: "uses", max: {base: 1, ability: "cha"}, recharge: "long"}},
  "srd_paladin_extra-attack": {
    summary: "Attack twice when you take the Attack action.",
    effects: {attacks: 2}},
  "srd_paladin_aura-of-protection": {
    summary: "You and friendly creatures within 10 ft add your CHA modifier to saving throws while you're conscious.",
    effects: {saveBonus: {label: "Aura", amount: {ability: "cha", min: 1}}, whileConscious: true}},
  "srd_paladin_aura-of-courage": {summary: "You and friendly creatures within 10 ft can't be frightened."},
  "srd_paladin_divine-health": {summary: "Immune to disease."},
  "srd_oath-of-devotion_channel-divinity": {tracker: {kind: "uses", max: {base: 1}, recharge: "short"}},
  "srd_barbarian_rage": {
    summary: "Bonus action, 1 minute, not in heavy armor: advantage on STR checks and saves, extra melee damage, resistance to bludgeoning, piercing and slashing. Unlimited at 20th level.",
    tracker: {kind: "uses", max: {byLevel: [2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 6]}, recharge: "long"}},
  "srd_bard_bardic-inspiration": {tracker: {kind: "uses", max: {ability: "cha", min: 1}, recharge: "long"}},
  "srd_cleric_channel-divinity": {
    tracker: {kind: "uses", max: {byLevel: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3]}, recharge: "short"}},
  "srd_druid_wild-shape": {tracker: {kind: "uses", max: {base: 2}, recharge: "short"}},
  "srd_fighter_second-wind": {tracker: {kind: "uses", max: {base: 1}, recharge: "short"}},
  "srd_fighter_action-surge": {
    tracker: {kind: "uses", max: {byLevel: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2]}, recharge: "short"}},
  "srd_monk_ki": {tracker: {kind: "pool", max: {perLevel: 1}, recharge: "short", isHealing: false, fixed: []}},
  "srd_sorcerer_font-of-magic": {tracker: {kind: "pool", max: {perLevel: 1}, recharge: "long", isHealing: false, fixed: []}},
  "srd_wizard_arcane-recovery": {tracker: {kind: "uses", max: {base: 1}, recharge: "long"}}
};

export const MIMIC_ORIGINS = {
  "mimic_tortle_shell-defense": {kind: "race", classId: null, label: "Tortle"},
  "mimic_tortle_hold-breath": {kind: "race", classId: null, label: "Tortle"},
  "mimic_oath-of-the-ancients_channel-divinity": {kind: "class", classId: "srd_paladin", label: "Oath of the Ancients 3"},
  "mimic_oath-of-the-ancients_aura-of-warding": {kind: "class", classId: "srd_paladin", label: "Oath of the Ancients 7"}
};

export const MIMIC_FEATURES = {
  "mimic_tortle_shell-defense": {name: "Shell Defense",
    text: "Action: withdraw into your shell. +4 AC and advantage on STR and CON saves. You are prone, speed 0, disadvantage on DEX saves, no reactions. Bonus action to emerge.",
    tracker: {kind: "toggle", token: "shell", stamp: "Withdrawn", onLabel: "Emerge", offLabel: "Withdraw",
      onNote: "Bonus action · back on your feet", offNote: "Action · +4 AC, but prone and speed 0",
      effects: {acBonus: 4, speedOverride: 0, conditions: ["prone"],
      rolls: {saves: {str: "adv", con: "adv", dex: "dis"}}}},
    effects: null},
  "mimic_tortle_hold-breath": {name: "Hold Breath", text: "Hold your breath for up to 1 hour.", tracker: null, effects: null},
  "mimic_oath-of-the-ancients_channel-divinity": {name: "Channel Divinity",
    text: "Nature's Wrath or Turn the Faithless.",
    tracker: {kind: "uses", max: {base: 1}, recharge: "short"},
    effects: null},
  "mimic_oath-of-the-ancients_aura-of-warding": {name: "Aura of Warding",
    text: "You and friendly creatures within 10 ft have resistance to damage from spells.", tracker: null, effects: null}
};
