import {MAX_CHARACTER_LEVEL} from "../../data/constants.js";
import {SRD_CLASSES} from "../../data/srdClasses.js";
import {SRD_RACES} from "../../data/srdRaces.js";
import {createCharacter} from "../../store/roster.js";
import {newCharacter} from "../../rules/newCharacter.js";
import {characterClass, characterLevel} from "../../rules/classes.js";
import {featuresOf} from "../../rules/features.js";
import {el} from "../dom.js";
import {actionButton, editableField, chooser, choiceTag} from "../controls.js";
import {classMenu, raceMenu} from "../originMenus.js";
import {openChoiceDrawer} from "./choiceDrawer.js";
import {openDrawer, closeDrawer} from "./drawer.js";

let draft = null;

const choiceName = (choice, srdTable) => choice && (choice.id ? srdTable[choice.id].name : choice.name);
const levelWithin = level => Math.min(Math.max(level, 1), MAX_CHARACTER_LEVEL);
const isReady = () => draft.classChoice !== null && draft.raceChoice !== null;
const built = () => newCharacter({...draft, name: draft.name || "New character"});

function fieldBox(value, label){
  const box = el("div", "banner-field");
  box.append(value, el("span", "stat-label", label));
  return box;
}

function originBox(label, choice, srdTable, menu){
  const name = choiceName(choice, srdTable);
  return fieldBox(chooser(name || "Pick one", choiceTag(choice && choice.id, name), () => openChoiceDrawer(menu)), label);
}

function startingLine(){
  if(!isReady()) return "Pick a class and a race to see what you start with.";
  const character = built();
  const features = featuresOf(character).map(feature => feature.name);
  return `${characterClass(character)} ${characterLevel(character)} starts with ${character.maxHp} max HP before your CON modifier` +
    (features.length ? ` and ${features.join(", ")}.` : ".") + " Scores, skills and gear are set on the sheet, which opens ready to edit.";
}

function showDraft(){
  const body = openDrawer("New character");
  const fields = el("div", "banner-fields new-character");
  fields.append(
    fieldBox(editableField("text", draft.name, name => { draft.name = name; }, "Character name"), "Character name"),
    originBox("Class", draft.classChoice, SRD_CLASSES, classMenu({chosenId: draft.classChoice && draft.classChoice.id,
      ownName: draft.classChoice && draft.classChoice.name, onChoose: id => { draft.classChoice = {id, name: null}; },
      onUse: name => { draft.classChoice = {id: null, name}; }, onDone: showDraft})),
    fieldBox(editableField("number", draft.level, level => { draft.level = levelWithin(level); }, "Level"), "Level"),
    originBox("Race", draft.raceChoice, SRD_RACES, raceMenu({chosenId: draft.raceChoice && draft.raceChoice.id,
      ownName: draft.raceChoice && draft.raceChoice.name, onChoose: id => { draft.raceChoice = {id, name: null}; },
      onUse: name => { draft.raceChoice = {id: null, name}; }, onDone: showDraft})));
  const create = actionButton("Create", {tone: "blood"}, () => {
    createCharacter(built());
    closeDrawer();
  });
  create.disabled = !isReady();
  const actions = el("div", "drawer-actions");
  actions.append(actionButton("Cancel", {}, closeDrawer), create);
  body.append(fields, el("p", "drawer-hint", startingLine()), actions);
}

export function openNewCharacterDrawer(){
  draft = {name: "", classChoice: null, level: 1, raceChoice: null};
  showDraft();
}
