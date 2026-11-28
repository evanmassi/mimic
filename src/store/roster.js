import {SAMPLE_CHARACTER, SAMPLE_NOTES} from "../data/sampleCharacter.js";
import {BLANK_NOTES} from "../data/blankCharacter.js";
import {newPlay} from "../rules/play.js";
import {state, changes} from "./state.js";
import {loadRoster, saveRoster, loadCharacter, saveCharacter, loadPlay, savePlay, loadNotes, saveNotes,
  loadLastBackup, eraseCharacter} from "./storage.js";

// PITFALL: crypto.randomUUID exists only on https and localhost, and a phone testing over the LAN loads plain http.
const newCharacterId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, "0")).join("");

const sampleEntry = () => ({character: structuredClone(SAMPLE_CHARACTER), play: null, notes: structuredClone(SAMPLE_NOTES)});

function writeEntry(id, {character, play, notes}){
  saveCharacter(id, character);
  savePlay(id, play || newPlay(character));
  saveNotes(id, notes);
}

function startRoster(){
  const id = newCharacterId();
  writeEntry(id, sampleEntry());
  const roster = {activeId: id, ids: [id]};
  saveRoster(roster);
  return roster;
}

export function hydrate(){
  state.roster = loadRoster() || startRoster();
  const id = state.roster.activeId;
  state.character = loadCharacter(id) || structuredClone(SAMPLE_CHARACTER);
  state.play = loadPlay(id) || newPlay(state.character);
  state.notes = loadNotes(id) || structuredClone(SAMPLE_NOTES);
  state.lastBackup = loadLastBackup(id);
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
  state.roster.ids.map(id => ({id, character: loadCharacter(id), lastBackup: loadLastBackup(id)}));

export function switchCharacter(id){
  if(id !== state.roster.activeId) setRoster({...state.roster, activeId: id});
}

export function addCharacter(entry, keptId){
  const id = keptId || newCharacterId();
  writeEntry(id, entry);
  setRoster({activeId: id, ids: [...state.roster.ids, id]});
}

export function replaceCharacter(id, entry){
  writeEntry(id, entry);
  setRoster({...state.roster, activeId: id});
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
