import {state} from "../../store/state.js";
import {listCharacters, switchCharacter, addSampleCharacter, deleteCharacter} from "../../store/roster.js";
import {shortDate} from "../../rules/format.js";
import {makeSwipeRow} from "../../ui/swipe.js";
import {el} from "../dom.js";
import {actionButton, characterCard} from "../controls.js";
import {openDrawer, closeDrawer} from "./drawer.js";

const classLine = character =>
  `${character.race} ${character.className} ${character.level}` + (character.subclass ? ` · ${character.subclass}` : "");

function rosterPick(id, character){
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
  body.append(characterCard(character, lastBackup ? "last saved " + shortDate(lastBackup) : "never backed up"),
    el("p", "drawer-warn", "This removes the sheet, the session and the notes from this phone. It can't be undone, so save a backup first if you might want it."),
    actions);
}

export function openRosterDrawer(){
  const body = openDrawer("Characters");
  const entries = listCharacters();
  const canDelete = entries.length > 1;
  const list = el("div", "roster");
  entries.forEach(entry => {
    const actions = canDelete ? [actionButton("Delete", {tone: "blood"}, () => confirmDelete(entry))] : [];
    list.appendChild(makeSwipeRow(rosterPick(entry.id, entry.character), actions, () => choose(entry.id)));
  });
  body.appendChild(list);
  if(canDelete) body.appendChild(el("p", "roster-hint", "Swipe a character left for more."));
  const create = el("div", "drawer-actions");
  create.appendChild(actionButton("New character", {}, () => {
    addSampleCharacter();
    closeDrawer();
  }));
  body.appendChild(create);
}
