import {state} from "../../store/state.js";
import {loadSpellLibrary} from "../../store/spellLibrary.js";
import {removeSpell, pinSpellVersion, setSpellText, toggleAlwaysPrepared} from "../../store/character.js";
import {castSpell} from "../../store/play.js";
import {findSpell, spellVersions} from "../../rules/spells.js";
import {castOptions} from "../../rules/spellcasting.js";
import {spellcastingBlock} from "../../rules/sheet.js";
import {levelLabel} from "../../rules/format.js";
import {SPELL_SOURCES} from "../../data/spellSources.js";
import {makeField} from "../../ui/field.js";
import {el} from "../dom.js";
import {actionButton} from "../controls.js";
import {renderSpellDetail} from "../spellDetail.js";
import {playSlotSpent} from "../hud.js";
import {openDrawer, closeDrawer} from "./drawer.js";
import {openSpellSearch} from "./spellSearchDrawer.js";

function actions(index){
  const row = el("div", "drawer-actions");
  row.append(
    actionButton("Swap out", {}, () => openSpellSearch(index)),
    actionButton("Remove", {tone: "blood"}, () => {
      removeSpell(index);
      closeDrawer();
    }));
  return row;
}

function concentrationNote(name){
  const holding = state.play.conditions.includes("concentrating") ? state.play.concentratingOn : null;
  return holding && holding !== name
    ? `${name} needs concentration, so casting it ends ${holding} and starts Concentrating · ${name}.`
    : `${name} needs concentration, so casting it starts Concentrating · ${name}.`;
}

function castSection(entry, spell){
  const box = el("div", "spell-cast");
  const concentration = spell && spell.isConcentration ? entry.name : null;
  const cast = level => {
    const index = castSpell(level, concentration);
    if(level !== null) playSlotSpent(level, index);
    closeDrawer();
  };
  const block = spellcastingBlock(state.character, state.play);
  const row = el("div", "chip-row");
  castOptions(state.character, state.play, entry.level).forEach(({level, left}) => {
    const button = actionButton(`Lv ${level} · ${left} left`, {tone: "mana"}, () => cast(level));
    button.disabled = left === 0 || Boolean(block);
    row.appendChild(button);
  });
  if(spell && spell.isRitual){
    const ritual = actionButton("As a ritual · no slot", {}, () => cast(null));
    ritual.disabled = Boolean(block);
    row.appendChild(ritual);
  }
  if(!row.children.length) return null;
  box.append(el("span", "stat-label", "Cast it · spends a slot"), row);
  if(block) box.appendChild(el("p", "search-note", `${block.text} · ${block.source}`));
  else if(concentration) box.appendChild(el("p", "search-note", concentrationNote(entry.name)));
  return box;
}

function preparedChips(entry, index, refill){
  const row = el("div", "chip-row");
  row.appendChild(actionButton("Always prepared", {chosen: entry.isAlwaysPrepared}, () => {
    toggleAlwaysPrepared(index);
    refill();
  }));
  return row;
}

function versionRow(library, spell, index, refill){
  const versions = spellVersions(library, spell.name);
  const row = el("div", "chip-row");
  if(versions.length < 2) return row;
  versions.forEach(version => row.appendChild(actionButton(SPELL_SOURCES[version.source].tag, {chosen: version.id === spell.id}, () => {
    pinSpellVersion(index, version);
    refill();
  })));
  return row;
}

function ownText(entry, index){
  const box = el("div", "spell-own");
  const text = el("textarea");
  text.value = entry.text;
  text.placeholder = "Type the spell's text from your book";
  box.append(
    el("b", "spell-title-name", entry.name),
    el("span", "spell-summary", levelLabel(entry.level)),
    el("p", "search-note", "This spell isn't in the open reference. Its book isn't openly licensed."),
    makeField(text),
    actionButton("Save text", {}, () => setSpellText(index, text.value)));
  return box;
}

function fill(body, library, index){
  body.innerHTML = "";
  const entry = state.character.spellcasting.spells[index];
  const spell = findSpell(library, entry);
  const refill = () => fill(body, library, index);
  const cast = castSection(entry, spell);
  if(cast) body.appendChild(cast);
  body.appendChild(preparedChips(entry, index, refill));
  if(spell) body.append(versionRow(library, spell, index, refill), renderSpellDetail(spell));
  else body.appendChild(ownText(entry, index));
  body.appendChild(actions(index));
}

export function openSpellDrawer(index){
  const body = openDrawer(state.character.spellcasting.spells[index].name);
  body.appendChild(el("p", "search-note", "Opening the spellbook…"));
  loadSpellLibrary().then(library => fill(body, library, index));
}
