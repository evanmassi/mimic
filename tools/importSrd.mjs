import fs from "node:fs";
import {fileURLToPath} from "node:url";
import {ABILITIES} from "../src/data/abilities.js";

const API = "https://api.open5e.com";
const SOURCE = "srd-2014";
const root = fileURLToPath(new URL("../", import.meta.url));
const MAX_LEVEL = 20;
const FULL_CASTER_TOP_SLOT = 9;
const RACE_STATS = ["Ability Score Increase", "Age", "Alignment", "Size", "Speed", "Languages"];
const TABLE_SUFFIX = " table";
const COLUMN_ONLY = "[Column data]";
// PITFALL: Open5e gives Timeless Body no gained_at level; the SRD grants it at druid 18.
const MISSING_LEVELS = {"srd_druid_timeless-body": 18};
const ATTRIBUTION = "This work includes material taken from the System Reference Document 5.1 (\"SRD 5.1\") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.";

async function getAll(path){
  const rows = [];
  for(let url = `${API}${path}?document__key=${SOURCE}&limit=500&format=json`; url;){
    const page = await (await fetch(url)).json();
    rows.push(...page.results);
    url = page.next;
  }
  return rows;
}

const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const withoutLeadName = text => text.trim().replace(/^\*+_?[^*_]+\._?\*+\s*/, "");
const record = (name, text) => ({name, text: text.replace(/\r\n?/g, "\n"), source: SOURCE});
const byKey = (a, b) => a[0].localeCompare(b[0]);
const abilityKey = name => ABILITIES.find(ability => ability.name === name).key;
const ordinal = text => Number.parseInt(text, 10);
function tableOf(feature){
  const rows = feature.data_for_class_table;
  const isRepeatedLater = (row, at) => rows.slice(at + 1).some(later => later.level === row.level);
  // PITFALL: Open5e labels the full casters' first 2nd-level slot row as level 4 twice; the first of a repeated level is the level before.
  return Object.fromEntries(rows.map((row, at) => [isRepeatedLater(row, at) ? row.level - 1 : row.level, row.column_value]));
}

const levelFeatures = one => one.features
  .filter(feature => feature.feature_type === "CLASS_LEVEL_FEATURE" && feature.desc.trim() !== COLUMN_ONLY);

const gainedAt = feature => feature.gained_at.length ? Math.min(...feature.gained_at.map(gain => gain.level)) : MISSING_LEVELS[feature.key];

const featuresByLevel = one => levelFeatures(one)
  .map(feature => ({id: feature.key, level: gainedAt(feature)}))
  .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));

function classFeatures(classes){
  return classes.flatMap(one => levelFeatures(one).map(feature => [feature.key, record(feature.name, feature.desc.trim())]));
}

function raceFeatures(races){
  return races.flatMap(race => {
    const tables = Object.fromEntries(race.traits.filter(trait => trait.name.endsWith(TABLE_SUFFIX))
      .map(trait => [trait.name.slice(0, -TABLE_SUFFIX.length), trait.desc.trim()]));
    return race.traits
      .filter(trait => !RACE_STATS.includes(trait.name) && !trait.name.endsWith(TABLE_SUFFIX))
      .map(trait => [`${race.key}_${slug(trait.name)}`,
        record(trait.name, [withoutLeadName(trait.desc), tables[trait.name]].filter(Boolean).join("\n\n"))]);
  });
}

function pactSlots(one){
  const counts = tableOf(one.features.find(feature => feature.key.endsWith("_spell-slots")));
  const levels = tableOf(one.features.find(feature => feature.key.endsWith("_slot-level")));
  return Array.from({length: MAX_LEVEL}, (_, at) => ({[ordinal(levels[at + 1])]: Number(counts[at + 1])}));
}

function tableSlots(one){
  const tables = one.features.filter(feature => feature.feature_type === "SPELL_SLOTS")
    .map(feature => [ordinal(feature.key.split("_slots-")[1]), tableOf(feature)]);
  return Array.from({length: MAX_LEVEL}, (_, at) => Object.fromEntries(tables
    .map(([slotLevel, table]) => [slotLevel, Number(table[at + 1] || 0)]).filter(([, count]) => count)));
}

