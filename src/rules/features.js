import {FEATURES} from "../data/features.js";

const resolved = entry => entry.id in FEATURES ? {id: entry.id, ...FEATURES[entry.id], ...entry} : entry;
const isWhole = feature => typeof feature.name === "string";

export const hasFeatureList = character => Array.isArray(character.features);

export const featuresOf = character => character.features.map(resolved).filter(isWhole);

const asPointer = feature => feature.id in FEATURES ? {id: feature.id} : feature;

export const upgradedFromV1 = character => ({...character, features: character.features.map(asPointer)});
