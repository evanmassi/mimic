import {ROSTER_KEY, CHARACTER_KEY, PLAY_KEY, NOTES_KEY, BACKUP_KEY, PORTRAITS_KEY} from "../data/constants.js";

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

export const loadPlay = id => readJson(keyOf(PLAY_KEY, id));
export const savePlay = (id, play) => writeJson(keyOf(PLAY_KEY, id), play);

export const loadNotes = id => readJson(keyOf(NOTES_KEY, id));
export const saveNotes = (id, notes) => writeJson(keyOf(NOTES_KEY, id), notes);

export const loadLastBackup = id => readJson(keyOf(BACKUP_KEY, id));
export const saveLastBackup = (id, savedAt) => writeJson(keyOf(BACKUP_KEY, id), savedAt);

export const loadPortraits = id => readJson(keyOf(PORTRAITS_KEY, id));
export const savePortraits = (id, portraits) => writeJson(keyOf(PORTRAITS_KEY, id), portraits);

export const eraseCharacter = id => [CHARACTER_KEY, PLAY_KEY, NOTES_KEY, BACKUP_KEY, PORTRAITS_KEY].forEach(key => removeKey(keyOf(key, id)));
