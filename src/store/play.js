import {UNDO_DEPTH, HIT_GROUP_MS, DEATH_SAVE_COUNT} from "../data/constants.js";
import {state, changes, persistPlay} from "./state.js";
import {adjusted, damaged, healed, withTempHp, afterShortRest, afterLongRest, withCondition, settled} from "../rules/play.js";
import {featuresOf} from "../rules/features.js";
import {withItem} from "../rules/lists.js";
import {hpMax, slotsLeft, formulaValue, activeConditions} from "../rules/sheet.js";
import {characterLevel, slotTotals} from "../rules/classes.js";

let promptId = 0;

function concentrationNotice(before, next){
  const lost = before.hp + before.tempHp - next.hp - next.tempHp;
  const isConcentrating = activeConditions(state.character, before).some(({key}) => key === "concentrating");
  if(lost <= 0 || next.hp === 0 || !isConcentrating) return null;
  const now = Date.now();
  const pending = state.notice && state.notice.kind === "save" && now - state.notice.at < HIT_GROUP_MS ? state.notice : null;
  return {kind: "save", id: pending ? pending.id : ++promptId, damage: lost + (pending ? pending.damage : 0), at: now};
}

function settle(next){
  const {play, lost} = settled(state.character, next);
  return {play, notice: lost ? {kind: "lost", id: ++promptId, ...lost} : null};
}

function commit(next){
  const before = state.play;
  state.history = [...state.history, before].slice(-UNDO_DEPTH);
  const {play, notice} = settle(next);
  state.notice = notice || concentrationNotice(before, play);
  state.play = play;
  persistPlay();
  changes.notify();
}

// PITFALL: a quiet edit rewrites the undo snapshots too, or undoing an earlier change would quietly revert it.
function quietly(change){
  const {play, notice} = settle(change(state.play));
  state.play = play;
  state.history = state.history.map(change);
  if(notice) state.notice = notice;
  persistPlay();
  changes.notify();
}

export function undo(){
  const last = state.history[state.history.length - 1];
  if(!last) return;
  state.history = state.history.slice(0, -1);
  state.notice = null;
  state.play = last;
  persistPlay();
  changes.notify();
}

export function dismissNotice(id){
  if(!state.notice || state.notice.id !== id) return;
  state.notice = null;
  changes.notify();
}

export const loseConcentration = () => commit(withCondition(state.play, "concentrating", false));

const edit = fields => commit({...state.play, ...fields});
const currentMax = () => hpMax(state.character, state.play);

export const adjustHp = delta => commit(adjusted(state.play, delta, currentMax()));
export const takeDamage = amount => commit(damaged(state.play, amount));
export const heal = amount => commit(healed(state.play, amount, currentMax()));
export const addTempHp = amount => commit(withTempHp(state.play, amount));

export function toggleCondition(key){
  const isOn = !state.play.conditions.includes(key);
  quietly(play => withCondition(play, key, isOn));
}
function nextFreeUse(feature){
  const max = formulaValue(state.character, feature.tracker.max);
  const spent = state.play.spent[feature.id] || [];
  return Array.from({length: max}, (_, at) => max - 1 - at).find(at => !spent.includes(at));
}

export function toggleActive(id){
  const feature = featuresOf(state.character).find(one => one.id === id);
  const isOn = !state.play.active.includes(id);
  const use = isOn && feature.tracker.max ? nextFreeUse(feature) : null;
  if(use === undefined) return;
  quietly(play => ({...play, active: withItem(play.active, id, isOn),
    spent: use === null ? play.spent : {...play.spent, [id]: withItem(play.spent[id] || [], use, true)}}));
}

export function toggleInspiration(){
  const inspiration = !state.play.inspiration;
  quietly(play => ({...play, inspiration}));
}

export function setExhaustion(level){
  const next = {...state.play, exhaustion: level};
  commit({...next, hp: Math.min(next.hp, hpMax(state.character, next))});
}

const within = (value, max) => Math.min(max, Math.max(0, value));

export function setDeathSaves(kind, count){
  const step = count - state.play.deathSaves[kind];
  quietly(play => ({...play, deathSaves: {...play.deathSaves, [kind]: within(play.deathSaves[kind] + step, DEATH_SAVE_COUNT)}}));
}

export function setHitDiceSpent(count){
  const step = count - state.play.hitDiceSpent;
  quietly(play => ({...play, hitDiceSpent: within(play.hitDiceSpent + step, characterLevel(state.character))}));
}

function flipOrbQuietly(field, key, index){
  const isSpent = !(state.play[field][key] || []).includes(index);
  quietly(play => ({...play, [field]: {...play[field], [key]: withItem(play[field][key] || [], index, isSpent)}}));
}

export const toggleUse = (id, index) => flipOrbQuietly("spent", id, index);
export const toggleSlot = (level, index) => flipOrbQuietly("slotsSpent", level, index);

const spentSlots = level => state.play.slotsSpent[level] || [];

function nextSlot(level){
  const total = slotTotals(state.character)[level];
  return Array.from({length: total}, (_, at) => total - 1 - at).find(at => !spentSlots(level).includes(at));
}

export function spendSlot(level){
  if(slotsLeft(state.character, state.play, level) === 0) return null;
  const index = nextSlot(level);
  edit({slotsSpent: {...state.play.slotsSpent, [level]: spentSlots(level).concat(index)}});
  return index;
}

export function castSpell(level, concentration){
  if(level !== null && slotsLeft(state.character, state.play, level) === 0) return null;
  const index = level === null ? null : nextSlot(level);
  const spent = level === null ? state.play : {...state.play, slotsSpent: {...state.play.slotsSpent, [level]: spentSlots(level).concat(index)}};
  commit(concentration ? {...withCondition(spent, "concentrating", true), concentratingOn: concentration} : spent);
  return index;
}

export function spendPool(feature, amount, isOnSelf){
  const left = formulaValue(state.character, feature.tracker.max) - (state.play.spent[feature.id] || 0);
  const used = Math.min(amount, left);
  const next = {...state.play, spent: {...state.play.spent, [feature.id]: (state.play.spent[feature.id] || 0) + used}};
  commit(isOnSelf ? healed(next, used, currentMax()) : next);
}


export function restorePool(feature, amount){
  edit({spent: {...state.play.spent, [feature.id]: Math.max(0, (state.play.spent[feature.id] || 0) - amount)}});
}

export const shortRest = () => commit(afterShortRest(state.character, state.play));
export const longRest = () => commit(afterLongRest(state.character, state.play));
