import {SAMPLE_CHARACTER, SAMPLE_NOTES} from "../data/sampleCharacter.js";
import {BLANK_NOTES} from "../data/blankCharacter.js";
import {COPY_SUFFIX} from "../data/constants.js";
import {isCharacter, withCharacterDefaults, withPlayDefaults} from "../rules/characterShape.js";
import {newPlay} from "../rules/play.js";
import {state, changes} from "./state.js";
import {loadRoster, saveRoster, loadCharacter, saveCharacter, loadPlay, savePlay, loadNotes, saveNotes,
  loadLastBackup, eraseCharacter, loadPortraits, savePortraits} from "./storage.js";
import {newId} from "./ids.js";


const sampleEntry = () => ({character: structuredClone(SAMPLE_CHARACTER), play: null, notes: structuredClone(SAMPLE_NOTES)});

function writeEntry(id, {character, play, notes, portraits}){
  saveCharacter(id, character);
  savePlay(id, play || newPlay(character));
  saveNotes(id, notes);
  savePortraits(id, portraits || []);
}

const NO_ROSTER = {activeId: null, ids: []};
const isReadable = id => isCharacter(loadCharacter(id));

function playableRoster(roster){
  const readable = roster.ids.filter(isReadable);
  if(readable.includes(roster.activeId)) return roster;
  if(readable.length) return {...roster, activeId: readable[0]};
  const id = newId();
  writeEntry(id, sampleEntry());
  return {activeId: id, ids: [...roster.ids, id]};
}

export function hydrate(){
  const saved = loadRoster() || NO_ROSTER;
  state.roster = playableRoster(saved);
  if(state.roster !== saved) saveRoster(state.roster);
  const id = state.roster.activeId;
  state.character = withCharacterDefaults(loadCharacter(id));
  state.play = withPlayDefaults(state.character, loadPlay(id));
  state.notes = loadNotes(id) || structuredClone(BLANK_NOTES);
  state.portraits = loadPortraits(id) || [];
  state.lastBackup = loadLastBackup(id);
  state.isBackstoryOpen = false;
  state.history = [];
  state.notice = null;
  state.tray = null;
  state.openAttack = null;
  state.isEditing = false;
}

function setRoster(roster){
  saveRoster(roster);
  hydrate();
  changes.notify();
}

export const listCharacters = () =>
  state.roster.ids.map(id => ({id, character: isReadable(id) ? withCharacterDefaults(loadCharacter(id)) : null, lastBackup: loadLastBackup(id)}));

export function switchCharacter(id){
  if(id !== state.roster.activeId) setRoster({...state.roster, activeId: id});
}

export function addCharacter(entry, keptId){
  const id = keptId || newId();
  writeEntry(id, entry);
  setRoster({activeId: id, ids: [...state.roster.ids, id]});
}

export function replaceCharacter(id, entry){
  writeEntry(id, entry);
  setRoster({...state.roster, activeId: id});
}

export function duplicateCharacter(id){
  const character = withCharacterDefaults(loadCharacter(id));
  const copyId = newId();
  writeEntry(copyId, {character: {...character, name: `${character.name}${COPY_SUFFIX}`}, play: null,
    notes: loadNotes(id) || structuredClone(BLANK_NOTES), portraits: loadPortraits(id) || []});
  const at = state.roster.ids.indexOf(id) + 1;
  setRoster({...state.roster, ids: [...state.roster.ids.slice(0, at), copyId, ...state.roster.ids.slice(at)]});
}

export function createCharacter(character){
  addCharacter({character, play: null, notes: structuredClone(BLANK_NOTES)}, null);
  state.isEditing = true;
  changes.notify();
}

export function deleteCharacter(id){
  const ids = state.roster.ids.filter(one => one !== id);
  if(!ids.length) return;
  eraseCharacter(id);
  setRoster({ids, activeId: id === state.roster.activeId ? ids[0] : state.roster.activeId});
}
