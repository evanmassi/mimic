export const SRD_PREPARED_SPELLS = {
  srd_cleric: {ability: "wis", perLevel: 1, min: 1},
  srd_druid: {ability: "wis", perLevel: 1, min: 1},
  srd_paladin: {ability: "cha", byLevel: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10], min: 1},
  srd_wizard: {ability: "int", perLevel: 1, min: 1}
};

export const SRD_ALWAYS_PREPARED_TAG = {srd_cleric: "Domain", srd_druid: "Circle", srd_paladin: "Oath"};

export const SRD_SPELLCASTING_ABILITY = {
  srd_bard: "cha",
  srd_cleric: "wis",
  srd_druid: "wis",
  srd_paladin: "cha",
  srd_ranger: "wis",
  srd_sorcerer: "cha",
  srd_warlock: "cha",
  srd_wizard: "int"
};
