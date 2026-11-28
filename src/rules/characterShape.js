import {BLANK_CHARACTER} from "../data/blankCharacter.js";
import {hasClassList} from "./classes.js";
import {newPlay} from "./play.js";
import {hasFeatureList} from "./features.js";

export const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);

export const withCharacterDefaults = character => ({...structuredClone(BLANK_CHARACTER), ...character});
export const withPlayDefaults = (character, play) => ({...newPlay(character), ...play});

export const isCharacter = value => isObject(value) && typeof value.name === "string" && isObject(value.scores) &&
  isObject(value.race) && hasClassList(value) && hasFeatureList(value);
