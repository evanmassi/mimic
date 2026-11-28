import {MAX_SPELL_LEVEL} from "../data/constants.js";
import {state} from "../store/state.js";
import {toggleSlot} from "../store/play.js";
import {setSlotTotal, togglePrepared} from "../store/character.js";
import {spellSaveDc, spellAttack, rollMark} from "../rules/sheet.js";
import {spellLevels} from "../rules/spells.js";
import {spellBudget} from "../rules/spellcasting.js";
import {characterLevel, characterClass, slotTotals, srdClassId, spellcastingAbility, alwaysPreparedTag} from "../rules/classes.js";
import {signed, levelLabel} from "../rules/format.js";
import {makeToggleDots} from "../ui/dots.js";
import {makeFrame} from "../ui/frame.js";
import {el} from "./dom.js";
import {statBox, actionButton, editableField, diceMark} from "./controls.js";
import {openSpellDrawer} from "./drawers/spellDrawer.js";
import {openSpellSearch} from "./drawers/spellSearchDrawer.js";

const CANTRIP_HEADING = "Cantrips";

export function slotDots(level){
  const spent = state.play.slotsSpent[level] || [];
  const ready = Array.from({length: slotTotals(state.character)[level]}, (_, index) => !spent.includes(index));
  const row = makeToggleDots(ready, index => toggleSlot(level, index), "mana");
  row.style.setProperty("--shade", level);
  return row;
}

function slotTotalFields(slots){
  const levels = Object.keys(slots).map(Number);
  const next = Math.min(MAX_SPELL_LEVEL, Math.max(0, ...levels) + 1);
  const row = el("div", "slot-totals");
  [...new Set(levels.concat(next))].forEach(level => {
    const box = el("label", "slot-total");
    box.append(el("span", "spell-hex", String(level)),
      editableField("number", slots[level] || 0, total => setSlotTotal(level, Math.max(0, total)), `Level ${level} slots`));
    row.appendChild(box);
  });
  return row;
}

function countLine(label, {used, limit}){
  const count = el("span", "spell-count", `${label} ${used} of ${limit}`);
  count.dataset.over = used > limit ? "on" : "off";
  return count;
}

function budgetRow(budget){
  const row = el("div", "spell-budget");
  if(budget.spells) row.appendChild(countLine(budget.mode === "prepared" ? "Prepared" : "Known", budget.spells));
  if(budget.cantrips) row.appendChild(countLine("Cantrips", budget.cantrips));
  if(budget.mode === "prepared") row.appendChild(el("span", "spell-legend", "● prepared  ○ not today"));
  return row;
}

function levelHeading(level, slots){
  const row = el("div", "spell-level");
  row.append(el("span", "spell-hex", level === 0 ? "C" : String(level)), el("span", "spell-level-name", level === 0 ? CANTRIP_HEADING : levelLabel(level)));
  if(slots[level]) row.appendChild(slotDots(level));
  return row;
}

function preparedBubble(spell, index){
  const bubble = el("button", "spell-bubble");
  bubble.type = "button";
  bubble.dataset.on = spell.isAlwaysPrepared || spell.isPrepared ? "on" : "off";
  bubble.dataset.always = spell.isAlwaysPrepared ? "on" : "off";
  bubble.disabled = spell.isAlwaysPrepared;
  bubble.setAttribute("aria-label", spell.isAlwaysPrepared ? `${spell.name} is always prepared` : `Prepare ${spell.name}`);
  bubble.addEventListener("click", () => togglePrepared(index));
  return bubble;
}

function spellRow(spell, index, hasBubbles){
  const row = el("div", "spell-row");
  const isReady = spell.isAlwaysPrepared || spell.isPrepared || !hasBubbles || spell.level === 0;
  if(hasBubbles && spell.level > 0) row.appendChild(preparedBubble(spell, index));
  const name = el("button", "spell", spell.name);
  name.type = "button";
  name.dataset.ready = isReady ? "on" : "off";
  name.addEventListener("click", () => openSpellDrawer(index));
  row.appendChild(name);
  if(spell.isAlwaysPrepared) row.appendChild(el("span", "spell-always", alwaysPreparedTag(state.character)));
  return row;
}

export function renderSpells(main){
  const character = state.character;
  const casting = character.spellcasting;
  if(!casting) return;
  const budget = spellBudget(character);
  const hasBubbles = budget.mode === "prepared";
  const box = makeFrame(el("section"), hasBubbles ? "Spells · tap a name to read it, the bubble to prepare it" : "Spells · tap a spell to read or swap it");
  const head = el("div", "spell-head");
  const attack = statBox("spell-stat", signed(spellAttack(character)), "Attack");
  const roll = rollMark(character, state.play, "attack");
  if(roll) attack.appendChild(diceMark(roll));
  head.append(statBox("spell-stat", (spellcastingAbility(character) || "—").toUpperCase(), "Ability"), statBox("spell-stat", spellSaveDc(character), "Save DC"), attack);
  box.append(head, budgetRow(budget));
  const slots = slotTotals(character);
  if(state.isEditing && srdClassId(character)) box.append(el("span", "stat-label", `Slots per level · from ${characterClass(character)} ${characterLevel(character)}`));
  else if(state.isEditing) box.append(el("span", "stat-label", "Slots per level"), slotTotalFields(slots));
  spellLevels(slots, casting.spells).forEach(level => {
    box.appendChild(levelHeading(level, slots));
    casting.spells.forEach((spell, index) => { if(spell.level === level) box.appendChild(spellRow(spell, index, hasBubbles)); });
  });
  const add = actionButton("+ Add a spell", {}, () => openSpellSearch(null));
  add.classList.add("spells-add");
  box.appendChild(add);
  main.appendChild(box);
}
