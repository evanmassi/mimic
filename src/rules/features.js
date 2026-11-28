import {SRD_FEATURES} from "../data/srdFeatures.js";
import {SRD_FEATURE_EXTRAS, MIMIC_FEATURES, MIMIC_SOURCE} from "../data/features.js";
import {classFeatureIds} from "./classes.js";
import {raceFeatureIds} from "./races.js";

const NO_MECHANICS = {summary: null, tracker: null, effects: null};

const FEATURE_LIBRARY = {
  ...Object.fromEntries(Object.entries(SRD_FEATURES).map(([id, feature]) => [id, {...feature, ...NO_MECHANICS, ...SRD_FEATURE_EXTRAS[id]}])),
  ...Object.fromEntries(Object.entries(MIMIC_FEATURES).map(([id, feature]) => [id, {...feature, summary: null, source: MIMIC_SOURCE}]))
};

const resolved = entry => entry.id in FEATURE_LIBRARY ? {id: entry.id, ...FEATURE_LIBRARY[entry.id], ...entry} : entry;
const isWhole = feature => typeof feature.name === "string";

export const hasFeatureList = character => Array.isArray(character.features) && Array.isArray(character.hiddenFeatures);

export function featuresOf(character){
  const granted = [...classFeatureIds(character), ...raceFeatureIds(character)];
  const ownEntry = new Map(character.features.map(entry => [entry.id, entry]));
  const shown = granted.filter(id => !character.hiddenFeatures.includes(id)).map(id => ownEntry.get(id) || {id});
  const extras = character.features.filter(entry => !granted.includes(entry.id));
  return [...shown, ...extras].map(resolved).filter(isWhole);
}
