import {MAX_SPELL_LEVEL} from "../data/constants.js";
import {state} from "../store/state.js";
import {toggleSlot} from "../store/play.js";
import {setSlotTotal} from "../store/character.js";
import {spellSaveDc, spellAttack, rollMark} from "../rules/sheet.js";
import {spellLevels} from "../rules/spells.js";
import {characterLevel, characterClass, slotTotals, srdClassId, spellcastingAbility} from "../rules/classes.js";
import {signed} from "../rules/format.js";
import {makeToggleDots} from "../ui/dots.js";
import {makeFrame} from "../ui/frame.js";
import {el} from "./dom.js";
import {statBox, actionButton, editableField, diceMark} from "./controls.js";
import {openSpellDrawer} from "./drawers/spellDrawer.js";
import {openSpellSearch} from "./drawers/spellSearchDrawer.js";

export function slotDots(level){
  const spent = state.play.slotsSpent[level] || [];
  const ready = Array.from({length: slotTotals(state.character)[level]}, (_, index) => !spent.includes(index));
  const row = makeToggleDots(ready, index => toggleSlot(level, index), "mana");
  row.style.setProperty("--shade", level);
  return row;
}

function spellButton(spell, index){
  const button = el("button", spell.isAlwaysPrepared ? "spell spell-always" : "spell", spell.name);
  button.type = "button";
  button.addEventListener("click", () => openSpellDrawer(index));
  return button;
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

export function renderSpells(main){
  const character = state.character;
  const casting = character.spellcasting;
  if(!casting) return;
  const box = makeFrame(el("section"), "Spells · tap a spell to read or swap it");
  const head = el("div", "spell-head");
  const attack = statBox("spell-stat", signed(spellAttack(character)), "Attack");
  const roll = rollMark(character, state.play, "attack");
  if(roll) attack.appendChild(diceMark(roll));
  head.append(statBox("spell-stat", (spellcastingAbility(character) || "—").toUpperCase(), "Ability"), statBox("spell-stat", spellSaveDc(character), "Save DC"), attack);
  box.appendChild(head);
  const slots = slotTotals(character);
  if(state.isEditing && srdClassId(character)) box.append(el("span", "stat-label", `Slots per level · from ${characterClass(character)} ${characterLevel(character)}`));
  else if(state.isEditing) box.append(el("span", "stat-label", "Slots per level"), slotTotalFields(slots));
  spellLevels(slots, casting.spells).forEach(level => {
    const row = el("div", "spell-level");
    row.appendChild(el("span", "spell-hex", level === 0 ? "C" : String(level)));
    if(slots[level]) row.appendChild(slotDots(level));
    const names = el("div", "spell-names");
    casting.spells.forEach((spell, index) => { if(spell.level === level) names.appendChild(spellButton(spell, index)); });
    box.append(row, names);
  });
  const add = actionButton("+ Add a spell", {}, () => openSpellSearch(null));
  add.classList.add("spells-add");
  box.appendChild(add);
  main.appendChild(box);
}
