import {CASTING_LABEL, NO_CASTING_LABEL} from "../data/constants.js";
import {SRD_CLASSES} from "../data/srdClasses.js";
import {SRD_RACES} from "../data/srdRaces.js";
import {state} from "../store/state.js";
import {setField, setLevel, setHitDie, chooseClass, useOwnClass, chooseSubclass, useOwnSubclass, chooseRace, useOwnRace} from "../store/character.js";
import {characterLevel, characterClass, subclassName, hitDie, srdClassId, srdSubclassId, srdSubclassesOf} from "../rules/classes.js";
import {raceName, srdRaceId} from "../rules/races.js";
import {el} from "./dom.js";
import {editableField} from "./controls.js";
import {openChoiceDrawer} from "./drawers/choiceDrawer.js";

const classMenu = character => ({
  title: "Class",
  hint: "Picking a class fills in your hit die and spell slots, and your saving throws if you haven't set any.",
  choices: Object.entries(SRD_CLASSES).map(([id, one]) =>
    ({id, name: one.name, line: `d${one.hitDie} hit die · ${CASTING_LABEL[one.casting] || NO_CASTING_LABEL}`})),
  chosenId: srdClassId(character),
  onChoose: chooseClass,
  own: {label: "Class name", hint: "A class from another book, or your own. You set its hit die and spell slots on the sheet.",
    value: srdClassId(character) ? null : characterClass(character), onUse: useOwnClass}
});

const subclassMenu = character => ({
  title: "Subclass",
  hint: srdSubclassesOf(character).length ? "The SRD has one subclass for each class." : "The SRD has no subclasses for this class.",
  choices: srdSubclassesOf(character).map(([id, one]) => ({id, name: one.name, line: `${characterClass(character)} subclass`})),
  chosenId: srdSubclassId(character),
  onChoose: chooseSubclass,
  own: {label: "Subclass name", hint: "A subclass from another book, or your own.",
    value: srdSubclassId(character) ? null : subclassName(character), onUse: useOwnSubclass}
});

const raceMenu = character => ({
  title: "Race",
  hint: "Picking a race fills in your speed.",
  choices: Object.entries(SRD_RACES).map(([id, one]) => ({id, name: one.name, line: `Speed ${one.speed} ft`})),
  chosenId: srdRaceId(character),
  onChoose: chooseRace,
  own: {label: "Race name", hint: "A race from another book, or your own. You set its speed on the sheet.",
    value: srdRaceId(character) ? null : raceName(character), onUse: useOwnRace}
});

function fieldBox(value, label){
  const box = el("div", "banner-field");
  box.append(value, el("span", "stat-label", label));
  return box;
}

const shown = text => el("b", "stat-value", text || "");

function chooser(name, tag, onPress){
  const button = el("button", "chooser");
  button.type = "button";
  button.append(el("b", "chooser-name", name), el("span", "chooser-tag", tag + " ▸"));
  button.addEventListener("click", onPress);
  return button;
}

function originBox(label, name, srdId, menu){
  const tag = srdId ? "SRD" : name ? "your own" : "pick";
  return fieldBox(state.isEditing ? chooser(name || "None", tag, () => openChoiceDrawer(menu)) : shown(name), label);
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
  const banner = el("section", "banner");
  if(state.isEditing) banner.appendChild(el("p", "edit-hint", "Editing your sheet. Everything recalculates when you tap the quill again."));
  banner.append(
    state.isEditing ? editableField("text", character.name, name => setField("name", name), "Character name") : el("b", "banner-name", character.name),
    el("span", "banner-caption", "Character name"));
  const fields = el("div", "banner-fields");
  fields.append(
    originBox("Class", characterClass(character), srdClassId(character), classMenu(character)),
    levelBox(character),
    originBox("Subclass", subclassName(character), srdSubclassId(character), subclassMenu(character)),
    originBox("Race", raceName(character), srdRaceId(character), raceMenu(character)),
    typedBox("background", "Background"),
    typedBox("alignment", "Alignment"),
    typedBox("playerName", "Player"),
    hitDieBox(character));
  banner.appendChild(fields);
  main.appendChild(banner);
}
