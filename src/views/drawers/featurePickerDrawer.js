import {FEATURE_RESULT_LIMIT, FEATURE_SOURCE_TAG, OWN_FEATURE_LABEL} from "../../data/constants.js";
import {state} from "../../store/state.js";
import {addFeature, addOwnFeature} from "../../store/character.js";
import {searchFeatures, defaultFeatureScope} from "../../rules/features.js";
import {characterClass, srdClassId} from "../../rules/classes.js";
import {makeField} from "../../ui/field.js";
import {el} from "../dom.js";
import {actionButton, editableField, pickButton} from "../controls.js";
import {openDrawer, closeDrawer} from "./drawer.js";

const filters = {query: "", scope: "classes"};

function choose(onAdd){
  onAdd();
  closeDrawer();
}

function showOwnForm(){
  const body = openDrawer("Write your own");
  const typed = {name: filters.query.trim(), text: ""};
  const actions = el("div", "drawer-actions");
  actions.append(actionButton("Back to the list", {}, showPicker), actionButton("Add it", {tone: "blood"}, () => {
    if(typed.name) choose(() => addOwnFeature(typed.name, typed.text));
  }));
  body.append(
    editableField("text", typed.name, name => { typed.name = name; }, "Feature name"), el("span", "stat-label", "Feature name"),
    editableField("paragraph", typed.text, text => { typed.text = text; }, "What it does"), el("span", "stat-label", "What it does"),
    actions);
}

function paintResults(results){
  results.innerHTML = "";
  const found = searchFeatures(state.character, filters);
  found.slice(0, FEATURE_RESULT_LIMIT).forEach(({feature, origin}) =>
    results.appendChild(pickButton(feature.name, `${origin} · ${FEATURE_SOURCE_TAG[feature.source] || OWN_FEATURE_LABEL}`, () => choose(() => addFeature(feature.id)))));
  if(found.length > FEATURE_RESULT_LIMIT) results.appendChild(el("p", "search-note", `Showing ${FEATURE_RESULT_LIMIT} of ${found.length}; keep typing to narrow it down.`));
  results.appendChild(pickButton("Write your own…", "A feat, a magic item's power, or anything from another book.", showOwnForm));
}

function showPicker(){
  const body = openDrawer("Add a feature");
  const input = el("input");
  input.type = "search";
  input.placeholder = "Search features";
  input.value = filters.query;
  const results = el("div", "pick-list");
  input.addEventListener("input", () => {
    filters.query = input.value;
    paintResults(results);
  });
  const scopes = [srdClassId(state.character) ? ["class", characterClass(state.character)] : null, ["classes", "Every class"], ["races", "Races"]].filter(Boolean);
  const chips = el("div", "chip-row");
  scopes.forEach(([scope, label]) => chips.appendChild(actionButton(label, {chosen: filters.scope === scope}, () => {
    filters.scope = scope;
    showPicker();
  })));
  body.append(makeField(input), chips, results);
  paintResults(results);
}

export function openFeaturePicker(){
  filters.query = "";
  filters.scope = defaultFeatureScope(state.character);
  showPicker();
}
