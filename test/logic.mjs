import {installDom, installStorage} from "./dom.mjs";
import {section, check, equal, report} from "./checks.mjs";

installDom();
installStorage();

const {SKILLS} = await import("../src/data/abilities.js");
const {SAMPLE_CHARACTER} = await import("../src/data/sampleCharacter.js");
const {ROSTER_KEY, CHARACTER_KEY, PLAY_KEY, NOTES_KEY, BACKUP_KEY, PORTRAITS_KEY} = await import("../src/data/constants.js");
const {SRD_FEATURES} = await import("../src/data/srdFeatures.js");
const {SRD_FEATURE_EXTRAS, MIMIC_FEATURES} = await import("../src/data/features.js");
const featureRules = await import("../src/rules/features.js");
const {featuresOf} = featureRules;
const sheet = await import("../src/rules/sheet.js");
const classes = await import("../src/rules/classes.js");
const races = await import("../src/rules/races.js");
const {SRD_CLASSES} = await import("../src/data/srdClasses.js");
const {SRD_RACES} = await import("../src/data/srdRaces.js");
const play = await import("../src/rules/play.js");
const {signed} = await import("../src/rules/format.js");
const {state} = await import("../src/store/state.js");
const roster = await import("../src/store/roster.js");
const {hydrate} = roster;
const playStore = await import("../src/store/play.js");
const characterStore = await import("../src/store/character.js");
const spellRules = await import("../src/rules/spells.js");
const {textBlocks} = await import("../src/rules/markdown.js");
const {levelLabel} = await import("../src/rules/format.js");
const {SPELL_SOURCES} = await import("../src/data/spellSources.js");
const backupRules = await import("../src/rules/backup.js");
const backupStore = await import("../src/store/backup.js");
const portraitStore = await import("../src/store/portraits.js");
const notesStore = await import("../src/store/notes.js");
const {newCharacter} = await import("../src/rules/newCharacter.js");
const {spellBudget, castOptions} = await import("../src/rules/spellcasting.js");
const {loadSpellLibrary} = await import("../src/store/spellLibrary.js");

const SHELL_DEFENSE = "mimic_tortle_shell-defense";
const DIVINE_SMITE = "srd_paladin_divine-smite";
const LAY_ON_HANDS = "srd_paladin_lay-on-hands";
const DIVINE_SENSE = "srd_paladin_divine-sense";
const CHANNEL_DIVINITY = "mimic_oath-of-the-ancients_channel-divinity";
const EXTRA_ATTACK = "srd_paladin_extra-attack";
const AURA_OF_PROTECTION = "srd_paladin_aura-of-protection";
const nawe = () => structuredClone(SAMPLE_CHARACTER);
const withOnly = entries => ({...nawe(), features: entries, hiddenFeatures: [], race: {raceId: null, name: "Human", speed: 30},
  classes: [{classId: null, name: "Commoner", subclassId: null, subclass: null, level: 1, hitDie: 8, slots: {}, spellcastingAbility: null}]});
const libraryFeature = id => featuresOf(withOnly([{id}]))[0];
const skill = id => SKILLS.find(one => one.id === id);
const stored = (key, id = state.roster.activeId) => JSON.parse(localStorage.getItem(key + "." + id));
const fresh = () => {
  localStorage.clear();
  hydrate();
};

