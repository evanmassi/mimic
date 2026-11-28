import {SPELL_SOURCES} from "../data/spellSources.js";
import {levelLabel} from "../rules/format.js";
import {el} from "./dom.js";
import {renderText, textHeading} from "./richText.js";

export function spellTag(spell){
  const source = SPELL_SOURCES[spell.source];
  const tag = el("span", "spell-tag", source.tag);
  tag.dataset.official = source.isOfficial ? "on" : "off";
  return tag;
}

export const spellSummary = spell => [levelLabel(spell.level), spell.school,
  spell.isConcentration && "concentration", spell.isRitual && "ritual"].filter(Boolean).join(" · ");

export function renderSpellDetail(spell){
  const detail = el("article", "spell-detail");
  const title = el("div", "spell-title");
  title.append(el("b", "spell-title-name", spell.name), spellTag(spell));
  const meta = el("dl", "spell-meta");
  [["Casting time", spell.castingTime], ["Range", spell.range],
    ["Components", spell.components + (spell.material ? ` (${spell.material})` : "")],
    ["Duration", (spell.isConcentration ? "Concentration, " : "") + spell.duration]]
    .forEach(([label, value]) => meta.append(el("dt", "spell-meta-label", label), el("dd", "spell-meta-value", value)));
  detail.append(title, el("span", "spell-summary", spellSummary(spell)), meta);
  detail.append(...renderText(spell.text));
  if(!spell.text) detail.appendChild(el("p", "search-note", "The source has no text for this spell. Try another version above."));
  if(spell.higherLevel){
    detail.append(textHeading("At higher levels"), ...renderText(spell.higherLevel));
  }
  if(spell.classes.length) detail.appendChild(el("p", "text-foot", "Classes: " + spell.classes.join(", ")));
  const source = SPELL_SOURCES[spell.source];
  detail.appendChild(el("p", "text-foot", `${source.name} · ${source.publisher}`));
  return detail;
}
