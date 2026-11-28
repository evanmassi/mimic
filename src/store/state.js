import {saveCharacter, savePlay, saveNotes, savePortraits} from "./storage.js";

export const state = {roster: null, character: null, play: null, notes: null, portraits: [], isEditing: false, openAttack: null,
  tray: null, history: [], notice: null, lastBackup: null, isBackupOpen: false, isBackstoryOpen: false};

function channel(){
  const listeners = new Set();
  return {
    subscribe: fn => { listeners.add(fn); },
    notify: detail => listeners.forEach(fn => fn(detail))
  };
}

export const changes = channel();

export function toggleEditing(){
  state.isEditing = !state.isEditing;
  changes.notify();
}

export function toggleBackstoryOpen(){
  state.isBackstoryOpen = !state.isBackstoryOpen;
  changes.notify();
}

export function toggleBackupOpen(){
  state.isBackupOpen = !state.isBackupOpen;
  changes.notify();
}

export function setOpenAttack(index){
  state.openAttack = index;
  changes.notify();
}

export function openConditionTray(rule){
  state.tray = {kind: "conditions", rule};
  changes.notify();
}

export function openPoolTray(id){
  state.tray = {kind: "pool", id};
  changes.notify();
}

export function openHpTray(){
  state.tray = {kind: "hp"};
  changes.notify();
}

export function closeTray(){
  state.tray = null;
  changes.notify();
}

export function persistCharacter(){ saveCharacter(state.roster.activeId, state.character); }
export function persistPlay(){ savePlay(state.roster.activeId, state.play); }
export function persistNotes(){ saveNotes(state.roster.activeId, state.notes); }
export function persistPortraits(){ savePortraits(state.roster.activeId, state.portraits); }