section("Ability math");
{
  equal("modifiers", [1, 8, 10, 11, 12, 16, 20, 30].map(sheet.modifier), [-5, -1, 0, 0, 1, 3, 5, 10]);
  equal("proficiency bonus by level", [1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(sheet.proficiencyBonus), [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  equal("signed uses a real minus", [signed(3), signed(0), signed(-1)], ["+3", "+0", "−1"]);
}

section("Nawe's numbers match the paper sheet");
{
  const c = nawe();
  equal("saving throws", ["str", "dex", "con", "int", "wis", "cha"].map(key => sheet.saveBonus(c, key)), [5, 0, 4, -1, 5, 7]);
  equal("proficient skills", ["athletics", "insight", "intimidation", "perception", "survival"].map(id => sheet.skillBonus(c, skill(id))), [9, 5, 7, 5, 5]);
  equal("unproficient skills", ["acrobatics", "arcana", "deception", "stealth"].map(id => sheet.skillBonus(c, skill(id))), [0, -1, 3, 0]);
  equal("religion uses wisdom by house rule", [sheet.skillAbility(c, skill("religion")), sheet.skillBonus(c, skill("religion"))], ["wis", 1]);
  equal("passive perception", sheet.passivePerception(c), 15);
  equal("initiative", sheet.initiative(c), 0);
  equal("spell save DC and attack", [sheet.spellSaveDc(c), sheet.spellAttack(c)], [15, 7]);
  equal("trident +1", [sheet.attackBonus(c, c.attacks[0]), sheet.damageBonus(c, c.attacks[0])], [10, 8]);
  equal("mace", [sheet.attackBonus(c, c.attacks[1]), sheet.damageBonus(c, c.attacks[1])], [9, 7]);
  const feature = id => featuresOf(c).find(one => one.id === id).tracker;
  equal("divine sense uses = 1 + CHA", sheet.formulaValue(c, feature(DIVINE_SENSE).max), 4);
  equal("lay on hands pool = 5 x level", sheet.formulaValue(c, feature(LAY_ON_HANDS).max), 50);
  equal("smite dice by slot level", [1, 2, 3, 4, 5].map(level => sheet.slotDice(feature(DIVINE_SMITE), level)), ["2d8", "3d8", "4d8", "5d8", "5d8"]);
}

section("Derived values follow the scores");
{
  const c = nawe();
  c.scores.cha = 18;
  equal("raising CHA raises CHA save, spell DC and divine sense", [sheet.saveBonus(c, "cha"), sheet.spellSaveDc(c),
    sheet.formulaValue(c, featuresOf(c).find(one => one.id === DIVINE_SENSE).tracker.max)], [8, 16, 5]);
  const higher = classes.withLevel(c, 13);
  equal("leveling to 13 raises proficiency everywhere", [sheet.proficiencyBonus(classes.characterLevel(higher)), sheet.skillBonus(higher, skill("athletics"))], [5, 10]);
}

section("Toggles, conditions and exhaustion");
{
  const c = nawe();
  const p = play.newPlay(c);
  equal("plain AC and speed", [sheet.armorClass(c, p), sheet.speed(c, p)], [19, 30]);
  const shelled = {...p, active: [SHELL_DEFENSE]};
  equal("shell defense: AC 23, speed 0", [sheet.armorClass(c, shelled), sheet.speed(c, shelled)], [23, 0]);
  equal("shell defense makes you prone", sheet.activeConditions(c, shelled).map(one => one.key), ["prone"]);
  equal("grappled sets speed 0", sheet.speed(c, {...p, conditions: ["grappled"]}), 0);
  equal("poisoned leaves speed alone", sheet.speed(c, {...p, conditions: ["poisoned"]}), 30);
  equal("conditions list in rulebook order", sheet.activeConditions(c, {...p, conditions: ["prone", "blinded"]}).map(one => one.key), ["blinded", "prone"]);
  equal("exhaustion 1 changes nothing here", [sheet.speed(c, {...p, exhaustion: 1}), sheet.hpMax(c, {...p, exhaustion: 1})], [30, 106]);
  equal("exhaustion 2 halves speed", sheet.speed(c, {...p, exhaustion: 2}), 15);
  equal("exhaustion 4 halves max HP", sheet.hpMax(c, {...p, exhaustion: 4}), 53);
  equal("exhaustion 5 sets speed 0", sheet.speed(c, {...p, exhaustion: 5}), 0);
}

section("Seals on the saves");
{
  const c = nawe();
  const p = play.newPlay(c);
  equal("aura of protection adds CHA, apart from the save numbers", [sheet.saveSeals(c, p), sheet.saveBonus(c, "con")], [[{label: "Aura", amount: 3, isLit: true}], 4]);
  equal("the aura goes out at 0 HP", sheet.saveSeals(c, {...p, hp: 0})[0].isLit, false);
  equal("and while unconscious for any other reason", sheet.saveSeals(c, {...p, conditions: ["unconscious"]})[0].isLit, false);
  c.scores.cha = 8;
  equal("the aura is never below +1", sheet.saveSeals(c, p)[0].amount, 1);
  c.features.push({id: "custom_ring", name: "Ring of Protection", text: "", tracker: null, effects: {saveBonus: {label: "Ring", amount: {base: 1}}}});
  equal("a flat bonus stays lit at 0 HP", sheet.saveSeals(c, {...p, hp: 0}).map(seal => [seal.label, seal.amount, seal.isLit]), [["Aura", 1, false], ["Ring", 1, true]]);
  c.features = c.features.filter(feature => feature.id !== "custom_ring");
  c.hiddenFeatures = [...c.hiddenFeatures, AURA_OF_PROTECTION];
  equal("no save bonus, no seals", sheet.saveSeals(c, p), []);
}

section("Attacks per action");
{
  const c = nawe();
  const p = play.newPlay(c);
  equal("Extra Attack makes it two", sheet.attacksPerAction(c, p), 2);
  equal("without it, one", sheet.attacksPerAction({...c, hiddenFeatures: [...c.hiddenFeatures, EXTRA_ATTACK]}, p), 1);
}

section("Conditions mark your rolls");
{
  const c = nawe();
  const p = play.newPlay(c);
  const marks = q => [sheet.rollMark(c, q, "attack"), sheet.rollMark(c, q, "check"), sheet.rollMark(c, q, "foes")];
  const saves = q => ["str", "dex", "con", "int", "wis", "cha"].map(key => sheet.rollMark(c, q, "save", key));
  equal("nothing marked by default", [marks(p), saves(p)], [[null, null, null], [null, null, null, null, null, null]]);
  equal("poisoned: disadvantage on attacks and checks", marks({...p, conditions: ["poisoned"]}), ["dis", "dis", null]);
  equal("invisible and poisoned cancel on attacks", marks({...p, conditions: ["invisible", "poisoned"]}), ["even", "dis", "dis"]);
  equal("prone foes have advantage only up close", marks({...p, conditions: ["prone"]}), ["dis", null, "near"]);
  equal("restrained: DEX saves only", saves({...p, conditions: ["restrained"]}), [null, "dis", null, null, null, null]);
  const down = {...p, hp: 0};
  equal("at 0 HP STR and DEX saves fail and attacks get no mark", [saves(down).slice(0, 3), marks(down)], [["fail", "fail", null], [null, null, "adv"]]);
  const shelled = {...p, active: [SHELL_DEFENSE]};
  equal("shell defense: STR and CON advantage, DEX disadvantage", saves(shelled), ["adv", "dis", "adv", null, null, null]);
  equal("exhaustion 1 marks checks", marks({...p, exhaustion: 1}), [null, "dis", null]);
  equal("exhaustion 3 marks attacks and every save", [marks({...p, exhaustion: 3}), saves({...p, exhaustion: 3})], [["dis", "dis", null], ["dis", "dis", "dis", "dis", "dis", "dis"]]);
  equal("exhaustion against shell defense evens STR and CON", saves({...shelled, exhaustion: 3}), ["even", "dis", "even", "dis", "dis", "dis"]);
  equal("a failed save beats advantage", sheet.rollMark(c, {...shelled, conditions: ["stunned"]}, "save", "str"), "fail");
}

section("Backups");
{
  fresh();
  playStore.takeDamage(30);
  const savedAt = "2026-11-20T18:00:00.000Z";
  const file = JSON.stringify(backupRules.makeBackup(state.roster.activeId, state.character, state.play, state.notes, ["data:image/jpeg;base64,AAA"], savedAt));
  const read = backupRules.readBackup(file);
  equal("a backup reads back the character's id, sheet, session, notes and pictures", [read.characterId, read.character.name, read.play.hp, read.notes.text, read.portraits, read.savedAt],
    [state.roster.activeId, "Nawe Ironshell", 76, state.notes.text, ["data:image/jpeg;base64,AAA"], savedAt]);
  equal("the file is named for the character and day", backupRules.backupFileName(state.character, savedAt), "Nawe Ironshell - Mimic backup 2026-11-20.json");
  equal("anything else is turned away", ["not json", "{}", JSON.stringify({app: "mimic", format: 99, character: read.character}), JSON.stringify({app: "other", format: 1, character: read.character}),
    JSON.stringify({app: "mimic", format: 1, character: {name: "No scores", level: 1}})].map(backupRules.readBackup), [null, null, null, null, null]);
  const bare = backupRules.readBackup(JSON.stringify({app: "mimic", format: 1, character: read.character}));
  equal("a backup without a session, id or pictures starts fresh and has none", [bare.play.hp, bare.characterId, bare.portraits], [106, null, []]);
  playStore.takeDamage(5);
  backupStore.restoreBackup({...read, character: classes.withLevel(read.character, 11)});
  equal("restoring a character on the roster replaces it and clears undo", [state.roster.ids.length, classes.characterLevel(state.character), state.play.hp, state.history.length], [1, 11, 76, 0]);
  equal("and it sticks after a reload", [classes.characterLevel(stored(CHARACTER_KEY)), stored(PLAY_KEY).hp], [11, 76]);
  backupStore.markBackupSaved(savedAt);
  hydrate();
  equal("the last backup time is remembered for that character", [state.lastBackup, stored(BACKUP_KEY)], [savedAt, savedAt]);
  fresh();
  const first = state.roster.activeId;
  backupStore.restoreBackup(read);
  equal("a backup from another phone joins the roster under its own id", [state.roster.ids, state.roster.activeId], [[first, read.characterId], read.characterId]);
  backupStore.restoreBackup(bare);
  check("one without an id joins under a new one", state.roster.ids.length === 3 && ![first, read.characterId].includes(state.roster.activeId));
  equal("a joined character has no backup yet", state.lastBackup, null);
}

section("Hit points");
{
  const c = nawe();
  const p = {...play.newPlay(c), hp: 50, tempHp: 8};
  equal("damage eats temp HP first", [play.damaged(p, 5).tempHp, play.damaged(p, 5).hp], [3, 50]);
  equal("damage spills past temp HP", [play.damaged(p, 12).tempHp, play.damaged(p, 12).hp], [0, 46]);
  equal("HP stops at 0", play.damaged(p, 500).hp, 0);
  equal("healing stops at max", play.healed(p, 500, 106).hp, 106);
  const down = {...p, hp: 0, deathSaves: {successes: 2, failures: 1}};
  equal("healing from 0 clears death saves", play.healed(down, 5, 106).deathSaves, {successes: 0, failures: 0});
  equal("temp HP doesn't stack, the bigger one wins", [play.withTempHp(p, 5).tempHp, play.withTempHp(p, 12).tempHp], [8, 12]);
  equal("adjusted picks damage or heal by sign", [play.adjusted(p, -10, 106).tempHp, play.adjusted(p, 10, 106).hp], [0, 60]);
}

section("Dragging the HP bar");
{
  const p = {hp: 50, tempHp: 0};
  equal("a full swipe right is 60% of max", play.dragAmount(300, 300, p, 100), 50);
  equal("half a swipe left", play.dragAmount(-150, 300, p, 100), -30);
  equal("can't heal past max", play.dragAmount(300, 300, {hp: 90, tempHp: 0}, 100), 10);
  equal("can't drag below 0, counting temp HP", play.dragAmount(-1000, 300, {hp: 10, tempHp: 5}, 100), -15);
  equal("no width means no change", play.dragAmount(100, 0, p, 100), 0);
  const nawe0 = nawe();
  const zero = {...play.newPlay(nawe0), hp: 0};
  equal("0 HP means unconscious, from 0 HP", [sheet.activeConditions(nawe0, zero).map(c => c.key), sheet.conditionCause(nawe0, zero, "unconscious")], [["unconscious"], "zeroHp"]);
  equal("healed, it's gone", sheet.activeConditions(nawe0, {...zero, hp: 1}).map(c => c.key), []);
  equal("wear is the share of HP lost", [play.hpWear({hp: 100}, 100), play.hpWear({hp: 25}, 100), play.hpWear({hp: 0}, 100)], [0, 0.75, 1]);
  const down = saves => ({hp: 0, deathSaves: saves});
  equal("fate follows the death saves", [play.deathFate({hp: 5, deathSaves: {successes: 0, failures: 3}}),
    play.deathFate(down({successes: 1, failures: 2})), play.deathFate(down({successes: 3, failures: 1})), play.deathFate(down({successes: 2, failures: 3}))],
    ["alive", "dying", "stable", "dead"]);
}

section("Rests");
{
  const c = nawe();
  const tired = {...play.newPlay(c), hp: 20, tempHp: 4, hitDiceSpent: 8, exhaustion: 2, slotsSpent: {1: [0, 1, 3], 3: [1, 0]},
    spent: {[CHANNEL_DIVINITY]: [0], [DIVINE_SENSE]: [0, 2, 3], [LAY_ON_HANDS]: 40}, active: [SHELL_DEFENSE], deathSaves: {successes: 1, failures: 2}};
  const short = play.afterShortRest(c, tired);
  equal("short rest brings back channel divinity only", short.spent, {[DIVINE_SENSE]: [0, 2, 3], [LAY_ON_HANDS]: 40});
  equal("short rest leaves HP and slots", [short.hp, short.slotsSpent], [20, {1: [0, 1, 3], 3: [1, 0]}]);
  const long = play.afterLongRest(c, tired);
  equal("long rest: full HP, no temp", [long.hp, long.tempHp], [106, 0]);
  equal("long rest: half the hit dice back", long.hitDiceSpent, 3);
  equal("long rest: slots and features back, toggles off", [long.slotsSpent, long.spent, long.active], [{}, {}, []]);
  equal("long rest: one level of exhaustion off", long.exhaustion, 1);
  const drained = play.afterLongRest(c, {...tired, exhaustion: 5});
  equal("long rest at exhaustion 5 heals to the halved max", [drained.exhaustion, drained.hp], [4, 53]);
}

section("Storage");
{
  fresh();
  equal("first run seeds the sample character on a one-character roster", [state.character.name, state.roster.ids, JSON.parse(localStorage.getItem(ROSTER_KEY))],
    ["Nawe Ironshell", [state.roster.activeId], state.roster]);
  equal("first run starts at full HP", state.play.hp, 106);
  playStore.takeDamage(30);
  characterStore.setScore("str", 18);
  const id = state.roster.activeId;
  hydrate();
  equal("the same character comes back after a reload", state.roster.activeId, id);
  equal("play state survives a reload", state.play.hp, 76);
  equal("character edits survive a reload", state.character.scores.str, 18);
  check("sheet, session and notes live under the character's own keys", stored(CHARACTER_KEY) && stored(PLAY_KEY) && stored(NOTES_KEY));
}

section("Feature library");
{
  const fullShape = ["id", "name", "text", "source", "summary", "tracker", "effects"];
  const everyId = [...Object.keys(SRD_FEATURES), ...Object.keys(MIMIC_FEATURES)];
  const library = featuresOf(withOnly(everyId.map(id => ({id}))));
  equal("every SRD and Mimic feature resolves with the whole shape", [library.length, library.filter(feature => fullShape.some(field => !(field in feature))).map(feature => feature.id)],
    [everyId.length, []]);
  equal("extras only name real SRD features", Object.keys(SRD_FEATURE_EXTRAS).filter(id => !(id in SRD_FEATURES)), []);
  equal("Mimic's own ids say so and never shadow the SRD", Object.keys(MIMIC_FEATURES).filter(id => !id.startsWith("mimic_") || id in SRD_FEATURES), []);
  equal("the SRD keeps its full rules text, and the card's summary sits beside it", [libraryFeature(LAY_ON_HANDS).text.startsWith("Your blessed touch"),
    libraryFeature(LAY_ON_HANDS).summary, libraryFeature(LAY_ON_HANDS).source], [true, SRD_FEATURE_EXTRAS[LAY_ON_HANDS].summary, "srd-2014"]);
  equal("an SRD feature without extras has no summary, tracker or effects", [libraryFeature("srd_paladin_cleansing-touch").summary,
    libraryFeature("srd_paladin_cleansing-touch").tracker, libraryFeature("srd_dwarf_darkvision").effects], [null, null, null]);
  const c = nawe();
  equal("Nawe's own extras are pointers into the library", c.features.every(entry => Object.keys(entry).join() === "id" && everyId.includes(entry.id)), true);
  const [sense, oath, ...rest] = featuresOf(withOnly([{id: DIVINE_SENSE, summary: "My own words."},
    {id: "custom_oath", name: "Oath", text: "", summary: null, tracker: null, effects: null, source: null}, {id: "gone"}]));
  equal("an edit replaces only its own field", [sense.summary, sense.tracker], ["My own words.", SRD_FEATURE_EXTRAS[DIVINE_SENSE].tracker]);
  equal("a homemade feature is kept whole, a pointer to nothing is skipped", [oath.name, rest], ["Oath", []]);
}

section("Features follow class, level and race");
{
  const c = nawe();
  const names = character => featuresOf(character).map(feature => feature.name);
  equal("Nawe's sheet shows his Paladin features by level, then his own", names(c),
    ["Divine Sense", "Lay on Hands", "Divine Smite", "Divine Health", "Extra Attack", "Aura of Protection", "Aura of Courage",
      "Shell Defense", "Channel Divinity", "Aura of Warding", "Hold Breath"]);
  check("leveling up adds what the class grants", names(classes.withLevel(c, 11)).includes("Improved Divine Smite") && !names(c).includes("Improved Divine Smite"));
  equal("a hidden feature stays off the sheet", names({...c, hiddenFeatures: []}).filter(name => !names(c).includes(name)),
    ["Fighting Style", "Spellcasting", "Sacred Oath", "Ability Score Improvement"]);
  equal("an SRD subclass adds its features by level", names(classes.withSrdSubclass(classes.withLevel(c, 7), "srd_oath-of-devotion")).filter(name => !names(c).includes(name)),
    ["Oath Spells", "Tenets of Devotion", "Aura of Devotion"]);
  const dwarf = races.withSrdRace(c, "srd_hill-dwarf");
  check("an SRD race brings its traits, the parent race's first", names(dwarf).join().includes("Darkvision,Dwarven Resilience") && names(dwarf).includes("Dwarven Toughness"));
  const edited = {...c, features: [...c.features, {id: LAY_ON_HANDS, summary: "My own words."}]};
  equal("an edit to a class feature applies in place, not as an extra", [featuresOf(edited).length, featuresOf(edited).find(one => one.id === LAY_ON_HANDS).summary], [11, "My own words."]);
  const fighter = classes.withLevel(classes.withSrdClass(c, "srd_fighter"), 17);
  const uses = id => sheet.formulaValue(fighter, featuresOf(fighter).find(one => one.id === id).tracker.max);
  equal("trackers scale with level: two Action Surges at 17", [uses("srd_fighter_action-surge"), uses("srd_fighter_second-wind")], [2, 1]);
  const barbarian = classes.withLevel(classes.withSrdClass(c, "srd_barbarian"), 6);
  equal("rages follow the table", sheet.formulaValue(barbarian, featuresOf(barbarian).find(one => one.id === "srd_barbarian_rage").tracker.max), 4);
  equal("a minimum holds when the ability is low", sheet.formulaValue({...c, scores: {...c.scores, cha: 6}}, {ability: "cha", min: 1}), 1);
  equal("an SRD class knows its spellcasting ability; an own class keeps what it had", [classes.spellcastingAbility(c), classes.spellcastingAbility(classes.withSrdClass(c, "srd_wizard")),
    classes.spellcastingAbility(classes.withSrdClass(c, "srd_fighter")), classes.spellcastingAbility(classes.withOwnClass(c, "Oathbound"))], ["cha", "int", null, "cha"]);
}

section("Feature cards and edits");
{
  const c = nawe();
  const fighter = classes.withSrdClass(c, "srd_fighter");
  const style = featuresOf({...fighter, hiddenFeatures: []}).find(one => one.id === "srd_fighter_fighting-style");
  equal("a long SRD rule leads with its first paragraph and has more to read", [featureRules.featureLead(style).startsWith("You adopt a particular style"),
    featureRules.featureLead(style).includes("Archery"), featureRules.hasFullRule(style)], [true, false, true]);
  const smite = featuresOf(c).find(one => one.id === DIVINE_SMITE);
  const shell = featuresOf(c).find(one => one.id === SHELL_DEFENSE);
  equal("a summary leads when there is one; a short rule of our own has nothing more", [featureRules.featureLead(smite), featureRules.hasFullRule(smite), featureRules.hasFullRule(shell)],
    [smite.summary, true, false]);
  const names = character => featuresOf(character).map(feature => feature.name);
  const hidden = featureRules.withHiddenFeature(c, DIVINE_SENSE);
  equal("hiding a class feature moves it to the hidden list, showing brings it back", [names(hidden).includes("Divine Sense"),
    featureRules.hiddenFeaturesOf(hidden).map(feature => feature.name).includes("Divine Sense"), names(featureRules.withShownFeature(hidden, DIVINE_SENSE)).includes("Divine Sense")],
    [false, true, true]);
  equal("removing an extra takes it off", names(featureRules.withoutFeature(c, SHELL_DEFENSE)).includes("Shell Defense"), false);
  equal("adding a hidden class feature unhides it, adding twice does nothing, adding another class's feature makes it an extra",
    [featureRules.withFeature(hidden, {id: DIVINE_SENSE}).hiddenFeatures.includes(DIVINE_SENSE), featureRules.withFeature(c, {id: SHELL_DEFENSE}).features.length,
      names(featureRules.withFeature(c, {id: "srd_fighter_second-wind"})).at(-1)], [false, c.features.length, "Second Wind"]);
  const search = (query, scope) => featureRules.searchFeatures(c, {query, scope}).map(({feature, origin}) => feature.name + " · " + origin);
  check("your class's list leaves out what's already on the sheet and names where each comes from",
    search("", "class").includes("Improved Divine Smite · Paladin 11") && !search("", "class").some(line => line.startsWith("Lay on Hands")));
  check("every class reaches other classes and subclasses", search("second wind", "classes").includes("Second Wind · Fighter 1") && search("", "classes").includes("Holy Nimbus · Oath of Devotion 20"));
  check("races list SRD and Mimic traits", search("", "races").includes("Darkvision · Hill Dwarf") && !search("", "races").includes("Shell Defense · Tortle"));
  equal("a name match ranks above a text match", search("smite", "class")[0], "Improved Divine Smite · Paladin 11");
  equal("an own class searches every class by default", featureRules.defaultFeatureScope(classes.withOwnClass(c, "Oathbound")), "classes");
  fresh();
  characterStore.addOwnFeature("Lucky Coin", "Once a day, reroll a 1.");
  const coin = featuresOf(state.character).at(-1);
  equal("an own feature is saved whole with a custom id", [coin.name, coin.text, /^custom_[0-9a-f]{16}$/.test(coin.id), coin.tracker], ["Lucky Coin", "Once a day, reroll a 1.", true, null]);
}

section("Characters the app can't read");
{
  const plantOldCharacter = (id, isActive) => {
  const saved = JSON.parse(localStorage.getItem(ROSTER_KEY));
  localStorage.setItem(CHARACTER_KEY + "." + id, JSON.stringify({name: "Old Nawe", className: "Paladin", level: 10, race: "Tortle", scores: {str: 20}, features: []}));
  localStorage.setItem(ROSTER_KEY, JSON.stringify({activeId: isActive ? id : saved.activeId, ids: [...saved.ids, id]}));
};
  fresh();
  const first = state.roster.activeId;
  plantOldCharacter("0ld", false);
  hydrate();
  equal("one saved in an older format is listed as unreadable, not loaded", roster.listCharacters().map(entry => entry.character && entry.character.name), ["Nawe Ironshell", null]);
  plantOldCharacter("0lder", true);
  hydrate();
  equal("if it was the one you played, the first readable one is played instead and remembered",
    [state.roster.activeId, JSON.parse(localStorage.getItem(ROSTER_KEY)).activeId, state.character.name], [first, first, "Nawe Ironshell"]);
  localStorage.clear();
  localStorage.setItem(ROSTER_KEY, JSON.stringify({activeId: "0ld", ids: ["0ld"]}));
  localStorage.setItem(CHARACTER_KEY + ".0ld", JSON.stringify({name: "Old Nawe"}));
  hydrate();
  equal("with nothing readable, a fresh sample joins so the sheet still opens", [state.roster.ids.length, state.character.name, state.roster.ids[0]], [2, "Nawe Ironshell", "0ld"]);
  roster.deleteCharacter("0ld");
  equal("an unreadable one can be deleted", state.roster.ids.length, 1);
}

section("Spells by class");
{
  const c = nawe();
  equal("Nawe prepares CHA plus half his level, Oath spells not counted", spellBudget(c), {mode: "prepared", cantrips: null, spells: {used: 8, limit: 8}});
  equal("a paladin's count grows with level and charisma", spellBudget(classes.withLevel({...c, scores: {...c.scores, cha: 18}}, 14)).spells.limit, 11);
  const cast = (classId, level, spells) => ({...newCharacter({name: "T", classChoice: {id: classId, name: null}, level, raceChoice: {id: "srd_human", name: null}}),
    spellcasting: {spells}});
  const spell = (level, isPrepared) => ({id: null, name: "S", level, isAlwaysPrepared: false, isPrepared, text: ""});
  equal("a wizard prepares INT plus level and knows cantrips by the table", spellBudget(cast("srd_wizard", 5, [spell(0, true), spell(1, true), spell(1, false)])),
    {mode: "prepared", cantrips: {used: 1, limit: 4}, spells: {used: 1, limit: 5}});
  equal("a bard knows a set number of spells, and every one counts", spellBudget(cast("srd_bard", 3, [spell(1, false), spell(2, true)])),
    {mode: "known", cantrips: {used: 0, limit: 2}, spells: {used: 2, limit: 6}});
  equal("a fighter, or a class of your own, has no budget", [spellBudget(cast("srd_fighter", 3, [])).mode, spellBudget(classes.withOwnClass(c, "Oathbound")).mode], [null, null]);
  fresh();
  characterStore.togglePrepared(0);
  equal("toggling a bubble unprepares that spell and saves it", [state.character.spellcasting.spells[0].isPrepared, spellBudget(state.character).spells.used,
    stored(CHARACTER_KEY).spellcasting.spells[0].isPrepared], [false, 7, false]);
}

section("Casting");
{
  fresh();
  equal("a 1st-level spell can be cast with any slot you have", castOptions(state.character, state.play, 1).map(option => option.level), [1, 2, 3]);
  equal("a 3rd-level one only with 3rd, and cantrips use none", [castOptions(state.character, state.play, 3).map(option => option.level), castOptions(state.character, state.play, 0)],
    [[3], []]);
  playStore.castSpell(2, "Moonbeam");
  equal("casting spends a slot and starts concentrating on the spell", [state.play.slotsSpent[2], state.play.conditions, state.play.concentratingOn, state.history.length],
    [[2], ["concentrating"], "Moonbeam", 1]);
  equal("the chip names it", play.conditionLabel({key: "concentrating", name: "Concentrating"}, state.play), "Concentrating · Moonbeam");
  equal("the slots left count it", castOptions(state.character, state.play, 2).find(option => option.level === 2).left, 2);
  playStore.castSpell(3, null);
  equal("a spell without concentration only spends", [state.play.slotsSpent[3], state.play.concentratingOn], [[1], "Moonbeam"]);
  playStore.castSpell(1, "Protection from Evil and Good");
  equal("a second concentration spell replaces the first", state.play.concentratingOn, "Protection from Evil and Good");
  playStore.undo();
  equal("undo takes a cast back whole", [state.play.slotsSpent[1], state.play.concentratingOn], [undefined, "Moonbeam"]);
  playStore.toggleCondition("concentrating");
  equal("dropping Concentrating forgets the spell", [state.play.conditions.includes("concentrating"), state.play.concentratingOn, play.conditionLabel({key: "concentrating", name: "Concentrating"}, {...state.play, conditions: ["concentrating"]})],
    [false, null, "Concentrating"]);
  playStore.castSpell(null, "Detect Magic");
  equal("a ritual spends nothing but still concentrates", [state.play.slotsSpent[1], state.play.concentratingOn], [undefined, "Detect Magic"]);
  playStore.loseConcentration();
  equal("losing concentration forgets it too", state.play.concentratingOn, null);
  characterStore.toggleAlwaysPrepared(0);
  equal("a spell can be marked always prepared", state.character.spellcasting.spells[0].isAlwaysPrepared, true);
}

section("Page 2: story and pictures");
{
  fresh();
  equal("Nawe's details and backstory come from his paper page 2 and his own notes", [state.character.appearance.weight, state.character.allies,
    state.character.backstory.startsWith("Born on a small uncharted island"), state.character.backstory.split("\n\n").length], ["412 lbs", ["Ilmater, God of Endurance (Lawful Good)"], true, 20]);
  characterStore.setAppearance("eyes", "Sea green");
  hydrate();
  equal("details save", state.character.appearance.eyes, "Sea green");
  ["a", "b", "c", "d"].forEach(picture => portraitStore.addPortrait(picture));
  equal("up to three pictures are kept, saved under the character", [state.portraits, stored(PORTRAITS_KEY)], [["a", "b", "c"], ["a", "b", "c"]]);
  portraitStore.removePortrait(1);
  hydrate();
  equal("removing one keeps the rest in order after a reload", state.portraits, ["a", "c"]);
  const id = state.roster.activeId;
  roster.createCharacter(newCharacter({name: "Maren", classChoice: {id: "srd_cleric", name: null}, level: 1, raceChoice: {id: "srd_human", name: null}}));
  equal("each character has its own pictures, and a new one starts blank", [state.portraits, state.character.backstory, state.character.treasure], [[], "", []]);
  const maren = state.roster.activeId;
  portraitStore.addPortrait("m");
  roster.switchCharacter(id);
  roster.deleteCharacter(maren);
  equal("deleting a character erases its pictures and leaves the others'", [stored(PORTRAITS_KEY, maren), stored(PORTRAITS_KEY, id)], [null, ["a", "c"]]);
}

section("Duplicating a character");
{
  fresh();
  const original = state.roster.activeId;
  playStore.takeDamage(30);
  portraitStore.addPortrait("picture");
  notesStore.setNoteText("Owes the ferryman.");
  roster.createCharacter(newCharacter({name: "Maren", classChoice: {id: "srd_cleric", name: null}, level: 1, raceChoice: {id: "srd_human", name: null}}));
  const maren = state.roster.activeId;
  roster.duplicateCharacter(original);
  const copy = state.roster.ids[1];
  equal("the copy goes right after the original, and you keep playing who you were", [state.roster.ids, state.roster.activeId], [[original, copy, maren], maren]);
  roster.switchCharacter(copy);
  equal("it copies the sheet, notes and pictures under a new name with a fresh session",
    [state.character.name, state.character.classes, state.notes.text, state.portraits, state.play.hp],
    ["Nawe Ironshell (copy)", nawe().classes, "Owes the ferryman.", ["picture"], 106]);
  characterStore.setField("name", "Nawe the Bold");
  roster.switchCharacter(original);
  equal("changing the copy leaves the original alone", [state.character.name, state.play.hp], ["Nawe Ironshell", 76]);
}

section("Things that affect other things, by the book");
{
  const c = nawe();
  const p = play.newPlay(c);
  const frightened = {...p, conditions: ["frightened"]};
  equal("Aura of Courage: \"can't be frightened while you are conscious\"", [sheet.activeConditions(c, frightened).map(one => one.key),
    sheet.immunities(c, p), sheet.immunityText({name: "Frightened"}, sheet.immunities(c, p)[0])],
    [[], [{key: "frightened", source: "Aura of Courage", whileConscious: true}], "You can't be frightened while you are conscious"]);
  equal("at 0 HP the aura is down, so fear takes hold", sheet.activeConditions(c, {...frightened, hp: 0}).map(one => one.key).includes("frightened"), true);
  equal("Aura of Warding: resistance to damage from spells", sheet.resistances(c, p), [{text: "damage from spells", source: "Aura of Warding"}]);
  const build = (classId, raceId, level = 5) => newCharacter({name: "T", classChoice: {id: classId, name: null}, level, raceChoice: {id: raceId, name: null}});
  const dwarf = build("srd_fighter", "srd_hill-dwarf");
  equal("Dwarven Resilience: advantage on saves against poison and resistance to poison damage, as reminders",
    [sheet.saveNotes(dwarf, play.newPlay(dwarf)), sheet.resistances(dwarf, play.newPlay(dwarf)), sheet.rollMark(dwarf, play.newPlay(dwarf), "save", "con")],
    [[{text: "Advantage on saving throws against poison", source: "Dwarven Resilience"}], [{text: "poison damage", source: "Dwarven Resilience"}], null]);
  equal("the other SRD races' notes", ["srd_high-elf", "srd_lightfoot", "srd_rock-gnome", "srd_tiefling"].map(race => {
    const who = build("srd_fighter", race);
    return [...sheet.saveNotes(who, play.newPlay(who)), ...sheet.resistances(who, play.newPlay(who))].map(note => note.text);
  }), [["Advantage on saving throws against being charmed", "Magic can't put you to sleep"], ["Advantage on saving throws against being frightened"],
    ["Advantage on Intelligence, Wisdom, and Charisma saving throws against magic"], ["fire damage"]]);
  const rager = build("srd_barbarian", "srd_human");
  const calm = play.newPlay(rager);
  const raging = {...calm, active: ["srd_barbarian_rage"]};
  equal("Rage: advantage on Strength checks and Strength saving throws, nothing else",
    [sheet.rollMark(rager, raging, "check", "str"), sheet.rollMark(rager, raging, "check", "dex"), sheet.rollMark(rager, raging, "save", "str"), sheet.rollMark(rager, raging, "save", "con"),
      sheet.rollMark(rager, calm, "check", "str")], ["adv", null, "adv", null, null]);
  equal("Rage: resistance to bludgeoning, piercing, and slashing damage, and no spellcasting, only while raging",
    [sheet.resistances(rager, raging), sheet.spellcastingBlock(rager, raging).source, sheet.resistances(rager, calm), sheet.spellcastingBlock(rager, calm)],
    [[{text: "bludgeoning, piercing, and slashing damage", source: "Rage"}], "Rage", [], null]);
  equal("Rage ends if you are knocked unconscious", play.settled(rager, {...raging, hp: 0}).play.active, []);
  const holding = {...calm, conditions: ["concentrating"], concentratingOn: "Bless"};
  equal("raging ends concentration", play.settled(rager, {...holding, active: ["srd_barbarian_rage"]}), {play: {...calm, active: ["srd_barbarian_rage"]}, lost: {spell: "Bless", cause: "Rage"}});
  equal("so does any incapacitating condition", play.settled(c, {...p, conditions: ["concentrating", "stunned"], concentratingOn: "Moonbeam"}).lost, {spell: "Moonbeam", cause: "Stunned"});
  equal("a condition that doesn't incapacitate leaves it alone", play.settled(c, {...p, conditions: ["concentrating", "poisoned"], concentratingOn: "Moonbeam"}).lost, null);
  fresh();
  roster.createCharacter(build("srd_barbarian", "srd_human", 1));
  playStore.toggleCondition("concentrating");
  playStore.toggleActive("srd_barbarian_rage");
  equal("switching Rage on spends a use and drops concentration with a note",
    [state.play.active, state.play.spent["srd_barbarian_rage"], state.play.conditions, state.notice.kind, state.notice.cause], [["srd_barbarian_rage"], [1], [], "lost", "Rage"]);
  playStore.toggleActive("srd_barbarian_rage");
  playStore.toggleActive("srd_barbarian_rage");
  playStore.toggleActive("srd_barbarian_rage");
  equal("with both rages spent it won't start again", [state.play.active, state.play.spent["srd_barbarian_rage"]], [[], [1, 0]]);
}

section("Building a new character");
{
  const wizard = newCharacter({name: "Maren", classChoice: {id: "srd_wizard", name: null}, level: 3, raceChoice: {id: "srd_high-elf", name: null}});
  equal("an SRD build has its class, race, level and the class's saving throws", [wizard.name, classes.classLine(wizard), races.baseSpeed(wizard), wizard.saveProficiencies],
    ["Maren", "High Elf Wizard 3", 30, ["int", "wis"]]);
  equal("max HP starts at the average: the die at level 1, then half plus one each level", [wizard.maxHp, classes.slotTotals(wizard), classes.spellcastingAbility(wizard)],
    [14, {1: 4, 2: 2}, "int"]);
  equal("a caster starts with an empty spell list, a non-caster with none", [wizard.spellcasting,
    newCharacter({name: "Grog", classChoice: {id: "srd_barbarian", name: null}, level: 1, raceChoice: {id: "srd_half-orc", name: null}}).spellcasting], [{spells: []}, null]);
  equal("the class and race features it starts with", featuresOf(wizard).map(feature => feature.name),
    ["Arcane Recovery", "Spellcasting", "Arcane Tradition", "Darkvision", "Keen Senses", "Fey Ancestry", "Trance", "Elf Weapon Training", "Cantrip", "Extra Language"]);
  const own = newCharacter({name: "Shelly", classChoice: {id: null, name: "Blood Hunter"}, level: 2, raceChoice: {id: null, name: "Tortle"}});
  equal("an own class and race start blank, ready to type", [classes.classLine(own), classes.hitDie(own), own.maxHp, featuresOf(own), own.saveProficiencies],
    ["Tortle Blood Hunter 2", 8, 13, [], []]);
  equal("the rest of the sheet starts empty", [own.attacks, own.equipment, own.scores.str, own.coins.gp], [[], [], 10, 0]);
}

section("The roster");
{
  fresh();
  const first = state.roster.activeId;
  characterStore.setField("name", "Brindle Ashfoot");
  playStore.takeDamage(40);
  roster.createCharacter({...nawe(), name: "Nawe Ironshell"});
  const second = state.roster.activeId;
  equal("a new character joins the roster, is played at once and opens for editing", [state.roster.ids, state.character.name, state.play.hp, state.isEditing],
    [[first, second], "Nawe Ironshell", 106, true]);
  check("each character gets its own id", /^[0-9a-f]{16}$/.test(second) && second !== first);
  playStore.takeDamage(10);
  roster.switchCharacter(first);
  equal("switching back finds that character's own sheet and session, with no undo carried over", [state.character.name, state.play.hp, state.history.length], ["Brindle Ashfoot", 66, 0]);
  equal("the roster lists every character in order", roster.listCharacters().map(entry => entry.character.name), ["Brindle Ashfoot", "Nawe Ironshell"]);
  state.isEditing = true;
  roster.switchCharacter(second);
  equal("switching leaves edit mode", [state.character.name, state.play.hp, state.isEditing], ["Nawe Ironshell", 96, false]);
  roster.deleteCharacter(second);
  equal("deleting the one you play switches to the next", [state.roster.ids, state.character.name], [[first], "Brindle Ashfoot"]);
  equal("and erases its keys", [CHARACTER_KEY, PLAY_KEY, NOTES_KEY].map(key => stored(key, second)), [null, null, null]);
  roster.deleteCharacter(first);
  equal("the only character can't be deleted", [state.roster.ids, state.character.name], [[first], "Brindle Ashfoot"]);
}

section("Classes and races");
{
  const c = nawe();
  equal("Nawe is an SRD Paladin with his own oath and race", [classes.characterClass(c), classes.subclassName(c), races.raceName(c), classes.srdClassId(c), races.srdRaceId(c)],
    ["Paladin", "Oath of the Ancients", "Tortle", "srd_paladin", null]);
  equal("his level, hit die, slots and speed match the paper sheet", [classes.characterLevel(c), classes.hitDie(c), classes.slotTotals(c), races.baseSpeed(c)],
    [10, 10, {1: 4, 2: 3, 3: 2}, 30]);
  equal("the roster line reads race, class, level and subclass", classes.classLine(c), "Tortle Paladin 10 · Oath of the Ancients");
  equal("slots follow the class table as she levels", [classes.slotTotals(classes.withLevel(c, 1)), classes.slotTotals(classes.withLevel(c, 17))],
    [{}, {1: 4, 2: 3, 3: 3, 4: 3, 5: 1}]);
  const wizard = classes.withSrdClass(c, "srd_wizard");
  equal("a new SRD class brings its hit die and slots, keeps his own subclass and set saves", [classes.hitDie(wizard), classes.slotTotals(wizard)[5], classes.subclassName(wizard), wizard.saveProficiencies],
    [6, 2, "Oath of the Ancients", ["wis", "cha"]]);
  equal("with no saves set, the class fills them in", classes.withSrdClass({...c, saveProficiencies: []}, "srd_rogue").saveProficiencies, ["dex", "int"]);
  const devoted = classes.withSrdSubclass(c, "srd_oath-of-devotion");
  equal("an SRD subclass is named by the SRD and dropped by a class it doesn't belong to",
    [classes.subclassName(devoted), classes.subclassName(classes.withSrdClass(devoted, "srd_fighter")), classes.srdSubclassesOf(c).map(([id]) => id)],
    ["Oath of Devotion", null, ["srd_oath-of-devotion"]]);
  const own = classes.withOwnClass(devoted, "Blood Hunter");
  equal("an own class starts from what the SRD class gave", [classes.characterClass(own), classes.hitDie(own), classes.slotTotals(own), classes.subclassName(own), classes.srdClassId(own)],
    ["Blood Hunter", 10, {1: 4, 2: 3, 3: 2}, "Oath of Devotion", null]);
  equal("then its hit die and slots are typed", [classes.hitDie(classes.withHitDie(own, 8)), classes.slotTotals(classes.withSlotTotal(own, 4, 1))[4]], [8, 1]);
  const dwarf = races.withSrdRace(c, "srd_hill-dwarf");
  equal("an SRD race brings its name and speed", [races.raceName(dwarf), races.baseSpeed(dwarf), sheet.speed(dwarf, play.newPlay(dwarf))], ["Hill Dwarf", 25, 25]);
  const ownRace = races.withOwnRace(dwarf, "Tortle");
  equal("an own race keeps the speed it had until it's typed", [races.raceName(ownRace), races.baseSpeed(ownRace), races.baseSpeed(races.withSpeed(ownRace, 35))], ["Tortle", 25, 35]);
  equal("the SRD has twelve classes with hit dice, saves and twenty levels of slots",
    [Object.keys(SRD_CLASSES).length, Object.values(SRD_CLASSES).every(one => one.hitDie && one.saves.length === 2 && one.slots.length === 20)], [12, true]);
  equal("warlocks get pact slots, all at one level", [SRD_CLASSES.srd_warlock.casting, SRD_CLASSES.srd_warlock.slots[10]], ["pact", {5: 3}]);
  equal("races you can pick are the ones without subraces", Object.values(SRD_RACES).map(race => race.name).sort(),
    ["Dragonborn", "Half-Elf", "Half-Orc", "High Elf", "Hill Dwarf", "Human", "Lightfoot Halfling", "Rock Gnome", "Tiefling"]);
  fresh();
  characterStore.chooseClass("srd_wizard");
  equal("choosing a class from the store saves and redraws it", [classes.characterClass(state.character), classes.characterClass(stored(CHARACTER_KEY))], ["Wizard", "Wizard"]);
  playStore.toggleSlot(5, 0);
  characterStore.setLevel(3);
  equal("dropping levels trims spent slots the class no longer has", state.play.slotsSpent[5], []);
}

section("Undo and concentration");
{
  const c = nawe();
  const base = play.newPlay(c);
  equal("the concentration DC is half the damage, at least 10", [play.concentrationDc(5), play.concentrationDc(24), play.concentrationDc(31)], [10, 12, 15]);
  fresh();
  playStore.takeDamage(10);
  playStore.takeDamage(5);
  playStore.undo();
  equal("undo steps back one action", state.play.hp, 96);
  playStore.toggleCondition("poisoned");
  playStore.toggleActive(SHELL_DEFENSE);
  playStore.toggleInspiration();
  equal("one-tap toggles leave no undo of their own", state.history.length, 1);
  playStore.undo();
  equal("undoing earlier damage keeps them as set", [state.play.hp, state.play.conditions, state.play.active, state.play.inspiration],
    [106, ["poisoned"], [SHELL_DEFENSE], true]);
  fresh();
  playStore.longRest();
  playStore.toggleSlot(1, 0);
  playStore.toggleUse(DIVINE_SENSE, 2);
  playStore.setHitDiceSpent(3);
  playStore.setDeathSaves("failures", 1);
  equal("orbs, hit dice and death saves leave no undo either", state.history.length, 1);
  playStore.undo();
  equal("and an undo keeps them", [state.play.slotsSpent[1], state.play.spent[DIVINE_SENSE], state.play.hitDiceSpent, state.play.deathSaves.failures],
    [[0], [2], 3, 1]);
  fresh();
  playStore.setHitDiceSpent(4);
  playStore.longRest();
  playStore.setHitDiceSpent(state.play.hitDiceSpent + 1);
  playStore.undo();
  equal("a die spent after a rest still counts when the rest is undone", state.play.hitDiceSpent, 5);
  fresh();
  playStore.spendSlot(2);
  equal("a smite can still be undone", state.history.length, 1);
  [1, 2, 3, 4, 5, 6, 7].forEach(() => playStore.takeDamage(1));
  equal("it remembers the last five", state.history.length, 5);
  fresh();
  playStore.toggleCondition("concentrating");
  playStore.adjustHp(-24);
  equal("damage while concentrating asks for a save", state.notice.damage, 24);
  playStore.adjustHp(-1);
  equal("a quick second tap is the same hit", state.notice.damage, 25);
  playStore.loseConcentration();
  equal("losing it drops Concentrating and the prompt", [state.play.conditions.includes("concentrating"), state.notice], [false, null]);
  fresh();
  playStore.toggleCondition("concentrating");
  playStore.takeDamage(200);
  equal("dropping to 0 HP ends concentration instead of asking for a save", [state.notice.kind, state.notice.cause, state.play.conditions.includes("concentrating")],
    ["lost", "Unconscious", false]);
}

section("Store edits");
{
  fresh();
  playStore.setExhaustion(4);
  equal("exhaustion 4 trims HP to the halved max", state.play.hp, 53);
  fresh();
  characterStore.setField("maxHp", 80);
  equal("lowering max HP trims current HP", state.play.hp, 80);
  fresh();
  playStore.setHitDiceSpent(10);
  characterStore.setLevel(6);
  equal("lowering level trims spent hit dice", state.play.hitDiceSpent, 6);
  fresh();
  playStore.takeDamage(40);
  const pool = featuresOf(state.character).find(one => one.id === LAY_ON_HANDS);
  playStore.spendPool(pool, 5, true);
  equal("lay on hands on yourself spends and heals", [state.play.spent[LAY_ON_HANDS], state.play.hp], [5, 71]);
  playStore.spendPool(pool, 100, false);
  equal("a pool never spends past empty", state.play.spent[LAY_ON_HANDS], 50);
  playStore.restorePool(pool, 5);
  equal("points go back into the pool", state.play.spent[LAY_ON_HANDS], 45);
  playStore.restorePool(pool, 100);
  equal("a pool never fills past full", state.play.spent[LAY_ON_HANDS], 0);
  equal("a vial drag is clamped to what's spent and what's left", [play.poolDrag(-300, 300, 50, 35), play.poolDrag(300, 300, 50, 35), play.poolDrag(-30, 300, 50, 35)], [-30, 15, -3]);
  fresh();
  [1, 2, 3, 4, 5].forEach(() => playStore.spendSlot(1));
  equal("spending stops when slots run out, rightmost orb first", state.play.slotsSpent[1], [3, 2, 1, 0]);
  fresh();
  playStore.toggleSlot(2, 0);
  playStore.toggleSlot(2, 2);
  equal("each orb toggles on its own", state.play.slotsSpent[2], [0, 2]);
  playStore.toggleSlot(2, 0);
  equal("and back", state.play.slotsSpent[2], [2]);
  equal("slots left counts the orbs", sheet.slotsLeft(state.character, state.play, 2), 2);
  playStore.spendSlot(2);
  equal("smite takes the rightmost ready orb", state.play.slotsSpent[2], [2, 1]);
  fresh();
  characterStore.toggleSkillProficiency("stealth");
  equal("toggling a skill proficiency", sheet.skillBonus(state.character, skill("stealth")), 4);
}

section("Spell library data");
{
  const library = await loadSpellLibrary();
  check("well over a thousand spells", library.length > 1500, library.length);
  equal("every spell has a known source", library.filter(spell => !SPELL_SOURCES[spell.source]).length, 0);
  equal("ids are unique", new Set(library.map(spell => spell.id)).size, library.length);
  equal("every spell has a name and level", library.filter(spell => !spell.name || !(spell.level >= 0 && spell.level <= 9)).map(spell => spell.id), []);
  check("loading twice reuses the same library", await loadSpellLibrary() === library);
  equal("every linked sample spell exists", SAMPLE_CHARACTER.spellcasting.spells.filter(entry => entry.id && !library.some(spell => spell.id === entry.id)).map(entry => entry.id), []);
}

section("Searching spells");
{
  const library = await loadSpellLibrary();
  const names = list => list.map(spell => spell.name);
  const search = (query, level = null, className = null) => spellRules.searchSpells(library, {query, level, className});
  check("finds Misty Step by name", names(search("misty")).includes("Misty Step"));
  check("word order doesn't matter", names(search("step misty")).includes("Misty Step"));
  const possessive = library.find(spell => /\w's /.test(spell.name));
  check("apostrophes are optional", names(search(possessive.name.replace("'", ""))).includes(possessive.name), possessive.name);
  equal("name hits come before text hits", search("fireball")[0].name, "Fireball");
  check("level filter", search("", 3).every(spell => spell.level === 3));
  check("class filter", search("", null, "paladin").every(spell => spell.classes.includes("paladin")));
  check("paladin list has Revivify", names(search("revivify", 3, "paladin")).includes("Revivify"));
  equal("versions of one spell, 2014 SRD first", spellRules.spellVersions(library, "misty step").map(spell => spell.source), ["srd-2014", "srd-2024", "a5e-ag"]);
  equal("an id pins a version", spellRules.findSpell(library, {id: "srd-2024_misty-step", name: "Misty Step"}).source, "srd-2024");
  equal("no id falls back to the name", spellRules.findSpell(library, {id: null, name: "Moonbeam"}).id, "srd_moonbeam");
  equal("a stale id falls back to the name", spellRules.findSpell(library, {id: "gone", name: "Moonbeam"}).id, "srd_moonbeam");
  equal("closed-book spells come back empty", spellRules.findSpell(library, {id: null, name: "Compelled Duel"}), null);
}

section("Spell text formatting");
{
  const blocks = textBlocks("A **bold** start and *soft* end.\n\n* one\n* two\n\n| d4 | Effect |\n|---|---|\n| 1 | Fire |\n\n### Heading");
  equal("block kinds", blocks.map(block => block.kind), ["paragraph", "list", "table", "heading"]);
  equal("inline styles", blocks[0].parts.map(part => part.style), ["plain", "strong", "plain", "emphasis", "plain"]);
  equal("list items", blocks[1].items.map(item => item[0].text), ["one", "two"]);
  equal("headings may leave out the space after the hashes", textBlocks("###Archery\n\nRanged.").map(block => block.kind), ["heading", "paragraph"]);
  equal("table drops the separator row", blocks[2].rows.map(row => row.map(cell => cell[0].text)), [["d4", "Effect"], ["1", "Fire"]]);
  equal("level labels", [0, 1, 2, 3, 4, 9].map(levelLabel), ["Cantrip", "1st level", "2nd level", "3rd level", "4th level", "9th level"]);
  equal("levels include cantrips and slotless spells", spellRules.spellLevels({1: 2, 2: 1}, [{level: 0}, {level: 4}, {level: 1}]), [0, 1, 2, 4]);
}

section("Editing the spell list");
{
  const library = await loadSpellLibrary();
  const spells = () => state.character.spellcasting.spells;
  fresh();
  const before = spells().length;
  characterStore.addSpell(library.find(spell => spell.id === "srd_bless"));
  equal("adding appends a linked entry", spells()[before], {id: "srd_bless", name: "Bless", level: 1, isAlwaysPrepared: false, isPrepared: true, text: ""});
  characterStore.replaceSpell(0, library.find(spell => spell.id === "srd_shield-of-faith"));
  equal("swapping replaces in place", spells()[0].name, "Shield of Faith");
  characterStore.pinSpellVersion(6, library.find(spell => spell.id === "srd-2024_misty-step"));
  equal("pinning a version keeps the oath flag", [spells()[6].id, spells()[6].isAlwaysPrepared], ["srd-2024_misty-step", true]);
  characterStore.setSpellText(4, "Thunder rings out.");
  equal("typed text saves on the entry", spells()[4].text, "Thunder rings out.");
  characterStore.removeSpell(0);
  equal("removing drops it", [spells().length, spells()[0].name], [before, "Ensnaring Strike"]);
  hydrate();
  equal("spell edits survive a reload", spells()[3].text, "Thunder rings out.");
}

section("Edit-mode saves");
{
  fresh();
  let redraws = 0;
  const {changes, toggleEditing} = await import("../src/store/state.js");
  changes.subscribe(() => redraws++);
  characterStore.setScore("dex", 14);
  characterStore.setField("name", "Shelly");
  characterStore.setAttack(0, "name", "Trident of the Deep");
  characterStore.setPersonality("flaws", "Too trusting.");
  equal("typed edits save without redrawing", redraws, 0);
  hydrate();
  equal("and survive a reload", [state.character.scores.dex, state.character.name, state.character.attacks[0].name, state.character.personality.flaws],
    [14, "Shelly", "Trident of the Deep", "Too trusting."]);
  toggleEditing();
  equal("toggling edit mode redraws", [state.isEditing, redraws], [true, 1]);
  toggleEditing();
  fresh();
  characterStore.cycleAttackAbility(0);
  equal("cycling an attack's ability", state.character.attacks[0].ability, "dex");
  characterStore.cycleAttackAbility(0);
  equal("and back", state.character.attacks[0].ability, "str");
  characterStore.useOwnClass("Paladin");
  playStore.toggleSlot(3, 0);
  playStore.toggleSlot(3, 1);
  characterStore.setSlotTotal(3, 1);
  equal("lowering an own class's slots trims what's spent", state.play.slotsSpent[3], [0]);
  characterStore.setSlotTotal(3, 0);
  equal("zero slots removes the level", [3 in classes.slotTotals(state.character), state.play.slotsSpent[3]], [false, []]);
  characterStore.setSlotTotal(4, 1);
  equal("a new slot level", classes.slotTotals(state.character)[4], 1);
}

process.exit(report() ? 0 : 1);
