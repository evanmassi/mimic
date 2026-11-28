import {ROSTER_KEY, CHARACTER_KEY, PLAY_KEY, NOTES_KEY, BACKUP_KEY,
  CHARACTER_V1_KEY, PLAY_V1_KEY, NOTES_V1_KEY, BACKUP_V1_KEY} from "../data/constants.js";
import {formulaValue} from "../rules/sheet.js";
import {featuresOf, upgradedFromV1} from "../rules/features.js";

function readJson(key){
  try{
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }catch(e){ return null; }
}

function writeJson(key, value){
  try{ localStorage.setItem(key, JSON.stringify(value)); }catch(e){}
}

function removeKey(key){
  try{ localStorage.removeItem(key); }catch(e){}
}

const keyOf = (key, id) => `${key}.${id}`;

export const loadRoster = () => readJson(ROSTER_KEY);
export const saveRoster = roster => writeJson(ROSTER_KEY, roster);

export const loadCharacter = id => readJson(keyOf(CHARACTER_KEY, id));
export const saveCharacter = (id, character) => writeJson(keyOf(CHARACTER_KEY, id), character);

const countToIndexes = spent => Array.isArray(spent) ? spent : Array.from({length: spent}, (_, index) => index);

function usesToIndexes(character, id, spent){
  const feature = featuresOf(character).find(one => one.id === id);
  if(Array.isArray(spent) || !feature || !feature.tracker || feature.tracker.kind !== "uses") return spent;
  const max = formulaValue(character, feature.tracker.max);
  return Array.from({length: spent}, (_, at) => max - 1 - at);
}

export function loadPlay(id, character){
  const play = readJson(keyOf(PLAY_KEY, id));
  if(!play) return null;
  return {...play,
    slotsSpent: Object.fromEntries(Object.entries(play.slotsSpent).map(([level, spent]) => [level, countToIndexes(spent)])),
    spent: Object.fromEntries(Object.entries(play.spent).map(([feature, spent]) => [feature, usesToIndexes(character, feature, spent)]))};
}
export const savePlay = (id, play) => writeJson(keyOf(PLAY_KEY, id), play);

export const loadNotes = id => readJson(keyOf(NOTES_KEY, id));
export const saveNotes = (id, notes) => writeJson(keyOf(NOTES_KEY, id), notes);

export const loadLastBackup = id => readJson(keyOf(BACKUP_KEY, id));
export const saveLastBackup = (id, savedAt) => writeJson(keyOf(BACKUP_KEY, id), savedAt);

export const eraseCharacter = id => [CHARACTER_KEY, PLAY_KEY, NOTES_KEY, BACKUP_KEY].forEach(key => removeKey(keyOf(key, id)));

export function loadV1Save(){
  const [character, play, notes, lastBackup] = [CHARACTER_V1_KEY, PLAY_V1_KEY, NOTES_V1_KEY, BACKUP_V1_KEY].map(readJson);
  if(!character && !play && !notes) return null;
  return {character: character && upgradedFromV1(character), play, notes, lastBackup};
}
