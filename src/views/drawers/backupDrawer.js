import {restoreBackup, isOnRoster} from "../../store/backup.js";
import {listCharacters} from "../../store/roster.js";
import {shortDate} from "../../rules/format.js";
import {el} from "../dom.js";
import {actionButton, characterCard} from "../controls.js";
import {openDrawer, closeDrawer} from "./drawer.js";

export function openBackupDrawer(backup){
  const body = openDrawer("Load a backup");
  if(!backup){
    body.appendChild(el("p", "drawer-warn", "This file isn't a Mimic backup, so nothing was changed."));
    return;
  }
  const fromFile = characterCard(backup.character, backup.savedAt ? "backup from " + shortDate(backup.savedAt) : "backup");
  const actions = el("div", "drawer-actions");
  const load = (label, tone) => actionButton(label, {tone}, () => {
    restoreBackup(backup);
    closeDrawer();
  });
  if(!isOnRoster(backup)){
    actions.appendChild(load("Add to your characters", "ink"));
    body.append(fromFile, el("p", "backup-text", "It joins your characters. Nothing else on this phone changes."), actions);
    return;
  }
  const here = listCharacters().find(entry => entry.id === backup.characterId).character;
  const swap = el("div", "backup-swap");
  swap.append(characterCard(here, "on this phone now"), el("span", "backup-arrow", "→"), fromFile);
  actions.appendChild(load("Replace with the backup", "blood"));
  body.append(swap, el("p", "drawer-warn", "This replaces that character's sheet, session (HP, slots, conditions) and notes on this phone. It can't be undone, so save a backup of the current one first if you might want it."), actions);
}
