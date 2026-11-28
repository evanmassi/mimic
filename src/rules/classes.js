import {MAX_CHARACTER_LEVEL} from "../data/constants.js";
import {SRD_CLASSES, SRD_SUBCLASSES} from "../data/srdClasses.js";
import {SRD_SPELLCASTING_ABILITY, SRD_PREPARED_SPELLS, SRD_ALWAYS_PREPARED_TAG} from "../data/classes.js";
import {ALWAYS_PREPARED_TAG} from "../data/constants.js";
import {raceName} from "./races.js";

const firstClass = character => character.classes[0];
const srdClassOf = entry => entry.classId ? SRD_CLASSES[entry.classId] : null;
export const tableRow = level => Math.min(Math.max(level, 1), MAX_CHARACTER_LEVEL) - 1;

export const hasClassList = character => Array.isArray(character.classes) && character.classes.length > 0;
export const characterLevel = character => character.classes.reduce((total, entry) => total + entry.level, 0);

export const srdClassId = character => firstClass(character).classId;
export const srdSubclassId = character => firstClass(character).subclassId;
export const characterClass = character => (srdClassOf(firstClass(character)) || firstClass(character)).name;
export const hitDie = character => (srdClassOf(firstClass(character)) || firstClass(character)).hitDie;

export function subclassName(character){
  const entry = firstClass(character);
  return entry.subclassId ? SRD_SUBCLASSES[entry.subclassId].name : entry.subclass;
}

export function slotTotals(character){
  const entry = firstClass(character);
  const srd = srdClassOf(entry);
  return srd ? srd.slots[tableRow(entry.level)] : entry.slots;
}

export function spellcastingAbility(character){
  const entry = firstClass(character);
  return entry.classId ? SRD_SPELLCASTING_ABILITY[entry.classId] || null : entry.spellcastingAbility;
}

export function srdSpellRules(character){
  const entry = firstClass(character);
  const srd = srdClassOf(entry);
  if(!srd) return null;
  const row = tableRow(entry.level);
  return {prepared: SRD_PREPARED_SPELLS[entry.classId] || null,
    cantripsKnown: srd.cantripsKnown ? srd.cantripsKnown[row] : null, spellsKnown: srd.spellsKnown ? srd.spellsKnown[row] : null};
}

export const alwaysPreparedTag = character => SRD_ALWAYS_PREPARED_TAG[firstClass(character).classId] || ALWAYS_PREPARED_TAG;

const gainedBy = (features, level) => features.filter(feature => feature.level <= level).map(feature => feature.id);

export function classFeatureIds(character){
  const entry = firstClass(character);
  const srd = srdClassOf(entry);
  return [...(srd ? gainedBy(srd.features, entry.level) : []),
    ...(entry.subclassId ? gainedBy(SRD_SUBCLASSES[entry.subclassId].features, entry.level) : [])];
}

export const classLine = character =>
  `${raceName(character)} ${characterClass(character)} ${characterLevel(character)}` + (subclassName(character) ? ` · ${subclassName(character)}` : "");

export const srdSubclassesOf = character =>
  Object.entries(SRD_SUBCLASSES).filter(([, subclass]) => subclass.classId === firstClass(character).classId);

const withFirstClass = (character, edit) =>
  ({...character, classes: character.classes.map((entry, at) => at === 0 ? edit(entry) : entry)});

export function withSrdClass(character, classId){
  const keepsSubclass = id => id && SRD_SUBCLASSES[id].classId === classId;
  const next = withFirstClass(character, entry => ({...entry, classId, name: null, hitDie: null, slots: null, spellcastingAbility: null,
    subclassId: keepsSubclass(entry.subclassId) ? entry.subclassId : null, subclass: keepsSubclass(entry.subclassId) ? null : entry.subclass}));
  return character.saveProficiencies.length ? next : {...next, saveProficiencies: SRD_CLASSES[classId].saves};
}

export const withOwnClass = (character, name) => withFirstClass(character, entry => ({...entry, classId: null, name, hitDie: hitDie(character),
  slots: slotTotals(character), spellcastingAbility: spellcastingAbility(character), subclassId: null, subclass: subclassName(character)}));

export const withSrdSubclass = (character, subclassId) => withFirstClass(character, entry => ({...entry, subclassId, subclass: null}));
export const withOwnSubclass = (character, name) => withFirstClass(character, entry => ({...entry, subclassId: null, subclass: name}));
export const withLevel = (character, level) => withFirstClass(character, entry => ({...entry, level}));
export const withHitDie = (character, die) => withFirstClass(character, entry => ({...entry, hitDie: die}));

export function withSlotTotal(character, level, total){
  return withFirstClass(character, entry => {
    const slots = {...entry.slots, [level]: total};
    if(!total) delete slots[level];
    return {...entry, slots};
  });
}
