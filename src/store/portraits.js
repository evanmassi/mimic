import {MAX_PORTRAITS} from "../data/constants.js";
import {state, changes, persistPortraits} from "./state.js";

function save(portraits){
  state.portraits = portraits;
  persistPortraits();
  changes.notify();
}

export function addPortrait(picture){
  if(state.portraits.length < MAX_PORTRAITS) save([...state.portraits, picture]);
}

export const removePortrait = index => save(state.portraits.filter((_, at) => at !== index));
