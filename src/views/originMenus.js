import {CASTING_LABEL, NO_CASTING_LABEL} from "../data/constants.js";
import {SRD_CLASSES} from "../data/srdClasses.js";
import {SRD_RACES} from "../data/srdRaces.js";

export const classMenu = ({chosenId, ownName, onChoose, onUse, onDone}) => ({
  title: "Class",
  hint: "Picking a class fills in your hit die and spell slots, and your saving throws if you haven't set any.",
  choices: Object.entries(SRD_CLASSES).map(([id, one]) =>
    ({id, name: one.name, line: `d${one.hitDie} hit die · ${CASTING_LABEL[one.casting] || NO_CASTING_LABEL}`})),
  chosenId, onChoose, onDone,
  own: {label: "Class name", hint: "A class from another book, or your own. You set its hit die and spell slots on the sheet.",
    value: ownName, onUse}
});

export const subclassMenu = ({className, subclasses, chosenId, ownName, onChoose, onUse, onDone}) => ({
  title: "Subclass",
  hint: subclasses.length ? "The SRD has one subclass for each class." : "The SRD has no subclasses for this class.",
  choices: subclasses.map(([id, one]) => ({id, name: one.name, line: `${className} subclass`})),
  chosenId, onChoose, onDone,
  own: {label: "Subclass name", hint: "A subclass from another book, or your own.", value: ownName, onUse}
});

export const raceMenu = ({chosenId, ownName, onChoose, onUse, onDone}) => ({
  title: "Race",
  hint: "Picking a race fills in your speed.",
  choices: Object.entries(SRD_RACES).map(([id, one]) => ({id, name: one.name, line: `Speed ${one.speed} ft`})),
  chosenId, onChoose, onDone,
  own: {label: "Race name", hint: "A race from another book, or your own. You set its speed on the sheet.", value: ownName, onUse}
});
