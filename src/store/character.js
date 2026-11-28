import {NEW_ATTACK, ATTACK_ABILITIES} from "../data/constants.js";
import {state, changes, persistCharacter, persistPlay} from "./state.js";
import {toggled} from "../rules/lists.js";
import {hpMax} from "../rules/sheet.js";
import {spellEntry} from "../rules/spells.js";
import {characterLevel, slotTotals, withSrdClass, withOwnClass, withSrdSubclass, withOwnSubclass, withLevel, withHitDie,
  withSlotTotal} from "../rules/classes.js";
import {withSrdRace, withOwnRace, withSpeed} from "../rules/races.js";
import {withHiddenFeature, withShownFeature, withoutFeature, withFeature} from "../rules/features.js";
import {newId} from "./ids.js";

function save(next){
  state.character = next;
  persistCharacter();
  const slots = slotTotals(next);
  state.play = {...state.play,
    hp: Math.min(state.play.hp, hpMax(next, state.play)),
    hitDiceSpent: Math.min(state.play.hitDiceSpent, characterLevel(next)),
    slotsSpent: Object.fromEntries(Object.entries(state.play.slotsSpent).map(([level, spent]) => [level, spent.filter(index => index < (slots[level] || 0))]))};
  persistPlay();
}

function commit(next){
  save(next);
  changes.notify();
}

const character = () => state.character;
const spellcasting = edit => ({...character(), spellcasting: {...character().spellcasting, ...edit(character().spellcasting)}});
const editSpells = edit => commit(spellcasting(casting => ({spells: edit(casting.spells)})));
const editSpellAt = (index, edit) => editSpells(spells => spells.map((entry, at) => at === index ? edit(entry) : entry));
const editAttacks = edit => ({...character(), attacks: edit(character().attacks)});

export const setField = (field, value) => save({...character(), [field]: value});
export const setScore = (key, value) => save({...character(), scores: {...character().scores, [key]: value}});
export const setCoin = (coin, value) => save({...character(), coins: {...character().coins, [coin]: value}});
export const setAppearance = (key, value) => save({...character(), appearance: {...character().appearance, [key]: value}});
export const setPersonality = (key, value) => save({...character(), personality: {...character().personality, [key]: value}});
export const setAttack = (index, field, value) =>
  save(editAttacks(attacks => attacks.map((attack, at) => at === index ? {...attack, [field]: value} : attack)));

export const setMaxHp = value => commit({...character(), maxHp: value});

export const setLevel = level => save(withLevel(character(), level));
export const setHitDie = die => save(withHitDie(character(), die));
export const setSpeed = speed => save(withSpeed(character(), speed));
export const setSlotTotal = (level, total) => save(withSlotTotal(character(), level, total));

export const chooseClass = classId => commit(withSrdClass(character(), classId));
export const useOwnClass = name => commit(withOwnClass(character(), name));
export const chooseSubclass = subclassId => commit(withSrdSubclass(character(), subclassId));
export const useOwnSubclass = name => commit(withOwnSubclass(character(), name));
export const chooseRace = raceId => commit(withSrdRace(character(), raceId));
export const useOwnRace = name => commit(withOwnRace(character(), name));

export const hideFeature = id => commit(withHiddenFeature(character(), id));
export const showFeature = id => commit(withShownFeature(character(), id));
export const removeFeature = id => commit(withoutFeature(character(), id));
export const addFeature = id => commit(withFeature(character(), {id}));
export const addOwnFeature = (name, text) =>
  commit(withFeature(character(), {id: "custom_" + newId(), name, text, summary: null, tracker: null, effects: null, source: null}));

export const toggleSaveProficiency = key =>
  commit({...character(), saveProficiencies: toggled(character().saveProficiencies, key)});
export const toggleSkillProficiency = id =>
  commit({...character(), skillProficiencies: toggled(character().skillProficiencies, id)});

const nextAbility = ability => ATTACK_ABILITIES[(ATTACK_ABILITIES.indexOf(ability) + 1) % ATTACK_ABILITIES.length];
export const cycleAttackAbility = index => commit(editAttacks(attacks => attacks.map((attack, at) =>
  at === index ? {...attack, ability: nextAbility(attack.ability)} : attack)));
export const addAttack = () => commit(editAttacks(attacks => attacks.concat({...NEW_ATTACK})));
export const removeAttack = index => commit(editAttacks(attacks => attacks.filter((attack, at) => at !== index)));

export const addSpell = spell => editSpells(spells => spells.concat(spellEntry(spell)));
export const removeSpell = index => editSpells(spells => spells.filter((entry, at) => at !== index));
export const replaceSpell = (index, spell) => editSpellAt(index, () => spellEntry(spell));
export const pinSpellVersion = (index, spell) => editSpellAt(index, entry => ({...entry, id: spell.id}));
export const setSpellText = (index, text) => editSpellAt(index, entry => ({...entry, text}));
export const togglePrepared = index => editSpellAt(index, entry => ({...entry, isPrepared: !entry.isPrepared}));
export const toggleAlwaysPrepared = index => editSpellAt(index, entry => ({...entry, isAlwaysPrepared: !entry.isAlwaysPrepared}));
