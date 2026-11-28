import fs from "node:fs";
import {fileURLToPath} from "node:url";

const API = "https://api.open5e.com";
const SOURCE = "srd-2014";
const root = fileURLToPath(new URL("../", import.meta.url));
const RACE_STATS = ["Ability Score Increase", "Age", "Alignment", "Size", "Speed", "Languages"];
const TABLE_SUFFIX = " table";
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

function classFeatures(classes){
  return classes.flatMap(one => one.features
    .filter(feature => feature.feature_type === "CLASS_LEVEL_FEATURE")
    .map(feature => [feature.key, record(feature.name, feature.desc.trim())]));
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

const [classes, races] = await Promise.all([getAll("/v2/classes/"), getAll("/v2/species/")]);
const entries = [...classFeatures(classes), ...raceFeatures(races)].sort(([a], [b]) => a.localeCompare(b));
const repeated = entries.map(([id]) => id).filter((id, at, ids) => ids.indexOf(id) !== at);
if(repeated.length) throw new Error("Repeated feature ids: " + repeated.join(", "));

fs.writeFileSync(root + "src/data/srdFeatures.js",
  "export const SRD_FEATURES = {\n" + entries.map(([id, feature]) => `  ${JSON.stringify(id)}: ${JSON.stringify(feature)}`).join(",\n") + "\n};\n");

fs.writeFileSync(root + "docs/feature-licenses.md", `# Feature sources and licenses

Mimic's class, subclass and race features come from the System Reference Document 5.1, gathered by
[Open5e](https://open5e.com) and imported with \`node tools/importFeatures.mjs\`. Features from books that aren't
openly licensed are not in the library; the few Mimic ships for its sample character are short summaries written for
Mimic.

Mimic is not affiliated with, endorsed by, or sponsored by Wizards of the Coast.

${ATTRIBUTION}
`);

console.log(`${entries.length} features written from ${classes.length} classes and ${races.length} races`);
