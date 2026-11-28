import {SAMPLE_CHARACTER, SAMPLE_NOTES} from "../data/sampleCharacter.js";
import {newPlay} from "../rules/play.js";
import {state, changes} from "./state.js";
import {loadRoster, saveRoster, loadCharacter, saveCharacter, loadPlay, savePlay, loadNotes, saveNotes,
  loadLastBackup, saveLastBackup, eraseCharacter, loadV1Save} from "./storage.js";

// PITFALL: crypto.randomUUID exists only on https and localhost, and a phone testing over the LAN loads plain http.
const newCharacterId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, "0")).join("");

const sampleEntry = () => ({character: structuredClone(SAMPLE_CHARACTER), play: null, notes: structuredClone(SAMPLE_NOTES)});

function writeEntry(id, {character, play, notes, lastBackup}){
  const sheet = character || structuredClone(SAMPLE_CHARACTER);
  saveCharacter(id, sheet);
  savePlay(id, play || newPlay(sheet));
  saveNotes(id, notes || structuredClone(SAMPLE_NOTES));
  if(lastBackup) saveLastBackup(id, lastBackup);
}

function startRoster(){
  const id = newCharacterId();
  writeEntry(id, loadV1Save() || sampleEntry());
  const roster = {activeId: id, ids: [id]};
  saveRoster(roster);
  return roster;
}

export function hydrate(){
  state.roster = loadRoster() || startRoster();
  const id = state.roster.activeId;
  state.character = loadCharacter(id) || structuredClone(SAMPLE_CHARACTER);
  state.play = loadPlay(id, state.character) || newPlay(state.character);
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

export const addSampleCharacter = () => addCharacter(sampleEntry(), null);

export function deleteCharacter(id){
  const ids = state.roster.ids.filter(one => one !== id);
  if(!ids.length) return;
  eraseCharacter(id);
  setRoster({ids, activeId: id === state.roster.activeId ? ids[0] : state.roster.activeId});
}
