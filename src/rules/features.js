import {SRD_FEATURES} from "../data/srdFeatures.js";
import {SRD_CLASSES, SRD_SUBCLASSES} from "../data/srdClasses.js";
import {SRD_RACES} from "../data/srdRaces.js";
import {SRD_FEATURE_EXTRAS, MIMIC_FEATURES, MIMIC_ORIGINS, MIMIC_SOURCE} from "../data/features.js";
import {classFeatureIds, srdClassId} from "./classes.js";
import {raceFeatureIds} from "./races.js";
import {textBlocks} from "./markdown.js";
import {foldedText} from "./format.js";

const NO_MECHANICS = {summary: null, tracker: null, effects: null};

const FEATURE_LIBRARY = {
  ...Object.fromEntries(Object.entries(SRD_FEATURES).map(([id, feature]) => [id, {...feature, ...NO_MECHANICS, ...SRD_FEATURE_EXTRAS[id]}])),
  ...Object.fromEntries(Object.entries(MIMIC_FEATURES).map(([id, feature]) => [id, {...feature, summary: null, source: MIMIC_SOURCE}]))
};

const ORIGINS = new Map([
  ...Object.entries(SRD_CLASSES).flatMap(([classId, one]) =>
    one.features.map(({id, level}) => [id, {kind: "class", classId, label: `${one.name} ${level}`}])),
  ...Object.values(SRD_SUBCLASSES).flatMap(one =>
    one.features.map(({id, level}) => [id, {kind: "class", classId: one.classId, label: `${one.name} ${level}`}])),
  ...Object.values(SRD_RACES).flatMap(race => race.traits.map(id => [id, {kind: "race", classId: null, label: race.name}])),
  ...Object.entries(MIMIC_ORIGINS)
]);

const resolved = entry => entry.id in FEATURE_LIBRARY ? {id: entry.id, ...FEATURE_LIBRARY[entry.id], ...entry} : entry;
const isWhole = feature => typeof feature.name === "string";

export const hasFeatureList = character => Array.isArray(character.features) && Array.isArray(character.hiddenFeatures);

export const grantedFeatureIds = character => [...classFeatureIds(character), ...raceFeatureIds(character)];

const ownEntries = character => new Map(character.features.map(entry => [entry.id, entry]));

export function featuresOf(character){
  const granted = grantedFeatureIds(character);
  const own = ownEntries(character);
  const shown = granted.filter(id => !character.hiddenFeatures.includes(id)).map(id => own.get(id) || {id});
  const extras = character.features.filter(entry => !granted.includes(entry.id));
  return [...shown, ...extras].map(resolved).filter(isWhole);
}

export function hiddenFeaturesOf(character){
  const own = ownEntries(character);
  return grantedFeatureIds(character).filter(id => character.hiddenFeatures.includes(id)).map(id => resolved(own.get(id) || {id})).filter(isWhole);
}

function firstParagraph(text){
  const [first] = textBlocks(text);
  return first && first.parts ? first.parts.map(part => part.text).join("") : text;
}

export const featureLead = feature => feature.summary || firstParagraph(feature.text);
export const hasFullRule = feature => Boolean(feature.summary) || textBlocks(feature.text).length > 1;

export const withHiddenFeature = (character, id) => ({...character, hiddenFeatures: [...character.hiddenFeatures, id]});
export const withShownFeature = (character, id) => ({...character, hiddenFeatures: character.hiddenFeatures.filter(one => one !== id)});
export const withoutFeature = (character, id) => ({...character, features: character.features.filter(entry => entry.id !== id)});

export function withFeature(character, entry){
  if(grantedFeatureIds(character).includes(entry.id)) return withShownFeature(character, entry.id);
  if(character.features.some(one => one.id === entry.id)) return character;
  return {...character, features: [...character.features, entry]};
}

export const defaultFeatureScope = character => srdClassId(character) ? "class" : "classes";

export function searchFeatures(character, {query, scope}){
  const onSheet = new Set(featuresOf(character).map(feature => feature.id));
  const inScope = origin => scope === "races" ? origin.kind === "race"
    : origin.kind === "class" && (scope === "classes" || origin.classId === srdClassId(character));
  const words = foldedText(query).split(/\s+/).filter(Boolean);
  const hasWords = text => words.every(word => foldedText(text).includes(word));
  return [...ORIGINS]
    .filter(([id, origin]) => !onSheet.has(id) && inScope(origin))
    .map(([id, origin]) => ({feature: resolved({id}), origin: origin.label}))
    .filter(({feature}) => hasWords(feature.name + " " + feature.text))
    .sort((a, b) => Number(!hasWords(a.feature.name)) - Number(!hasWords(b.feature.name)) || a.feature.name.localeCompare(b.feature.name));
}
