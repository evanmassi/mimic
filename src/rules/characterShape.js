import {hasClassList} from "./classes.js";
import {hasFeatureList} from "./features.js";

export const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);

export const isCharacter = value => isObject(value) && typeof value.name === "string" && isObject(value.scores) &&
  isObject(value.race) && hasClassList(value) && hasFeatureList(value);
