import {el} from "../dom.js";
import {actionButton, editableField} from "../controls.js";
import {openDrawer, closeDrawer} from "./drawer.js";

function choiceRow(name, line, isChosen, onPress){
  const pick = el("button", "pick");
  pick.type = "button";
  pick.dataset.on = isChosen ? "on" : "off";
  pick.append(el("b", "pick-name", name), el("span", "pick-effect", line));
  pick.addEventListener("click", onPress);
  return pick;
}

function openOwnForm(menu){
  const body = openDrawer(menu.title);
  let typed = menu.own.value || "";
  const actions = el("div", "drawer-actions");
  actions.append(actionButton("Back to the list", {}, () => openChoiceDrawer(menu)), actionButton("Use this", {tone: "blood"}, () => {
    if(!typed) return;
    menu.own.onUse(typed);
    closeDrawer();
  }));
  body.append(el("p", "drawer-hint", menu.own.hint), editableField("text", typed, value => { typed = value; }, menu.own.label),
    el("span", "stat-label", menu.own.label), actions);
}

export function openChoiceDrawer(menu){
  const body = openDrawer(menu.title);
  const list = el("div", "pick-list");
  menu.choices.forEach(choice => list.appendChild(choiceRow(choice.name, choice.line, choice.id === menu.chosenId, () => {
    menu.onChoose(choice.id);
    closeDrawer();
  })));
  list.appendChild(choiceRow("Other…", menu.own.hint, menu.chosenId === null && Boolean(menu.own.value), () => openOwnForm(menu)));
  body.append(el("p", "drawer-hint", menu.hint), list);
}
