import {RECHARGE_LABEL, HP_DRAG_TAP_PX} from "../data/constants.js";
import {state, openPoolTray, closeTray} from "../store/state.js";
import {toggleUse, spendPool, restorePool, toggleActive, spendSlot} from "../store/play.js";
import {formulaValue, slotDice, slotsLeft, hpMax} from "../rules/sheet.js";
import {healed, poolDrag} from "../rules/play.js";
import {featuresOf, hiddenFeaturesOf, grantedFeatureIds, featureLead, hasFullRule} from "../rules/features.js";
import {hideFeature, showFeature, removeFeature} from "../store/character.js";
import {slotTotals} from "../rules/classes.js";
import {signed} from "../rules/format.js";
import {makeToggleDots} from "../ui/dots.js";
import {makeFrame} from "../ui/frame.js";
import {spawnFx} from "../ui/fx.js";
import {el} from "./dom.js";
import {actionButton, amountRow} from "./controls.js";
import {makeScroll, rollUp} from "./scroll.js";
import {playSlotSpent} from "./hud.js";
import {openFeatureDrawer} from "./drawers/featureDrawer.js";
import {openFeaturePicker} from "./drawers/featurePickerDrawer.js";

const poolSpent = feature => state.play.spent[feature.id] || 0;

function usesTracker(feature){
  const max = formulaValue(state.character, feature.tracker.max);
  const spent = state.play.spent[feature.id] || [];
  const ready = Array.from({length: max}, (_, index) => !spent.includes(index));
  const row = el("div", "tracker");
  row.append(
    makeToggleDots(ready, index => toggleUse(feature.id, index), "holy"),
    el("span", "tracker-note", RECHARGE_LABEL[feature.tracker.recharge]));
  return row;
}

let shownPool = null;

function poolScroll(feature, left, isOpening){
  const scroll = makeScroll(feature.name, isOpening);
  const spend = (amount, isOnSelf) => {
    spawnFx("holy", scroll.tray.getBoundingClientRect(), {tone: "radiant"});
    closeTray();
    spendPool(feature, amount, isOnSelf);
  };
  const after = amount => left - Math.min(amount, left);
  const {isHealing, fixed = []} = feature.tracker;
  const max = hpMax(state.character, state.play);
  const outcomes = isHealing
    ? [{label: "Heal me", tone: "verdant", apply: amount => spend(amount, true), result: amount => "you → " + healed(state.play, Math.min(amount, left), max).hp},
      {label: "Heal ally", tone: "radiant", apply: amount => spend(amount, false), result: amount => "pool → " + after(amount)}]
    : [{label: "Spend", tone: "radiant", apply: amount => spend(amount, false), result: amount => "pool → " + after(amount)}];
  fixed.forEach(({label, cost}) => outcomes.push({label: `${label} · ${cost}`, tone: "ink", cost, isOff: cost > left,
    apply: amount => spend(amount, false), result: amount => "pool → " + after(amount)}));
  scroll.body.appendChild(amountRow(outcomes));
  if(isHealing) scroll.body.appendChild(el("span", "pool-foot", `You're at ${state.play.hp} of ${max}`));
  return scroll;
}

function poolTracker(feature){
  const max = formulaValue(state.character, feature.tracker.max);
  const left = max - poolSpent(feature);
  const isOpen = Boolean(state.tray && state.tray.kind === "pool" && state.tray.id === feature.id);
  const scroll = isOpen ? poolScroll(feature, left, shownPool !== feature.id) : null;
  const vial = el("div", "vial");
  vial.setAttribute("role", "button");
  vial.setAttribute("aria-label", `${feature.name}: ${left} of ${max} left`);
  const fill = el("span", "vial-fill");
  const text = el("b", "vial-text");
  const count = el("span", "vial-count");
  const delta = el("span", "vial-delta");
  text.append(count, delta);
  vial.append(fill, text);
  const paint = change => {
    fill.style.width = (left + change) / max * 100 + "%";
    count.textContent = `${left + change} / ${max}`;
    delta.textContent = change ? signed(change) : "";
    delta.dataset.sign = change > 0 ? "up" : "down";
  };
  paint(0);
  let startX = null, isDragging = false, change = 0;
  vial.addEventListener("pointerdown", event => {
    startX = event.clientX;
    change = 0;
    vial.setPointerCapture(event.pointerId);
    vial.dataset.dragging = "on";
  });
  vial.addEventListener("pointermove", event => {
    if(startX === null) return;
    const dx = event.clientX - startX;
    if(!isDragging && Math.abs(dx) < HP_DRAG_TAP_PX) return;
    isDragging = true;
    change = poolDrag(dx, vial.clientWidth, max, left);
    paint(change);
  });
  vial.addEventListener("pointerup", () => {
    if(startX === null) return;
    const wasDragging = isDragging;
    startX = null;
    isDragging = false;
    vial.dataset.dragging = "off";
    if(!wasDragging) isOpen ? rollUp(scroll.tray) : openPoolTray(feature.id);
    else if(change < 0){
      spawnFx("holy", vial.getBoundingClientRect(), {tone: "radiant"});
      spendPool(feature, -change, false);
    }else if(change > 0) restorePool(feature, change);
    else paint(0);
  });
  vial.addEventListener("pointercancel", () => {
    startX = null;
    isDragging = false;
    vial.dataset.dragging = "off";
    paint(0);
  });
  const pool = el("div", "pool");
  pool.appendChild(vial);
  if(scroll){
    pool.appendChild(scroll.tray);
    setTimeout(() => scroll.tray.style.setProperty("--tray-height", scroll.roll.scrollHeight + "px"));
  }
  if(isOpen) shownPool = feature.id;
  else if(shownPool === feature.id) shownPool = null;
  return pool;
}