function casting(slots, isPact){
  if(isPact) return "pact";
  const top = Math.max(0, ...Object.keys(slots[MAX_LEVEL - 1]).map(Number));
  if(!top) return null;
  return top === FULL_CASTER_TOP_SLOT ? "full" : "half";
}

function countsByLevel(one, suffix){
  const feature = one.features.find(candidate => candidate.key.endsWith(suffix));
  if(!feature) return null;
  const table = tableOf(feature);
  return Array.from({length: MAX_LEVEL}, (_, at) => Number(table[at + 1] || 0));
}

function classRecord(one){
  const isPact = one.features.some(feature => feature.key.endsWith("_slot-level"));
  const slots = isPact ? pactSlots(one) : tableSlots(one);
  return {name: one.name, hitDie: Number(one.hit_dice.slice(1)),
    saves: ABILITIES.map(ability => ability.key).filter(key => one.saving_throws.some(save => abilityKey(save.name) === key)),
    casting: casting(slots, isPact), slots, cantripsKnown: countsByLevel(one, "_cantrips-known"), spellsKnown: countsByLevel(one, "_spells-known"),
    features: featuresByLevel(one)};
}

function raceRecords(races){
  const parentOf = Object.fromEntries(races.map(race => [race.key, race]));
  const hasChildren = key => races.some(race => race.subspecies_of === key);
  const speedOf = race => {
    const trait = race.traits.find(one => one.name === "Speed");
    return trait ? Number(trait.desc.match(/\d+/)[0]) : speedOf(parentOf[race.subspecies_of]);
  };
  const nameOf = race => {
    const parent = parentOf[race.subspecies_of];
    return !parent || race.name.includes(parent.name) ? race.name : `${race.name} ${parent.name}`;
  };
  const traitIds = race => [...(race.subspecies_of ? traitIds(parentOf[race.subspecies_of]) : []),
    ...race.traits.filter(trait => !RACE_STATS.includes(trait.name) && !trait.name.endsWith(TABLE_SUFFIX)).map(trait => `${race.key}_${slug(trait.name)}`)];
  return races.filter(race => !hasChildren(race.key)).map(race => [race.key, {name: nameOf(race), speed: speedOf(race), traits: traitIds(race)}]);
}

const literal = (name, entries) =>
  `export const ${name} = {\n` + entries.sort(byKey).map(([id, value]) => `  ${JSON.stringify(id)}: ${JSON.stringify(value)}`).join(",\n") + "\n};\n";

const [classes, races] = await Promise.all([getAll("/v2/classes/"), getAll("/v2/species/")]);
const features = [...classFeatures(classes), ...raceFeatures(races)];
const repeated = features.map(([id]) => id).filter((id, at, ids) => ids.indexOf(id) !== at);
if(repeated.length) throw new Error("Repeated feature ids: " + repeated.join(", "));
const baseClasses = classes.filter(one => !one.subclass_of);
const subclasses = classes.filter(one => one.subclass_of);

fs.writeFileSync(root + "src/data/srdFeatures.js", literal("SRD_FEATURES", features));
fs.writeFileSync(root + "src/data/srdClasses.js",
  literal("SRD_CLASSES", baseClasses.map(one => [one.key, classRecord(one)])) + "\n" +
  literal("SRD_SUBCLASSES", subclasses.map(one => [one.key, {name: one.name, classId: one.subclass_of.key, features: featuresByLevel(one)}])));
fs.writeFileSync(root + "src/data/srdRaces.js", literal("SRD_RACES", raceRecords(races)));

fs.writeFileSync(root + "docs/srd-licenses.md", `# SRD sources and licenses

Mimic's classes, subclasses, races and their features come from the System Reference Document 5.1, gathered by
[Open5e](https://open5e.com) and imported with \`node tools/importSrd.mjs\`. Anything from books that isn't openly
licensed is not in the library; the few features Mimic ships for its sample character are short summaries written for
Mimic.

Mimic is not affiliated with, endorsed by, or sponsored by Wizards of the Coast.

${ATTRIBUTION}
`);

console.log(`${features.length} features, ${baseClasses.length} classes, ${subclasses.length} subclasses, ${races.length} races read`);
