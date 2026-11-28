import {state} from "../../store/state.js";
import {listCharacters, switchCharacter, deleteCharacter, duplicateCharacter} from "../../store/roster.js";
import {shortDate} from "../../rules/format.js";
import {classLine} from "../../rules/classes.js";
import {makeSwipeRow} from "../../ui/swipe.js";
import {el} from "../dom.js";
import {actionButton, characterCard, pickButton} from "../controls.js";
import {openDrawer, closeDrawer} from "./drawer.js";
import {openNewCharacterDrawer} from "./newCharacterDrawer.js";

const UNREADABLE = "Can't read this character";

function rosterPick(id, character){
  if(!character) return pickButton(UNREADABLE, "It was saved in an older or damaged format. Swipe it left to delete it.", () => {});
  const isPlaying = id === state.roster.activeId;
  const pick = el("button", "pick");
  pick.type = "button";
  pick.dataset.on = isPlaying ? "on" : "off";
  const line = el("div", "pick-line");
  line.appendChild(el("b", "pick-name", character.name));
  if(isPlaying) line.appendChild(el("span", "toggle-stamp", "Playing"));
  pick.append(line, el("span", "pick-effect", classLine(character)));
  return pick;
}

function choose(id){
  switchCharacter(id);
  closeDrawer();
}

function confirmDelete({id, character, lastBackup}){
  const body = openDrawer("Delete a character");
  const actions = el("div", "drawer-actions");
  actions.append(actionButton("Keep", {}, openRosterDrawer), actionButton("Delete for good", {tone: "blood"}, () => {
    deleteCharacter(id);
    openRosterDrawer();
  }));
  const card = character ? characterCard(character, lastBackup ? "last saved " + shortDate(lastBackup) : "never backed up") : el("p", "drawer-hint", UNREADABLE);
  body.append(card,
    el("p", "drawer-warn", "This removes the sheet, the session and the notes from this phone. It can't be undone, so save a backup first if you might want it."),
    actions);
}

function rowActions(entry, canDelete){
  const duplicate = entry.character ? actionButton("Duplicate", {icon: "copy"}, () => {
    duplicateCharacter(entry.id);
    openRosterDrawer();
  }) : null;
  const remove = canDelete ? actionButton("Delete", {icon: "trash", tone: "blood"}, () => confirmDelete(entry)) : null;
  return [duplicate, remove].filter(Boolean);
}

export function openRosterDrawer(){
  const body = openDrawer("Characters");
  const entries = listCharacters();
  const canDelete = entries.length > 1;
  const list = el("div", "pick-list roster");
  entries.forEach(entry => list.appendChild(makeSwipeRow(rosterPick(entry.id, entry.character), rowActions(entry, canDelete), () => {
    if(entry.character) choose(entry.id);
  })));
  body.append(list, el("p", "drawer-hint", "Swipe a character left to copy or delete it."));
  const create = el("div", "drawer-actions");
  create.appendChild(actionButton("New character", {}, openNewCharacterDrawer));
  body.appendChild(create);
}
