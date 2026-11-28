import {APP_VERSION, BACKUP_FORMAT} from "../data/constants.js";
import {newPlay} from "./play.js";
import {hasFeatureList, upgradedFromV1} from "./features.js";

const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);

export const makeBackup = (characterId, character, play, notes, savedAt) =>
  ({app: "mimic", format: BACKUP_FORMAT, appVersion: APP_VERSION, savedAt, characterId, character, play, notes});

export const backupFileName = (character, savedAt) =>
  `${character.name.replace(/[\\/:*?"<>|]/g, "")} - Mimic backup ${savedAt.slice(0, 10)}.json`;

export function readBackup(text){
  let data;
  try{ data = JSON.parse(text); }catch(e){ return null; }
  if(!isObject(data) || data.app !== "mimic" || !(data.format >= 1 && data.format <= BACKUP_FORMAT)) return null;
  if(!isObject(data.character) || typeof data.character.name !== "string" || typeof data.character.level !== "number" ||
    !isObject(data.character.scores) || !hasFeatureList(data.character)) return null;
  const character = data.format === 1 ? upgradedFromV1(data.character) : data.character;
  return {
    savedAt: typeof data.savedAt === "string" ? data.savedAt : null,
    characterId: typeof data.characterId === "string" && data.characterId ? data.characterId : null,
    character,
    play: isObject(data.play) ? data.play : newPlay(character),
    notes: isObject(data.notes) ? data.notes : {text: "", drawing: null}
  };
}
