import {state} from "../store/state.js";
import {setField, setLevel, setHitDie, chooseClass, useOwnClass, chooseSubclass, useOwnSubclass, chooseRace, useOwnRace} from "../store/character.js";
import {characterLevel, characterClass, subclassName, hitDie, srdClassId, srdSubclassId, srdSubclassesOf} from "../rules/classes.js";
import {raceName, srdRaceId} from "../rules/races.js";
import {el} from "./dom.js";
import {editableField, chooser, choiceTag} from "./controls.js";
import {classMenu, subclassMenu, raceMenu} from "./originMenus.js";
import {openChoiceDrawer} from "./drawers/choiceDrawer.js";
import {closeDrawer} from "./drawers/drawer.js";

const ownName = (srdId, name) => srdId ? null : name;

const menus = character => ({
  Class: classMenu({chosenId: srdClassId(character), ownName: ownName(srdClassId(character), characterClass(character)),
    onChoose: chooseClass, onUse: useOwnClass, onDone: closeDrawer}),
  Subclass: subclassMenu({className: characterClass(character), subclasses: srdSubclassesOf(character), chosenId: srdSubclassId(character),
    ownName: ownName(srdSubclassId(character), subclassName(character)), onChoose: chooseSubclass, onUse: useOwnSubclass, onDone: closeDrawer}),
  Race: raceMenu({chosenId: srdRaceId(character), ownName: ownName(srdRaceId(character), raceName(character)),
    onChoose: chooseRace, onUse: useOwnRace, onDone: closeDrawer})
});

function fieldBox(value, label){
  const box = el("div", "banner-field");
  box.append(value, el("span", "stat-label", label));
  return box;
}

const shown = text => el("b", "stat-value", text || "");

function originBox(label, name, srdId, menu){
  return fieldBox(state.isEditing ? chooser(name || "None", choiceTag(srdId, name), () => openChoiceDrawer(menu)) : shown(name), label);
}

function typedBox(field, label){
  const value = state.character[field];
  return fieldBox(state.isEditing ? editableField("text", value, next => setField(field, next), label) : shown(value), label);
}

function levelBox(character){
  const level = characterLevel(character);
  return fieldBox(state.isEditing ? editableField("number", level, setLevel, "Level") : shown(String(level)), "Level");
}

function hitDieBox(character){
  const die = hitDie(character);
  if(!state.isEditing) return fieldBox(shown("d" + die), "Hit die");
  if(srdClassId(character)) return fieldBox(shown("d" + die), `Hit die · from ${characterClass(character)}`);
  return fieldBox(editableField("number", die, setHitDie, "Hit die (d…)"), "Hit die (d…)");
}

export function renderIdentity(main){
  const character = state.character;
  const menu = menus(character);
  const banner = el("section", "banner");
  if(state.isEditing) banner.appendChild(el("p", "edit-hint", "Editing your sheet. Everything recalculates when you tap the quill again."));
  banner.append(
    state.isEditing ? editableField("text", character.name, name => setField("name", name), "Character name") : el("b", "banner-name", character.name),
    el("span", "banner-caption", "Character name"));
  const fields = el("div", "banner-fields");
  fields.append(
    originBox("Class", characterClass(character), srdClassId(character), menu.Class),
    levelBox(character),
    originBox("Subclass", subclassName(character), srdSubclassId(character), menu.Subclass),
    originBox("Race", raceName(character), srdRaceId(character), menu.Race),
    typedBox("background", "Background"),
    typedBox("alignment", "Alignment"),
    typedBox("playerName", "Player"),
    hitDieBox(character));
  banner.appendChild(fields);
  main.appendChild(banner);
}
