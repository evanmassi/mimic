import {srdSpellRules} from "./classes.js";
import {formulaValue} from "./sheet.js";

const isLeveled = spell => spell.level > 0;
const countsTowardLimit = spell => isLeveled(spell) && !spell.isAlwaysPrepared;

export function spellBudget(character){
  const rules = srdSpellRules(character);
  const spells = character.spellcasting.spells;
  const cantrips = rules && rules.cantripsKnown !== null ? {used: spells.filter(spell => !isLeveled(spell)).length, limit: rules.cantripsKnown} : null;
  if(rules && rules.prepared) return {mode: "prepared", cantrips,
    spells: {used: spells.filter(spell => countsTowardLimit(spell) && spell.isPrepared).length, limit: formulaValue(character, rules.prepared)}};
  if(rules && rules.spellsKnown !== null) return {mode: "known", cantrips, spells: {used: spells.filter(countsTowardLimit).length, limit: rules.spellsKnown}};
  return {mode: null, cantrips, spells: null};
}