let shownActive = null;

function toggleTracker(feature){
  const isOn = state.play.active.includes(feature.id);
  const {token, onLabel, offLabel, onNote, offNote} = feature.tracker;
  const label = isOn ? onLabel : offLabel;
  const note = isOn ? onNote : offNote;
  const flip = () => {
    if(!isOn) spawnFx("withdraw", row.getBoundingClientRect());
    toggleActive(feature.id);
  };
  const row = el("div", "tracker");
  const isSpentOut = !isOn && feature.tracker.max && (state.play.spent[feature.id] || []).length >= formulaValue(state.character, feature.tracker.max);
  if(!token){
    const button = actionButton(label, {chosen: isOn}, flip);
    button.disabled = Boolean(isSpentOut);
    row.appendChild(button);
    if(note) row.appendChild(el("span", "toggle-note", note));
    return row;
  }
  const wasOn = shownActive === null ? isOn : shownActive.includes(feature.id);
  const toggle = el("button", "toggle-token");
  toggle.type = "button";
  toggle.dataset.token = token;
  toggle.dataset.on = isOn ? "on" : "off";
  toggle.dataset.motion = isOn === wasOn ? "still" : isOn ? "close" : "open";
  toggle.setAttribute("aria-label", label);
  toggle.addEventListener("click", flip);
  const words = el("span", "toggle-words");
  words.appendChild(el("b", "toggle-label", label));
  if(note) words.appendChild(el("span", "toggle-note", note));
  row.append(toggle, words);
  return row;
}

function slotSpendTracker(feature){
  const row = el("div", "tracker");
  Object.keys(slotTotals(state.character)).forEach(level => {
    const button = actionButton(`Lv ${level} · ${slotDice(feature.tracker, Number(level))}`, {tone: "radiant"}, () => {
      spawnFx("holy", button.getBoundingClientRect(), {tone: "radiant"});
      playSlotSpent(level, spendSlot(level));
    });
    button.disabled = slotsLeft(state.character, state.play, level) === 0;
    row.appendChild(button);
  });
  return row;
}

const TRACKERS = {uses: usesTracker, pool: poolTracker, toggle: toggleTracker, slotSpend: slotSpendTracker};

function headExtras(feature, tracker){
  const kind = feature.tracker && feature.tracker.kind;
  if(kind === "uses") return [tracker];
  if(kind === "pool") return [el("span", "tracker-note", RECHARGE_LABEL[feature.tracker.recharge])];
  if(kind === "toggle"){
    const stamp = feature.tracker.stamp && state.play.active.includes(feature.id) ? [el("span", "toggle-stamp", feature.tracker.stamp)] : [];
    return [...(feature.tracker.max ? [usesTracker(feature)] : []), ...stamp];
  }
  return [];
}

function editAction(feature, isGranted){
  return isGranted ? actionButton("Hide", {}, () => hideFeature(feature.id)) : actionButton("Remove", {tone: "blood"}, () => removeFeature(feature.id));
}

function featureCard(feature, isGranted){
  const item = el("div", "feature");
  item.dataset.active = state.play.active.includes(feature.id) ? "on" : "off";
  const tracker = feature.tracker ? TRACKERS[feature.tracker.kind](feature) : null;
  const head = el("div", "feature-head");
  head.append(el("h3", "feature-name", feature.name), ...headExtras(feature, tracker));
  if(state.isEditing) head.appendChild(editAction(feature, isGranted));
  item.appendChild(head);
  if(tracker && feature.tracker.kind !== "uses") item.appendChild(tracker);
  item.appendChild(el("p", "feature-text", featureLead(feature)));
  if(hasFullRule(feature)){
    const more = el("button", "feature-more", "Read the full rule ▸");
    more.type = "button";
    more.addEventListener("click", () => openFeatureDrawer(feature));
    item.appendChild(more);
  }
  return item;
}

function editTools(){
  const tools = el("div", "feature-tools");
  const hidden = hiddenFeaturesOf(state.character);
  if(hidden.length){
    const row = el("div", "chip-row");
    hidden.forEach(feature => row.appendChild(actionButton(feature.name, {}, () => showFeature(feature.id))));
    tools.append(el("span", "stat-label", "Hidden · tap one to bring it back"), row);
  }
  tools.appendChild(actionButton("+ Add a feature", {}, openFeaturePicker));
  return tools;
}

export function renderFeatures(main){
  const box = makeFrame(el("section"), "Features & traits");
  const granted = grantedFeatureIds(state.character);
  featuresOf(state.character).forEach(feature => box.appendChild(featureCard(feature, granted.includes(feature.id))));
  if(state.isEditing) box.appendChild(editTools());
  main.appendChild(box);
  shownActive = state.play.active;
}
