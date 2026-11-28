import {BLANK_CHARACTER} from "../data/blankCharacter.js";
import {withSrdClass, withOwnClass, withLevel, spellcastingAbility} from "./classes.js";
import {withSrdRace, withOwnRace} from "./races.js";
import {startingMaxHp} from "./sheet.js";

const withClassChoice = (character, choice) => choice.id ? withSrdClass(character, choice.id) : withOwnClass(character, choice.name);
const withRaceChoice = (character, choice) => choice.id ? withSrdRace(character, choice.id) : withOwnRace(character, choice.name);

export function newCharacter({name, classChoice, level, raceChoice}){
  const built = withLevel(withRaceChoice(withClassChoice({...structuredClone(BLANK_CHARACTER), name}, classChoice), raceChoice), level);
  return {...built, maxHp: startingMaxHp(built), spellcasting: spellcastingAbility(built) ? {spells: []} : null};
}
