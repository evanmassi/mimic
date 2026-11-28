import {APP_VERSION, BACKUP_FORMAT} from "../data/constants.js";
import {isObject, isCharacter, withCharacterDefaults, withPlayDefaults} from "./characterShape.js";

export const makeBackup = (characterId, character, play, notes, portraits, savedAt) =>
  ({app: "mimic", format: BACKUP_FORMAT, appVersion: APP_VERSION, savedAt, characterId, character, play, notes, portraits});

export const backupFileName = (character, savedAt) =>
  `${character.name.replace(/[\\/:*?"<>|]/g, "")} - Mimic backup ${savedAt.slice(0, 10)}.json`;

export function readBackup(text){
  let data;
  try{ data = JSON.parse(text); }catch(e){ return null; }
  if(!isObject(data) || data.app !== "mimic" || !(data.format >= 1 && data.format <= BACKUP_FORMAT)) return null;
  if(!isCharacter(data.character)) return null;
  const character = withCharacterDefaults(data.character);
  return {
    savedAt: typeof data.savedAt === "string" ? data.savedAt : null,
    characterId: typeof data.characterId === "string" && data.characterId ? data.characterId : null,
    character,
    play: withPlayDefaults(character, isObject(data.play) ? data.play : null),
    notes: isObject(data.notes) ? data.notes : {text: "", drawing: null},
    portraits: Array.isArray(data.portraits) ? data.portraits.filter(picture => typeof picture === "string") : []
  };
}
