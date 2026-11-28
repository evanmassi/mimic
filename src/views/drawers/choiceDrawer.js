import {el} from "../dom.js";
import {actionButton, editableField, pickButton} from "../controls.js";
import {openDrawer} from "./drawer.js";

function openOwnForm(menu){
  const body = openDrawer(menu.title);
  let typed = menu.own.value || "";
  const actions = el("div", "drawer-actions");
  actions.append(actionButton("Back to the list", {}, () => openChoiceDrawer(menu)), actionButton("Use this", {tone: "blood"}, () => {
    if(!typed) return;
    menu.own.onUse(typed);
    menu.onDone();
  }));
  body.append(el("p", "drawer-hint", menu.own.hint), editableField("text", typed, value => { typed = value; }, menu.own.label),
    el("span", "stat-label", menu.own.label), actions);
}

export function openChoiceDrawer(menu){
  const body = openDrawer(menu.title);
  const list = el("div", "pick-list");
  menu.choices.forEach(choice => list.appendChild(pickButton(choice.name, choice.line, () => {
    menu.onChoose(choice.id);
    menu.onDone();
  }, choice.id === menu.chosenId)));
  list.appendChild(pickButton("Other…", menu.own.hint, () => openOwnForm(menu), menu.chosenId === null && Boolean(menu.own.value)));
  body.append(el("p", "drawer-hint", menu.hint), list);
}
