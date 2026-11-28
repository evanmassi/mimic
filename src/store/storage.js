import {CHARACTER_KEY, CHARACTER_V1_KEY, PLAY_KEY, NOTES_KEY, BACKUP_KEY} from "../data/constants.js";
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

export function loadCharacter(){
  const saved = readJson(CHARACTER_KEY);
  if(saved) return saved;
  const old = readJson(CHARACTER_V1_KEY);
  return old ? upgradedFromV1(old) : null;
}
export const saveCharacter = character => writeJson(CHARACTER_KEY, character);

const countToIndexes = spent => Array.isArray(spent) ? spent : Array.from({length: spent}, (_, index) => index);

function usesToIndexes(character, id, spent){
  const feature = featuresOf(character).find(one => one.id === id);
  if(Array.isArray(spent) || !feature || !feature.tracker || feature.tracker.kind !== "uses") return spent;
  const max = formulaValue(character, feature.tracker.max);
  return Array.from({length: spent}, (_, at) => max - 1 - at);
}

export function loadPlay(character){
  const play = readJson(PLAY_KEY);
  if(!play) return null;
  return {...play,
    slotsSpent: Object.fromEntries(Object.entries(play.slotsSpent).map(([level, spent]) => [level, countToIndexes(spent)])),
    spent: Object.fromEntries(Object.entries(play.spent).map(([id, spent]) => [id, usesToIndexes(character, id, spent)]))};
}
export const savePlay = play => writeJson(PLAY_KEY, play);

export const loadNotes = () => readJson(NOTES_KEY);
export const saveNotes = notes => writeJson(NOTES_KEY, notes);

export const loadLastBackup = () => readJson(BACKUP_KEY);
export const saveLastBackup = savedAt => writeJson(BACKUP_KEY, savedAt);
