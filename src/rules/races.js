import {SRD_RACES} from "../data/srdRaces.js";

const srdRaceOf = character => character.race.raceId ? SRD_RACES[character.race.raceId] : null;

export const srdRaceId = character => character.race.raceId;
export const raceName = character => (srdRaceOf(character) || character.race).name;
export const baseSpeed = character => (srdRaceOf(character) || character.race).speed;
export const raceFeatureIds = character => srdRaceOf(character) ? srdRaceOf(character).traits : [];

export const withSrdRace = (character, raceId) => ({...character, race: {raceId, name: null, speed: null}});
export const withOwnRace = (character, name) => ({...character, race: {raceId: null, name, speed: baseSpeed(character)}});
export const withSpeed = (character, speed) => ({...character, race: {...character.race, speed}});
