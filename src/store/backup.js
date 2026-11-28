import {saveLastBackup} from "./storage.js";
import {state, changes} from "./state.js";
import {addCharacter, replaceCharacter} from "./roster.js";

export const isOnRoster = backup => state.roster.ids.includes(backup.characterId);

export function restoreBackup(backup){
  const entry = {character: backup.character, play: backup.play, notes: backup.notes, portraits: backup.portraits};
  if(isOnRoster(backup)) replaceCharacter(backup.characterId, entry);
  else addCharacter(entry, backup.characterId);
}

export function markBackupSaved(savedAt){
  state.lastBackup = savedAt;
  saveLastBackup(state.roster.activeId, savedAt);
  changes.notify();
}
