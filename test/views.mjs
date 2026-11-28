import {installDom, installStorage} from "./dom.mjs";
import {section, check, equal, report} from "./checks.mjs";

const els = installDom();
installStorage();

const {state, changes} = await import("../src/store/state.js");
const roster = await import("../src/store/roster.js");
const {hydrate} = roster;
const {newCharacter: newCharacterRule} = await import("../src/rules/newCharacter.js");
const {setField} = await import("../src/store/character.js");
const {withLevel, characterLevel} = await import("../src/rules/classes.js");
const {render} = await import("../src/views/app.js");
const {mountDrawer} = await import("../src/views/drawers/drawer.js");
const {loadSpellLibrary} = await import("../src/store/spellLibrary.js");
const {TRAY_CLOSE_MS, ROSTER_KEY, CHARACTER_KEY} = await import("../src/data/constants.js");
const {featuresOf} = await import("../src/rules/features.js");
const playStoreView = await import("../src/store/play.js");
const {openBackupDrawer} = await import("../src/views/drawers/backupDrawer.js");

mountDrawer(els.drawer, els.drawertitle, els.drawerbody, els.drawerclose, els.drawerback);
changes.subscribe(render);

const SHELL_DEFENSE = "mimic_tortle_shell-defense";
const DIVINE_SMITE = "srd_paladin_divine-smite";
const LAY_ON_HANDS = "srd_paladin_lay-on-hands";
const DIVINE_SENSE = "srd_paladin_divine-sense";
const EXTRA_ATTACK = "srd_paladin_extra-attack";
const libraryFeature = id => featuresOf(state.character).find(feature => feature.id === id);
const nodes = root => root.children.flatMap(child => [child, ...nodes(child)]);
const byText = (root, text) => nodes(root).find(node => node.tag === "button" && (node.textContent === text || node.attrs["aria-label"] === text));
const tap = (root, text) => byText(root, text).fire("click");
const drawerOpen = () => !els.drawer.hidden && !("closing" in els.drawer.dataset);
const hudText = className => els.hud.find(className)[0].textContent;
const settle = async () => { await loadSpellLibrary(); await new Promise(done => setTimeout(done, 0)); };
const sheetSpells = () => els.main.find("spell");
const pickNamed = name => els.drawerbody.find("pick").find(pick => pick.find("pick-name")[0].textContent === name);
const chooserNamed = label => els.main.find("banner-field").find(box => box.find("stat-label")[0].textContent === label).find("chooser")[0];
const bannerValue = label => els.main.find("banner-field").find(box => box.find("stat-label")[0].textContent.startsWith(label));

function fresh(){
  localStorage.clear();
  state.isEditing = false;
  state.openAttack = null;
  state.tray = null;
  els.drawer.hidden = true;
  delete els.drawer.dataset.closing;
  hydrate();
  render();
}

section("The sheet renders");
{
  fresh();
  equal("HUD shows the name", hudText("hud-name"), "Nawe Ironshell");
  equal("HUD shows AC and speed", [els.hud.find("hud-ac")[0].find("badge-value")[0].textContent, els.hud.find("hud-speed")[0].find("badge-value")[0].textContent], ["19", "30"]);
  equal("HUD shows HP", hudText("hp-text"), "106 / 106");
  equal("HUD shows a slot row per spell level", els.hud.find("hud-slot").length, 3);
  equal("the hit die reads as a die", els.main.find("banner-field").find(box => box.find("stat-label")[0].textContent === "Hit die").find("stat-value")[0].textContent, "d10");
  equal("six ability boxes", els.main.find("ability").length, 6);
  equal("six saves and eighteen skills", els.main.find("prof").length, 24);
  equal("every attack renders", els.main.find("attack").length, 4);
  equal("every feature renders", els.main.find("feature").length, 11);
  equal("spells list one per line under each level", [els.main.find("spell-level-name").map(name => name.textContent), els.main.find("spell-row").length],
    [["1st level", "2nd level", "3rd level"], 14]);
  equal("always-prepared spells get a gold seal for a bubble, explained in the legend", [els.main.find("spell-bubble").filter(bubble => bubble.dataset.always === "on").length,
    els.main.find("spell-legend-always")[0].textContent], [6, "● always"]);
  equal("the version shows at the bottom", els.main.find("app-version")[0].textContent.startsWith("Mimic v"), true);
  check("a notes box and drawing pad render", els.main.find("notes-text").length === 1 && els.main.find("notes-pad").length === 1);
}

section("HP buttons and the drag bar");
{
  fresh();
  const tapBar = () => {
    const bar = els.hud.find("hp-bar")[0];
    bar.fire("pointerdown", {clientX: 100});
    bar.fire("pointerup");
  };
  tapBar();
  check("a tap on the bar unrolls the HP scroll under it", els.hud.find("hp-steps").length === 1 && !drawerOpen());
  tap(els.hud, "−1");
  equal("−1 takes 1 HP and the scroll stays open", [state.play.hp, els.hud.find("hp-steps").length], [105, 1]);
  check("the bar shakes on a hit", els.hud.find("hp-bar")[0].classList.contains("hit"));
  tap(els.hud, "+5");
  equal("+5 heals up to the max", state.play.hp, 106);
  check("the bar flashes on a heal", els.hud.find("hp-bar")[0].classList.contains("healed"));
  tapBar();
  equal("tapping the bar again rolls it up", els.hud.find("tray")[0].dataset.motion, "close");
  state.tray = null;
  render();

  const bar = els.hud.find("hp-bar")[0];
  bar.clientWidth = 300;
  bar.fire("pointerdown", {clientX: 200});
  bar.fire("pointermove", {clientX: 50});
  equal("dragging previews the change", bar.find("hp-delta")[0].textContent, "−32");
  equal("the preview doesn't save yet", state.play.hp, 106);
  bar.fire("pointerup");
  equal("letting go applies it", state.play.hp, 74);
  const worn = els.hud.find("hp-bar")[0];
  equal("the bar wears with lost HP", worn.style["--wear"], "0.302");
  equal("cracks form at their HP levels", worn.find("hp-crack").map(crack => crack.dataset.on), ["on", "off", "off", "off", "off", "off"]);

  const again = els.hud.find("hp-bar")[0];
  again.fire("pointerdown", {clientX: 100});
  again.fire("pointermove", {clientX: 103});
  again.fire("pointerup");
  check("a tap opens the HP scroll", els.hud.find("amount-row").length === 1);
  const amount = els.hud.find("amount-row")[0].find("field-input")[0];
  amount.value = "2x0";
  amount.fire("input");
  equal("the amount takes digits only", amount.value, "20");
  equal("each outcome shows where you'd land", els.hud.find("outcome-result").map(result => result.textContent), ["→ 54", "→ 94", "+20"]);
  els.hud.find("outcome").find(button => button.find("outcome-word")[0].textContent === "Temp HP").fire("click");
  equal("temp HP applies and the scroll rolls up", [state.play.tempHp, hudText("hp-text"), els.hud.find("amount-row").length], [20, "74 / 106  +20", 0]);
  tapBar();
  els.hud.find("hp-max-change")[0].fire("click");
  els.hud.find("hp-max")[0].find("field-input")[0].value = "110";
  tap(els.hud.find("hp-max")[0], "Set");
  equal("the max can be changed from the foot", state.character.maxHp, 110);
}

section("The slip under the HP bar");
{
  fresh();
  playStoreView.adjustHp(-1);
  const slip = () => els.hud.find("notice")[0];
  const undoIcon = () => byText(els.hud, "Undo");
  equal("a change leaves no slip, just Undo ready in the HUD", [els.hud.find("notice").length, undoIcon().disabled, undoIcon().dataset.tone], [0, false, "blood"]);
  tap(els.hud, "Undo");
  equal("Undo puts it back and greys out", [state.play.hp, undoIcon().disabled], [106, true]);
  playStoreView.toggleCondition("poisoned");
  equal("a condition tap leaves no slip", els.hud.find("notice").length, 0);
  playStoreView.toggleCondition("poisoned");
  els.hud.find("hud-slot")[0].find("dot")[0].fire("click");
  equal("nor does an orb tap", [els.hud.find("notice").length, state.play.slotsSpent[1]], [0, [0]]);
  playStoreView.toggleCondition("concentrating");
  playStoreView.adjustHp(-1);
  equal("damage while concentrating asks for the save", [slip().find("notice-stamp-value")[0].textContent, slip().find("notice-bonus")[0].textContent], ["10", "+4"]);
  tap(slip(), "Lost");
  check("Lost drops Concentrating", !state.play.conditions.includes("concentrating"));
  playStoreView.toggleCondition("concentrating");
  playStoreView.adjustHp(-1);
  tap(slip(), "Held");
  equal("Held puts the slip away", els.hud.find("notice").length, 0);
}

section("Death saves appear at 0 HP");
{
  fresh();
  check("no death saves while standing", els.hud.find("hud-death").length === 0);
  const bar = els.hud.find("hp-bar")[0];
  bar.clientWidth = 300;
  bar.fire("pointerdown", {clientX: 300});
  bar.fire("pointermove", {clientX: -2000});
  bar.fire("pointerup");
  equal("dragging all the way left drops to 0", state.play.hp, 0);
  check("death saves take the slot row", els.hud.find("hud-death").length === 1 && els.hud.find("hud-slots").length === 0);
  const fallen = () => els.hud.find("hp-bar")[0];
  check("the bar shatters", fallen().classList.contains("shatter") && document.body.find("fx").some(fx => fx.dataset.kind === "fall"));
  equal("every crack is open and you're dying", [fallen().find("hp-crack").every(crack => crack.dataset.on === "on"), fallen().dataset.fate], [true, "dying"]);
  check("dropping to 0 knocks you unconscious", els.hud.find("tag").some(tag => tag.dataset.condition === "unconscious"));
  tap(els.hud, "Add a condition");
  els.hud.find("tray")[0].find("tag").find(tag => tag.textContent === "Unconscious").fire("click");
  check("it can't be taken off while at 0, and says why", els.hud.find("hud-status")[0].find("tag").some(tag => tag.textContent === "Unconscious")
    && els.hud.find("tray-rule-text")[0].textContent.startsWith("From dropping to 0 HP."));
  state.tray = null;
  state.play = {...state.play, deathSaves: {successes: 3, failures: 0}};
  render();
  equal("three successes steady the bar", fallen().dataset.fate, "stable");
  state.play = {...state.play, deathSaves: {successes: 1, failures: 3}};
  render();
  equal("three failures and it goes dark", fallen().dataset.fate, "dead");
}

section("The aura seal on the saves");
{
  fresh();
  const saves = () => els.main.find("frame").find(frame => frame.find("frame-label")[0].textContent === "Saving throws");
  const seal = () => saves().find("seal")[0];
  equal("the saves box glows with a +3 aura seal", [saves().dataset.seal, seal().textContent, seal().dataset.lit], ["lit", "+3Aura", "on"]);
  equal("the save numbers stay as written", saves().find("prof-value")[2].textContent, "+4");
  playStoreView.adjustHp(-200);
  equal("dropping to 0 HP puts the aura out", [saves().dataset.seal, seal().dataset.lit], ["out", "off"]);
  check("other boxes have no seal", !("seal" in els.main.find("frame").find(frame => frame.find("frame-label")[0].textContent === "Skills").dataset));
}

section("Roll marks");
{
  fresh();
  const frame = label => els.main.find("frame").find(one => one.find("frame-label")[0].textContent === label);
  const marksIn = node => node.find("dice-mark").map(mark => mark.dataset.roll);
  const initiative = () => els.main.find("combat-box").find(box => box.find("stat-label")[0].textContent === "Initiative");
  const spellAttack = () => els.main.find("spell-stat").find(box => box.find("stat-label")[0].textContent === "Attack");
  check("no marks on a fresh sheet", els.main.find("dice-mark").length === 0 && els.main.find("foes-note").length === 0);
  playStoreView.toggleCondition("poisoned");
  equal("poisoned marks the skills once, not every row", [marksIn(frame("Skills").find("frame-label")[0]), frame("Skills").find("prof").flatMap(marksIn)], [["dis"], []]);
  equal("and initiative, the attack column and the spell attack", [marksIn(initiative()), marksIn(els.main.find("attack-top")[0]), marksIn(spellAttack())], [["dis"], ["dis"], ["dis"]]);
  equal("the saves stay clear", marksIn(frame("Saving throws")), []);
  playStoreView.toggleCondition("poisoned");
  playStoreView.toggleActive(SHELL_DEFENSE);
  const saveRows = () => frame("Saving throws").find("prof").map(row => [row.find("prof-name")[0].textContent, marksIn(row)[0] || null]);
  equal("shell defense marks only the saves it changes", saveRows().filter(([, roll]) => roll), [["Strength", "adv"], ["Dexterity", "dis"], ["Constitution", "adv"]]);
  equal("prone warns about foes up close", els.main.find("foes-note")[0].textContent, "Near foes adv.");
  playStoreView.toggleActive(SHELL_DEFENSE);
  playStoreView.setExhaustion(3);
  equal("exhaustion 3 marks the saves once", [marksIn(frame("Saving throws").find("frame-label")[0]), frame("Saving throws").find("prof").flatMap(marksIn)], [["dis"], []]);
}

section("Hit dice are a rack of the character's die");
{
  fresh();
  const dice = () => els.main.find("dice-rack")[0].find("die");
  equal("one d10 per level, all ready", [dice().length, dice().every(die => die.dataset.die === "d10" && die.dataset.on === "on")], [10, true]);
  dice()[0].fire("click");
  equal("tapping a ready die spends the last one, which rolls away and leaves a ghost", [state.play.hitDiceSpent, dice()[9].dataset.on, dice()[9].dataset.motion], [1, "off", "out"]);
  dice()[9].fire("click");
  equal("tapping the ghost brings it back, dropping in", [state.play.hitDiceSpent, dice()[9].dataset.on, dice()[9].dataset.motion], [0, "on", "in"]);
  render();
  equal("a later redraw doesn't replay it", dice()[9].dataset.motion, "still");
}

section("Inspiration is a gold d20");
{
  fresh();
  const token = () => els.main.find("inspiration-token")[0].find("die")[0];
  equal("without inspiration it's a ghost outline", [token().dataset.die, token().dataset.on, token().dataset.motion], ["d20", "off", "still"]);
  token().parentNode.parentNode.fire("click");
  equal("gaining it drops the die in", [state.play.inspiration, token().dataset.on, token().dataset.motion], [true, "on", "in"]);
  token().parentNode.parentNode.fire("click");
  equal("spending it rolls the die away", [state.play.inspiration, token().dataset.on, token().dataset.motion], [false, "off", "out"]);
  render();
  equal("a later redraw doesn't replay it", token().dataset.motion, "still");
}

section("Backup sits folded at the bottom");
{
  fresh();
  state.isBackupOpen = false;
  render();
  const box = () => els.main.find("backup")[0];
  equal("it starts folded, saying when you last saved", [box().dataset.open, box().find("backup-when")[0].textContent, els.main.find("backup-actions").length], ["off", "Never saved", 0]);
  box().find("backup-toggle")[0].fire("click");
  equal("a tap unfolds Save and Load", box().find("backup-actions")[0].children.map(button => button.textContent), ["Save a backup", "Load a backup"]);
  openBackupDrawer(null);
  check("a stray file is turned away without changes", drawerOpen() && els.drawerbody.find("drawer-warn")[0].textContent.startsWith("This file isn't a Mimic backup"));
  const backup = {savedAt: "2026-11-20T18:00:00.000Z", characterId: state.roster.activeId, character: withLevel(state.character, 11), play: state.play, notes: state.notes};
  openBackupDrawer(backup);
  equal("one of your characters shows who's here and who's in the file", els.drawerbody.find("character-card-meta").map(meta => meta.textContent), ["Paladin 10 · on this phone now", "Paladin 11 · backup from Nov 20, 2026"]);
  tap(els.drawerbody, "Replace with the backup");
  equal("replacing loads it in place", [characterLevel(state.character), state.roster.ids.length], [11, 1]);
  openBackupDrawer({...backup, characterId: null});
  equal("anyone else is offered as a new character, with nothing to replace", [els.drawerbody.find("character-card").length, els.drawerbody.find("drawer-warn").length], [1, 0]);
  tap(els.drawerbody, "Add to your characters");
  equal("adding puts them on the roster", state.roster.ids.length, 2);
  state.isBackupOpen = false;
}

section("Characters open from the name");
{
  fresh();
  const rows = () => els.drawerbody.find("swipe");
  const nameOf = row => row.find("pick-name")[0].textContent;
  els.hud.find("hud-name")[0].fire("click");
  equal("tapping the name lists your one character, marked as playing, with the swipe hint", [drawerOpen(), els.drawertitle.textContent, rows().map(nameOf),
    els.drawerbody.find("toggle-stamp").map(stamp => stamp.textContent), els.drawerbody.find("drawer-hint")[0].textContent],
    [true, "Characters", ["Nawe Ironshell"], ["Playing"], "Swipe a character left to copy or delete it."]);
  equal("a lone character can be copied but not deleted", rows()[0].find("swipe-actions")[0].children.map(button => button.attrs["aria-label"]), ["Duplicate"]);
  setField("name", "Brindle Ashfoot");
  tap(els.drawerbody, "New character");
  const draftField = label => els.drawerbody.find("banner-field").find(box => box.find("stat-label")[0].textContent === label);
  equal("New character asks for a name, class, level and race, and can't create until both picks are made",
    [els.drawertitle.textContent, els.drawerbody.find("stat-label").map(label => label.textContent), byText(els.drawerbody, "Create").disabled],
    ["New character", ["Character name", "Class", "Level", "Race"], true]);
  const typeInto = (label, value) => {
    const input = draftField(label).find("field-input")[0];
    input.value = value;
    input.fire("input");
  };
  typeInto("Character name", "Sister Maren");
  typeInto("Level", "5");
  draftField("Class").find("chooser")[0].fire("click");
  pickNamed("Cleric").fire("click");
  equal("a pick returns to the form and keeps what was typed", [els.drawertitle.textContent, draftField("Class").find("chooser-name")[0].textContent,
    draftField("Character name").find("field-input")[0].value, draftField("Level").find("field-input")[0].value], ["New character", "Cleric", "Sister Maren", "5"]);
  draftField("Race").find("chooser")[0].fire("click");
  pickNamed("Human").fire("click");
  equal("with both picks it says what you start with", els.drawerbody.find("drawer-hint")[0].textContent.startsWith("Cleric 5 starts with 28 max HP before your CON modifier and "), true);
  tap(els.drawerbody, "Create");
  equal("Create adds them, plays them and opens the sheet for editing", [drawerOpen(), hudText("hud-name"), state.roster.ids.length, els.main.dataset.editing],
    [false, "Sister Maren", 2, "on"]);
  els.hud.find("hud-name")[0].fire("click");
  equal("both are listed, with the swipe hint", [rows().map(nameOf), els.drawerbody.find("drawer-hint").length], [["Brindle Ashfoot", "Sister Maren"], 1]);
  const brindle = rows()[0];
  brindle.fire("pointerdown", {clientX: 300, clientY: 10, pointerId: 1});
  brindle.fire("pointermove", {clientX: 290, clientY: 40, pointerId: 1});
  brindle.fire("pointerup", {clientX: 290, clientY: 40, pointerId: 1});
  equal("a mostly vertical drag is a scroll, not a swipe", brindle.dataset.open, "off");
  brindle.fire("pointerdown", {clientX: 300, clientY: 10, pointerId: 1});
  brindle.fire("pointermove", {clientX: 230, clientY: 14, pointerId: 1});
  brindle.fire("pointerup", {clientX: 230, clientY: 14, pointerId: 1});
  brindle.find("pick")[0].fire("click");
  equal("swiping left opens the row, and the click that ends the swipe doesn't switch", [brindle.dataset.open, hudText("hud-name")], ["on", "Sister Maren"]);
  brindle.find("pick")[0].fire("click");
  equal("tapping an open row closes it", [brindle.dataset.open, hudText("hud-name")], ["off", "Sister Maren"]);
  brindle.find("pick")[0].fire("click");
  equal("tapping a closed row switches to that character", [drawerOpen(), hudText("hud-name")], [false, "Brindle Ashfoot"]);
  els.hud.find("hud-name")[0].fire("click");
  tap(rows()[1], "Delete");
  equal("Delete asks first, saying what goes", [els.drawertitle.textContent, els.drawerbody.find("character-card-name")[0].textContent,
    els.drawerbody.find("character-card-meta")[0].textContent], ["Delete a character", "Sister Maren", "Cleric 5 · never backed up"]);
  tap(els.drawerbody, "Keep");
  equal("Keep goes back to the list untouched", [els.drawertitle.textContent, rows().length], ["Characters", 2]);
  tap(rows()[1], "Delete");
  tap(els.drawerbody, "Delete for good");
  equal("deleting returns to a shorter list", [els.drawertitle.textContent, rows().map(nameOf), state.roster.ids.length], ["Characters", ["Brindle Ashfoot"], 1]);
  tap(rows()[0], "Duplicate");
  equal("Duplicate puts a copy right under the original and stays in the drawer", [drawerOpen(), rows().map(nameOf), hudText("hud-name")],
    [true, ["Brindle Ashfoot", "Brindle Ashfoot (copy)"], "Brindle Ashfoot"]);
  equal("each row now offers copy and delete as icons", rows()[0].find("swipe-actions")[0].children.map(button => [button.attrs["aria-label"], button.dataset.icon]),
    [["Duplicate", "copy"], ["Delete", "trash"]]);
}

section("A character the app can't read");
{
  fresh();
  const plantOldCharacter = (id, isActive) => {
  const saved = JSON.parse(localStorage.getItem(ROSTER_KEY));
  localStorage.setItem(CHARACTER_KEY + "." + id, JSON.stringify({name: "Old Nawe", className: "Paladin", level: 10, race: "Tortle", scores: {str: 20}, features: []}));
  localStorage.setItem(ROSTER_KEY, JSON.stringify({activeId: isActive ? id : saved.activeId, ids: [...saved.ids, id]}));
};
  plantOldCharacter("0ld", false);
  hydrate();
  render();
  els.hud.find("hud-name")[0].fire("click");
  const unreadable = () => els.drawerbody.find("swipe")[1];
  equal("the Characters drawer still lists everyone, marking the unreadable one", [els.drawerbody.find("pick-name").map(name => name.textContent)],
    [["Nawe Ironshell", "Can't read this character"]]);
  unreadable().find("pick")[0].fire("click");
  equal("tapping it doesn't try to load it", [drawerOpen(), hudText("hud-name")], [true, "Nawe Ironshell"]);
  tap(unreadable(), "Delete");
  equal("Delete still asks first", [els.drawertitle.textContent, els.drawerbody.find("drawer-hint")[0].textContent], ["Delete a character", "Can't read this character"]);
  tap(els.drawerbody, "Delete for good");
  equal("and removes it", els.drawerbody.find("pick-name").map(name => name.textContent), ["Nawe Ironshell"]);
}

section("A character saved before newer fields existed");
{
  fresh();
  const key = CHARACTER_KEY + "." + state.roster.activeId;
  const {appearance, allies, backstory, treasure, ...older} = JSON.parse(localStorage.getItem(key));
  localStorage.setItem(key, JSON.stringify(older));
  const playKey = key.replace(CHARACTER_KEY, "mimic.play.v1");
  const {concentratingOn, ...olderPlay} = JSON.parse(localStorage.getItem(playKey));
  localStorage.setItem(playKey, JSON.stringify(olderPlay));
  hydrate();
  render();
  equal("it still draws the HUD and the Story chapter, with blanks for what it never had",
    [els.hud.find("hud-name")[0].textContent, els.main.find("details-fields")[0].find("stat-value").map(value => value.textContent), state.play.concentratingOn],
    ["Nawe Ironshell", ["", "", "", "", "", ""], null]);
}

section("Chapter tabs in the HUD");
{
  fresh();
  const tabs = () => els.hud.find("chapter-tab");
  equal("one tab per chapter, the first underlined", [tabs().map(tab => tab.textContent), tabs()[0].dataset.on],
    [["Stats", "Skills", "Attacks", "Spells", "Features", "Gear", "Story"], "on"]);
  window.scrolls = [];
  tabs().find(tab => tab.textContent === "Spells").fire("click");
  equal("tapping one scrolls there and underlines it", [window.scrolls.length, tabs().find(tab => tab.dataset.on === "on").textContent], [1, "Spells"]);
  render();
  equal("the underline survives a redraw", tabs().find(tab => tab.dataset.on === "on").textContent, "Spells");
  state.character = {...state.character, spellcasting: null, hiddenFeatures: [...state.character.hiddenFeatures, DIVINE_SMITE]};
  render();
  check("no spellcasting, no Spells tab", !tabs().some(tab => tab.textContent === "Spells"));
}

section("Shell Defense");
{
  fresh();
  tap(els.main, "Withdraw");
  equal("AC goes to 23 in the HUD", els.hud.find("hud-ac")[0].find("badge-value")[0].textContent, "23");
  equal("the AC badge is marked as changed", els.hud.find("hud-ac")[0].dataset.changed, "on");
  equal("speed goes to 0", els.hud.find("hud-speed")[0].find("badge-value")[0].textContent, "0");
  check("prone shows as a tag", els.hud.find("tag").some(tag => tag.textContent === "Prone"));
  const shell = () => els.main.find("feature").find(item => item.find("feature-name")[0].textContent === "Shell Defense");
  equal("the shell clenches, the card says Withdrawn and offers Emerge, and AC shows its +4",
    [shell().find("toggle-token")[0].dataset.motion, shell().find("toggle-stamp")[0].textContent, shell().find("toggle-label")[0].textContent, els.hud.find("badge-tag")[0].textContent],
    ["close", "Withdrawn", "Emerge", "+4"]);
  check("withdrawing darkens the edges for a moment", document.body.find("fx").some(fx => fx.dataset.kind === "withdraw"));
  tap(els.main, "Emerge");
  equal("emerging restores AC, opens the shell and clears the stamp", [els.hud.find("hud-ac")[0].find("badge-value")[0].textContent, shell().find("toggle-token")[0].dataset.motion,
    shell().find("toggle-stamp").length, els.hud.find("badge-tag").length], ["19", "open", 0, 0]);
  const plain = state.character.features.map(feature => feature.id === SHELL_DEFENSE
    ? {id: SHELL_DEFENSE, tracker: {kind: "toggle", onLabel: "Emerge", offLabel: "Withdraw", effects: libraryFeature(SHELL_DEFENSE).tracker.effects}} : feature);
  state.character = {...state.character, features: plain};
  render();
  tap(els.main, "Withdraw");
  equal("a toggle saved without a token or stamp is a plain button, and still works",
    [shell().find("toggle-token").length, shell().find("toggle-stamp").length, byText(shell(), "Emerge").dataset.chosen, els.hud.find("hud-ac")[0].find("badge-value")[0].textContent],
    [0, 0, "on", "23"]);
}

section("The condition tray");
{
  fresh();
  const tray = () => els.hud.find("tray")[0];
  const trayChip = name => tray().find("tag").find(tag => tag.textContent === name);
  const statusTags = () => els.hud.find("hud-status")[0].find("tag").filter(tag => tag.dataset.condition).map(tag => tag.textContent);
  const rule = part => tray().find("tray-rule-" + part)[0].textContent;
  tap(els.hud, "Add a condition");
  equal("+ unrolls the tray in the HUD", tray().dataset.motion, "open");
  equal("no drawer covers the HUD", drawerOpen(), false);
  equal("it lists every condition", tray().find("tag").length, 15);
  trayChip("Poisoned").fire("click");
  equal("tapping one adds it to the status line", statusTags(), ["Poisoned"]);
  equal("the tray stays open without unrolling again", tray().dataset.motion, "still");
  equal("and says what it does", rule("name"), "Poisoned");
  trayChip("Poisoned").fire("click");
  equal("tapping it again takes it off", statusTags(), []);
  tray().find("tray-exhaustion")[0].find("dot")[1].fire("click");
  equal("tapping the second exhaustion dot in the tray sets level 2", state.play.exhaustion, 2);
  equal("exhaustion shows as a chip", els.hud.find("tag-exh")[0].find("exh-pip").map(pip => pip.dataset.on).join(" "), "on on off off off off");
  equal("speed halves in the HUD", els.hud.find("hud-speed")[0].find("badge-value")[0].textContent, "15");
  equal("the tray explains the level", rule("name"), "Exhaustion 2");
  tap(els.main, "Withdraw");
  trayChip("Prone").fire("click");
  check("a condition from a feature stays on", statusTags().includes("Prone") && rule("text").startsWith("From an active feature."));
  tap(els.main, "Emerge");
  trayChip("Charmed").fire("click");
  tap(tray(), "Close");
  equal("Close rolls it up", tray().dataset.motion, "close");
  await new Promise(done => setTimeout(done, TRAY_CLOSE_MS));
  equal("and then it's gone", els.hud.find("tray").length, 0);
  els.hud.find("hud-status")[0].find("tag").find(tag => tag.dataset.condition === "charmed").fire("click");
  equal("tapping a chip in the status line opens the tray to its rules", rule("name"), "Charmed");
}

section("The sheet is locked until you tap Edit");
{
  fresh();
  check("pen fields are plain text outside edit mode", els.main.find("ability")[0].find("field-input").length === 0 && els.main.find("banner-name").length === 1);
  const athletics = () => els.main.find("prof").find(row => row.find("prof-name")[0].textContent === "Athletics");
  check("proficiency bubbles are locked", athletics().find("dot")[0].disabled);
  check("pencil things still work: coins are editable", els.main.find("coin")[0].find("field-input").length === 1);
  check("pencil things still work: hit dice", !els.main.find("dice-rack")[0].find("die")[0].disabled);
}

section("Pencil fields are always writable");
{
  fresh();
  const equipment = els.main.find("ruled")[0].find("field-input")[0];
  check("equipment is a ruled box you can write in", equipment.value.startsWith("Explorer's pack"));
  equipment.value = "Rope\n\nTorch  ";
  equipment.fire("input");
  equal("lists save one item per line", state.character.equipment, ["Rope", "Torch"]);
  const languages = els.main.find("ruled")[1].find("field-input")[0];
  languages.value = "Common, Aquan, Orc, Sylvan";
  languages.fire("input");
  equal("so do languages", state.character.otherProficiencies, ["Common, Aquan, Orc, Sylvan"]);

  const gold = els.main.find("coin")[3].find("field-input")[0];
  gold.value = "250";
  gold.fire("input");
  equal("coins save as you type", state.character.coins.gp, 250);
}

section("Attack rows");
{
  fresh();
  const trident = els.main.find("attack")[0];
  equal("name, to-hit with its ability, damage with its type", [trident.find("attack-name")[0].textContent, trident.find("attack-bonus")[0].textContent,
    trident.find("attack-ability")[0].textContent, trident.find("attack-dice")[0].textContent, trident.find("damage-type")[0].dataset.type], ["Trident +1", "+10", "STR", "1d6+8", "P"]);
  equal("Extra Attack shows on top", els.main.find("attack-count")[0].textContent, "2 attacks per Attack action");
  state.character = {...state.character, attacks: [{...state.character.attacks[0], damageType: "fire"}], hiddenFeatures: [...state.character.hiddenFeatures, EXTRA_ATTACK]};
  render();
  equal("other damage types show as a word", [els.main.find("damage-type")[0].dataset.type, els.main.find("damage-type")[0].textContent], ["word", "fire"]);
  equal("one attack per action needs no line", els.main.find("attack-top").length, 0);
}

section("Attacks open in place");
{
  fresh();
  els.main.find("attack")[1].fire("click");
  equal("tapping an attack opens its editor", els.main.find("attack-edit").length, 1);
  const card = els.main.find("attack-edit")[0];
  const magic = card.find("field-input")[1];
  magic.value = "1";
  magic.fire("input");
  card.find("btn").find(button => button.textContent === "STR").fire("click");
  equal("the ability button cycles", state.character.attacks[1].ability, "dex");
  tap(els.main.find("attack-edit")[0], "Done");
  equal("Done closes it with the new numbers", [els.main.find("attack")[1].find("attack-bonus")[0].textContent, els.main.find("attack")[1].find("attack-ability")[0].textContent], ["+5", "DEX"]);
  const before = state.character.attacks.length;
  tap(els.main, "+ Add an attack");
  equal("a new attack opens ready to fill in", [state.character.attacks.length, els.main.find("attack-edit").length], [before + 1, 1]);
  tap(els.main, "Remove");
  equal("removing an attack", [state.character.attacks.length, els.main.find("attack-edit").length], [before, 0]);
}

section("Edit mode");
{
  fresh();
  tap(els.hud, "Edit");
  equal("the quill turns solid", byText(els.hud, "Done editing").dataset.chosen, "on");
  equal("the sheet is marked as editing", els.main.dataset.editing, "on");
  check("an editing hint shows", els.main.find("edit-hint").length === 1);

  const strength = els.main.find("ability")[0].find("field-input")[0];
  strength.value = "14";
  strength.fire("input");
  equal("typing a score saves it", state.character.scores.str, 14);
  equal("its modifier updates in place", els.main.find("ability-mod")[0].textContent, "+2");
  check("typing doesn't redraw the sheet", els.main.find("ability")[0].find("field-input")[0] === strength);
  strength.value = "";
  strength.fire("input");
  equal("a half-typed score doesn't save", state.character.scores.str, 14);

  const name = els.main.find("banner")[0].find("field-input")[0];
  name.value = "Shelly";
  name.fire("input");
  const athletics = () => els.main.find("prof").find(row => row.find("prof-name")[0].textContent === "Athletics");
  athletics().find("dot")[0].fire("click");
  equal("bubbles toggle in edit mode", state.character.skillProficiencies.includes("athletics"), false);
  equal("tapping a button redraws with the new numbers", athletics().find("prof-value")[0].textContent, "+2");

  const slotsLabel = () => els.main.find("stat-label").map(label => label.textContent).find(label => label.startsWith("Slots per level"));
  equal("an SRD class's slots follow its table, with nothing to type", [slotsLabel(), els.main.find("slot-total").length], ["Slots per level · from Paladin 10", 0]);
  chooserNamed("Class").fire("click");
  pickNamed("Other…").fire("click");
  const typed = els.drawerbody.find("field-input")[0];
  typed.value = "Oathbound";
  typed.fire("input");
  tap(els.drawerbody, "Use this");
  equal("an own class keeps the slots it had and lets you type them", [slotsLabel(), els.main.find("slot-total").length], ["Slots per level", 4]);
  const level4 = els.main.find("slot-total").find(box => box.find("spell-hex")[0].textContent === "4").find("field-input")[0];
  level4.value = "1";
  level4.fire("input");

  tap(els.hud, "Done editing");
  equal("Done leaves edit mode", [els.main.dataset.editing, hudText("hud-name")], ["off", "Shelly"]);
  check("and the sheet shows plain text again", els.main.find("banner-name").length === 1);
  equal("a new slot level reaches the HUD", els.hud.find("hud-slot").length, 4);
}

section("Class and race pickers");
{
  fresh();
  tap(els.hud, "Edit");
  equal("in edit mode Class, Subclass and Race are pickers that say where they come from",
    ["Class", "Subclass", "Race"].map(label => [chooserNamed(label).find("chooser-name")[0].textContent, chooserNamed(label).find("chooser-tag")[0].textContent]),
    [["Paladin", "SRD ▸"], ["Oath of the Ancients", "your own ▸"], ["Tortle", "your own ▸"]]);
  equal("an SRD class's hit die is locked and says why", bannerValue("Hit die").find("stat-label")[0].textContent, "Hit die · from Paladin");
  chooserNamed("Class").fire("click");
  equal("the class drawer lists the SRD classes, marks yours, and ends with Other",
    [els.drawertitle.textContent, els.drawerbody.find("pick").length, pickNamed("Paladin").dataset.on, pickNamed("Wizard").find("pick-effect")[0].textContent],
    ["Class", 13, "on", "d6 hit die · full caster"]);
  pickNamed("Wizard").fire("click");
  equal("picking one closes the drawer and fills in hit die and slots", [drawerOpen(), chooserNamed("Class").find("chooser-name")[0].textContent,
    bannerValue("Hit die").find("stat-value")[0].textContent, els.hud.find("hud-slot").length], [false, "Wizard", "d6", 5]);
  chooserNamed("Subclass").fire("click");
  equal("the subclass drawer offers your class's SRD subclass", els.drawerbody.find("pick-name").map(name => name.textContent), ["School of Evocation", "Other…"]);
  pickNamed("School of Evocation").fire("click");
  chooserNamed("Race").fire("click");
  pickNamed("Hill Dwarf").fire("click");
  equal("an SRD race sets the speed, locked while editing", [hudText("hud-speed"), els.main.find("combat-box")[1].find("stat-label")[0].textContent], ["25speed", "Speed · from Hill Dwarf"]);
  chooserNamed("Race").fire("click");
  pickNamed("Other…").fire("click");
  tap(els.drawerbody, "Back to the list");
  equal("Back returns to the list", els.drawerbody.find("pick").length, 10);
  pickNamed("Other…").fire("click");
  const typed = els.drawerbody.find("field-input")[0];
  typed.value = "Tortle";
  typed.fire("input");
  tap(els.drawerbody, "Use this");
  equal("an own race keeps the speed and lets you type it", [chooserNamed("Race").find("chooser-tag")[0].textContent, els.main.find("combat-box")[1].find("field-input").length], ["your own ▸", 1]);
  tap(els.hud, "Done editing");
  equal("out of edit mode they read as plain text", ["Class", "Subclass", "Race", "Hit die"].map(label => bannerValue(label).find("stat-value")[0].textContent),
    ["Wizard", "School of Evocation", "Tortle", "d6"]);
}

section("Feature cards, the full rule, and editing features");
{
  fresh();
  const card = name => els.main.find("feature").find(item => item.find("feature-name")[0].textContent === name);
  equal("an SRD card shows its summary and offers the full rule; one of our own doesn't",
    [card("Lay on Hands").find("feature-more").length, card("Shell Defense").find("feature-more").length], [1, 0]);
  card("Lay on Hands").find("feature-more")[0].fire("click");
  equal("the full rule opens in a drawer with its source", [els.drawertitle.textContent, els.drawerbody.find("text-para")[0].textContent.startsWith("Your blessed touch"),
    els.drawerbody.find("text-foot")[0].textContent], ["Lay on Hands", true, "System Reference Document 5.1"]);
  tap(els.hud, "Edit");
  equal("in edit mode class features offer Hide and your own extras Remove", [byText(card("Divine Sense"), "Hide") !== undefined, byText(card("Shell Defense"), "Remove") !== undefined], [true, true]);
  tap(card("Divine Sense"), "Hide");
  equal("hiding takes the card off and lists it to bring back", [card("Divine Sense"), byText(els.main.find("feature-tools")[0], "Divine Sense") !== undefined], [undefined, true]);
  tap(els.main.find("feature-tools")[0], "Divine Sense");
  check("tapping it brings it back", card("Divine Sense") !== undefined);
  tap(card("Hold Breath"), "Remove");
  check("Remove takes an extra off the sheet", card("Hold Breath") === undefined);
  tap(els.main, "+ Add a feature");
  equal("the picker opens on your class, listing what you don't have", [els.drawertitle.textContent, byText(els.drawerbody, "Paladin").dataset.chosen,
    pickNamed("Improved Divine Smite").find("pick-effect")[0].textContent], ["Add a feature", "on", "Paladin 11 · SRD"]);
  const search = els.drawerbody.find("field-input")[0];
  search.value = "darkvision";
  search.fire("input");
  equal("searching your class finds nothing for darkvision", els.drawerbody.find("pick-name").map(name => name.textContent), ["Write your own…"]);
  tap(els.drawerbody, "Races");
  els.drawerbody.find("field-input")[0].value = "darkvision";
  els.drawerbody.find("field-input")[0].fire("input");
  pickNamed("Darkvision").fire("click");
  equal("picking one adds it and closes the picker", [drawerOpen(), card("Darkvision") !== undefined], [false, true]);
  tap(els.main, "+ Add a feature");
  pickNamed("Write your own…").fire("click");
  const [nameField, textField] = els.drawerbody.find("field-input");
  nameField.value = "Lucky Coin";
  nameField.fire("input");
  textField.value = "Once a day, reroll a 1.";
  textField.fire("input");
  tap(els.drawerbody, "Add it");
  equal("your own feature lands on the sheet with Remove", [card("Lucky Coin").find("feature-text")[0].textContent, byText(card("Lucky Coin"), "Remove") !== undefined],
    ["Once a day, reroll a 1.", true]);
}

section("Preparing spells");
{
  fresh();
  const counts = () => els.main.find("spell-count").map(count => count.textContent);
  const row = name => els.main.find("spell-row").find(item => item.find("spell")[0].textContent === name);
  equal("the budget shows prepared against the limit, with a legend", [counts(), els.main.find("spell-legend").length], [["Prepared 8 of 8"], 1]);
  row("Revivify").find("spell-bubble")[0].fire("click");
  equal("tapping a bubble unprepares the spell, greys it and updates the count",
    [counts(), row("Revivify").find("spell-bubble")[0].dataset.on, row("Revivify").find("spell")[0].dataset.ready], [["Prepared 7 of 8"], "off", "off"]);
  equal("an Oath spell's bubble is filled and can't be tapped", [row("Misty Step").find("spell-bubble")[0].dataset.always, row("Misty Step").find("spell-bubble")[0].disabled], ["on", true]);
  row("Revivify").find("spell-bubble")[0].fire("click");
  state.character = {...state.character, spellcasting: {spells: [...state.character.spellcasting.spells, {id: null, name: "Bless", level: 1, isAlwaysPrepared: false, isPrepared: true, text: ""}]}};
  render();
  equal("going over the limit marks the count", els.main.find("spell-count")[0].dataset.over, "on");
  row("Revivify").find("spell")[0].fire("click");
  await settle();
  check("tapping a name still opens the spell", drawerOpen() && els.drawertitle.textContent.includes("Revivify"));
}

section("The Story chapter");
{
  fresh();
  const frame = label => els.main.find("frame-label").find(caption => caption.textContent === label).parentNode;
  equal("the details strip shows page 2's top line", els.main.find("details-fields")[0].find("stat-value").map(value => value.textContent),
    ["28", "5'8\"", "412 lbs", "Blue/Gray", "Brown/Green", "n/a"]);
  equal("with no pictures it says so and offers to add one", [frame("Character appearance").find("story-empty").length, byText(frame("Character appearance"), "+ Add a picture") !== undefined], [1, true]);
  state.portraits = ["data:image/jpeg;base64,AAA", "data:image/jpeg;base64,BBB"];
  render();
  equal("pictures swipe in a carousel with a dot each", [frame("Character appearance").find("carousel-slide").length, frame("Character appearance").find("carousel-dot").map(dot => dot.dataset.on)],
    [2, ["on", "off"]]);
  check("removing is only offered while editing", byText(frame("Character appearance"), "Remove this one") === undefined);
  const story = () => frame("Character backstory").find("story-body")[0];
  const toggle = () => frame("Character backstory").find("feature-more")[0];
  equal("the backstory is rolled up to its opening, every paragraph already set in the same type",
    [story().dataset.open, story().find("story-text").length, story().find("story-text")[0].textContent.startsWith("Born on a small uncharted island"), toggle().textContent],
    ["off", 20, true, "Read more ▾"]);
  toggle().fire("click");
  equal("unrolling opens it in place to read, with no box to type in", [story().dataset.open, frame("Character backstory").find("field-input").length, toggle().textContent],
    ["on", 0, "Close ▴"]);
  equal("it grows smoothly from the rolled-up height to the full one", story().style.maxHeight, "0px");
  toggle().fire("click");
  equal("rolling it up closes it again", story().dataset.open, "off");
  tap(els.hud, "Edit");
  equal("with the quill on, the backstory is a box to write in", frame("Character backstory").find("field-input").length, 1);
  tap(frame("Character appearance"), "Remove this one");
  equal("in edit mode a picture can be removed", state.portraits, ["data:image/jpeg;base64,BBB"]);
  equal("allies and treasure are ruled lists", [frame("Allies & organizations").find("ruled").length, frame("Treasure").find("ruled").length], [1, 1]);
}

section("The sheet knows what affects what");
{
  fresh();
  els.hud.find("tag")[0].fire("click");
  const chip = key => els.hud.find("tray-chips")[0].find("tag").find(tag => tag.dataset.condition === key);
  equal("Frightened is struck out in the tray", [chip("frightened").dataset.immune, chip("frightened").dataset.locked], ["on", "on"]);
  chip("frightened").fire("click");
  equal("tapping it says why, in the book's words, and doesn't add it",
    [els.hud.find("tray-rule-text")[0].textContent, state.play.conditions.includes("frightened")], ["You can't be frightened while you are conscious · Aura of Courage", false]);
  fresh();
  els.hud.find("hp-bar")[0].fire("pointerdown", {clientX: 10, pointerId: 1});
  els.hud.find("hp-bar")[0].fire("pointerup", {clientX: 10, pointerId: 1});
  equal("the HP scroll lists what you resist", els.hud.find("hp-resist-item").map(item => item.textContent), ["Resistance to damage from spells · Aura of Warding"]);
  const amount = els.hud.find("amount-row")[0].find("field-input")[0];
  amount.value = "23";
  amount.fire("input");
  tap(els.hud.find("hp-resist")[0], "Halve it");
  equal("Halve it halves the amount, rounding down, and the outcome follows", [amount.value, els.hud.find("outcome-result")[0].textContent], ["11", "→ 95"]);
  equal("nothing is taken until you choose", state.play.hp, 106);
  fresh();
  playStoreView.toggleCondition("concentrating");
  playStoreView.toggleCondition("stunned");
  equal("being stunned ends concentration with a slip saying so", [els.hud.find("notice-title")[0].textContent, els.hud.find("notice-label")[0].textContent], ["Concentration lost", "Stunned"]);
  tap(els.hud, "OK");
  equal("OK clears it", els.hud.find("notice").length, 0);
  fresh();
  state.character = {...state.character, features: [...state.character.features, {id: "srd_barbarian_rage"}]};
  render();
  const rage = () => els.main.find("feature").find(item => item.find("feature-name")[0].textContent === "Rage");
  equal("Rage is a switch with its uses beside it", [byText(rage(), "Rage") !== undefined, rage().find("dot").length], [true, 4]);
  tap(rage(), "Rage");
  equal("switching it on stamps it Raging and offers End rage", [rage().find("toggle-stamp")[0].textContent, byText(rage(), "End rage") !== undefined], ["Raging", true]);
  els.main.find("spell-row").find(row => row.find("spell")[0].textContent === "Moonbeam").find("spell")[0].fire("click");
  await settle();
  equal("while raging, casting is blocked and the drawer says why", [els.drawerbody.find("chip-row")[0].children.every(button => button.disabled),
    els.drawerbody.find("search-note")[0].textContent], [true, "You can't cast spells or concentrate on them while raging · Rage"]);
  fresh();
  roster.createCharacter(newCharacterRule({name: "Brakka", classChoice: {id: "srd_fighter", name: null}, level: 1, raceChoice: {id: "srd_hill-dwarf", name: null}}));
  equal("save reminders sit on the Saving Throws box", els.main.find("save-note").map(note => note.textContent), ["Advantage on saving throws against poison · Dwarven Resilience"]);
}

section("Whimsy");
{
  fresh();
  const layer = () => document.body.find("fx-layer")[0];
  const effects = kind => layer() ? layer().find("fx").filter(fx => fx.dataset.kind === kind) : [];
  if(layer()) layer().children = [];
  playStoreView.adjustHp(-1);
  check("damage throws blood and a number", effects("blood").length === 1 && effects("number").some(fx => fx.textContent === "−1"));
  playStoreView.adjustHp(1);
  check("healing sparkles", effects("sparkle").length === 1 && effects("number").some(fx => fx.textContent === "+1"));
  els.hud.find("hud-slot")[0].find("dot")[3].fire("click");
  check("spending a slot casts a mana burst", effects("mana").length === 1);
  tap(els.hud, "Add a condition");
  els.hud.find("tray")[0].find("tag").find(tag => tag.textContent === "Poisoned").fire("click");
  const poisoned = els.hud.find("hud-status")[0].find("tag").find(tag => tag.textContent === "Poisoned");
  equal("the chip is marked with its condition", poisoned.dataset.condition, "poisoned");
  equal("a new condition bubbles once", effects("bubbles").length, 1);
  playStoreView.adjustHp(1);
  equal("a redraw doesn't replay it", effects("bubbles").length, 1);
  els.hud.find("hud-slot")[1].find("dot")[0].fire("click");
  equal("tapping the first orb spends that orb", els.hud.find("hud-slot")[1].find("dot").map(dot => dot.dataset.on), ["off", "on", "on"]);
  els.hud.find("hud-slot")[1].find("dot")[0].fire("click");
  equal("tapping it again brings it back", state.play.slotsSpent[2], []);
  state.isEditing = true;
  render();
  els.main.find("prof")[1].find("dot")[0].fire("click");
  check("filling a dot stamps a seal", effects("seal").length === 1);
  state.isEditing = false;
  render();
  tap(els.main, "Withdraw");
  check("shell defense slams the AC shield", els.hud.find("hud-ac")[0].classList.contains("slam"));
  equal("a condition from a feature plays its own burst", effects("thud").length, 1);
  tap(els.hud, "Rest");
  els.drawerbody.find("pick")[1].fire("click");
  check("a long rest brings the night", effects("moon").length === 1);
  const deathRow = kind => els.main.find("vital")[1].find("dots")[kind === "life" ? 0 : 1];
  deathRow("life").find("dot")[0].fire("click");
  check("a death save success lights a candle", effects("heartbeat").length === 1);
  deathRow("life").find("dot")[2].fire("click");
  equal("each tap adds one save, wherever you tap", state.play.deathSaves.successes, 2);
  deathRow("life").find("dot")[2].fire("click");
  check("the third success says Stable on a banner", effects("stable").some(fx => fx.find("fx-letter").map(letter => letter.textContent).join("") === "Stable"));
  deathRow("death").find("dot")[0].fire("click");
  check("a failure brings a skull", effects("skull").length === 1);
  deathRow("death").find("dot")[2].fire("click");
  deathRow("death").find("dot")[2].fire("click");
  check("the third failure is grim", effects("doom").some(fx => fx.find("fx-letter").map(letter => letter.textContent).join("") === "Dead"));
  els.hud.find("tray-exhaustion")[0].find("dot")[0].fire("click");
  check("exhaustion sags", effects("weary").length === 1);
  els.main.find("feature").find(item => item.find("feature-name")[0].textContent === "Divine Sense").find("dot")[3].fire("click");
  check("spending a feature use shines holy light", effects("holy").length === 1);
}

section("Slots, smite and resources");
{
  fresh();
  els.hud.find("hud-slot")[0].find("dot")[3].fire("click");
  equal("tapping the last level 1 slot in the HUD spends that one", state.play.slotsSpent[1], [3]);
  tap(els.main, "Lv 2 · 3d8");
  equal("smiting at level 2 spends a level 2 slot", state.play.slotsSpent[2], [2]);
  equal("the HUD slot row follows", els.hud.find("hud-slot")[1].find("dot").filter(dot => dot.dataset.on === "on").length, 2);
  playStoreView.takeDamage(26);
  const vial = () => els.main.find("vial")[0];
  const tapVial = () => {
    vial().fire("pointerdown", {clientX: 100});
    vial().fire("pointerup");
  };
  tapVial();
  const outcome = word => els.main.find("outcome").find(button => button.find("outcome-word")[0].textContent === word);
  equal("tapping the vial unrolls its scroll", [els.main.find("pool")[0].find("tray").length, outcome("Cure · 5").find("outcome-result")[0].textContent], [1, "pool → 45"]);
  const amount = els.main.find("pool")[0].find("field-input")[0];
  amount.value = "10";
  amount.fire("input");
  equal("typing previews each outcome", [outcome("Heal me"), outcome("Heal ally")].map(button => button.find("outcome-result")[0].textContent), ["you → 90", "pool → 40"]);
  outcome("Heal me").fire("click");
  equal("heal me spends and heals, and rolls the scroll up", [state.play.spent[LAY_ON_HANDS], state.play.hp, els.main.find("pool")[0].find("tray").length, vial().find("vial-text")[0].textContent],
    [10, 90, 0, "40 / 50"]);
  tapVial();
  outcome("Cure · 5").fire("click");
  equal("cure always costs 5", state.play.spent[LAY_ON_HANDS], 15);
  playStoreView.undo();
  equal("and undo takes it back", state.play.spent[LAY_ON_HANDS], 10);
  state.tray = null;
  render();
  vial().clientWidth = 300;
  vial().fire("pointerdown", {clientX: 200});
  vial().fire("pointermove", {clientX: 100});
  equal("dragging the vial previews a spend", [vial().find("vial-count")[0].textContent, vial().find("vial-delta")[0].textContent, state.play.spent[LAY_ON_HANDS]], ["30 / 50", "−10", 10]);
  vial().fire("pointerup");
  equal("letting go spends it", state.play.spent[LAY_ON_HANDS], 20);
  vial().clientWidth = 300;
  vial().fire("pointerdown", {clientX: 0});
  vial().fire("pointermove", {clientX: 2000});
  vial().fire("pointerup");
  equal("dragging right puts points back, never past full", state.play.spent[LAY_ON_HANDS], 0);
}

section("Feature uses are independent orbs");
{
  fresh();
  const senseOrbs = () => els.main.find("feature").find(item => item.find("feature-name")[0].textContent === "Divine Sense").find("dot");
  senseOrbs()[1].fire("click");
  equal("tapping the second orb spends that orb", senseOrbs().map(dot => dot.dataset.on), ["on", "off", "on", "on"]);
  senseOrbs()[1].fire("click");
  equal("tapping it again brings it back", state.play.spent[DIVINE_SENSE], []);
}

section("Resting");
{
  fresh();
  playStoreView.adjustHp(-1);
  tap(els.main, "Lv 1 · 2d8");
  tap(els.hud, "Rest");
  check("the rest drawer opens", drawerOpen() && els.drawertitle.textContent === "Rest");
  check("short rest names what comes back", els.drawerbody.find("pick-effect")[0].textContent.startsWith("Channel Divinity come back"));
  els.drawerbody.find("pick")[1].fire("click");
  equal("long rest restores HP and slots", [state.play.hp, state.play.slotsSpent], [106, {}]);
}

section("Notes");
{
  fresh();
  const text = els.main.find("notes-text")[0];
  text.value = "Goblin ambush at the bridge";
  text.fire("input");
  equal("typing saves the note", state.notes.text, "Goblin ambush at the bridge");
  check("typing doesn't redraw the box", els.main.find("notes-text")[0] === text);
  const pad = els.main.find("notes-pad")[0];
  pad.fire("pointerdown", {offsetX: 1, offsetY: 1});
  pad.fire("pointermove", {offsetX: 5, offsetY: 5});
  pad.fire("pointerup");
  check("a stroke saves the drawing", state.notes.drawing !== null);
  tap(els.main, "Clear drawing");
  equal("clear wipes it", state.notes.drawing, null);
}

section("Reading a spell");
{
  fresh();
  sheetSpells().find(spell => spell.textContent === "Misty Step").fire("click");
  check("the drawer opens straight away", drawerOpen() && els.drawertitle.textContent === "Misty Step");
  await settle();
  equal("the full spell shows", els.drawerbody.find("spell-title-name")[0].textContent, "Misty Step");
  equal("it's labeled with its source", els.drawerbody.find("spell-tag")[0].textContent, "2014 SRD");
  check("casting time, range, components and duration show", els.drawerbody.find("spell-meta-label").length === 4);
  const versions = els.drawerbody.find("chip-row")[2];
  equal("other versions are offered", versions.children.map(chip => chip.textContent), ["2014 SRD", "2024 SRD", "Level Up"]);
  versions.children[1].fire("click");
  equal("picking a version pins it", state.character.spellcasting.spells[6].id, "srd-2024_misty-step");
  equal("and shows it", els.drawerbody.find("spell-tag")[0].textContent, "2024 SRD");
}

section("Casting from the spell drawer");
{
  fresh();
  const row = name => els.main.find("spell-row").find(item => item.find("spell")[0].textContent === name);
  row("Moonbeam").find("spell")[0].fire("click");
  await settle();
  equal("the drawer leads with a Cast button per slot level, slots left on each", [els.drawerbody.find("stat-label")[0].textContent,
    els.drawerbody.find("chip-row")[0].children.map(button => button.textContent)], ["Cast it · spends a slot", ["Lv 2 · 3 left", "Lv 3 · 2 left"]]);
  check("it says casting starts concentrating", els.drawerbody.find("search-note")[0].textContent.includes("starts Concentrating · Moonbeam"));
  equal("Always prepared shows as chosen for an oath spell, and Swap out and Remove sit at the bottom",
    [byText(els.drawerbody, "Always prepared").dataset.chosen, els.drawerbody.children.at(-1).children.map(button => button.textContent)], ["on", ["Swap out", "Remove"]]);
  tap(els.drawerbody, "Lv 3 · 2 left");
  equal("casting closes the drawer, spends the slot and names the concentration in the HUD", [drawerOpen(), state.play.slotsSpent[3],
    els.hud.find("tag").filter(tag => tag.dataset.condition).map(tag => tag.textContent)], [false, [1], ["Concentrating · Moonbeam"]]);
  row("Compelled Duel").find("spell")[0].fire("click");
  await settle();
  tap(els.drawerbody, "Always prepared");
  equal("tapping Always prepared marks it and gives it the gold seal", [byText(els.drawerbody, "Always prepared").dataset.chosen,
    row("Compelled Duel").find("spell-bubble")[0].dataset.always], ["on", "on"]);
}

section("A spell from a closed book");
{
  fresh();
  sheetSpells().find(spell => spell.textContent === "Compelled Duel").fire("click");
  await settle();
  check("it explains why there's no text", els.drawerbody.find("search-note").some(note => note.textContent.includes("isn't in the open reference")));
  els.drawerbody.find("field-input")[0].value = "Compel a creature into a duel.";
  tap(els.drawerbody, "Save text");
  equal("typed text saves", state.character.spellcasting.spells[0].text, "Compel a creature into a duel.");
}

section("Swapping a spell out");
{
  fresh();
  sheetSpells().find(spell => spell.textContent === "Revivify").fire("click");
  await settle();
  tap(els.drawerbody, "Swap out");
  await settle();
  equal("the search opens for the swap", els.drawertitle.textContent, "Swap out Revivify");
  check("filtered to the same level", els.drawerbody.find("chip-row")[0].children.find(chip => chip.dataset.chosen === "on").textContent === "3");
  const input = els.drawerbody.find("field-input")[0];
  input.value = "remove curse";
  input.fire("input");
  pickNamed("Remove Curse").fire("click");
  check("tapping a result shows the whole spell", els.drawerbody.find("spell-detail").length === 1);
  tap(els.drawerbody, "Swap in for Revivify");
  check("the drawer closes", !drawerOpen());
  check("the sheet shows the new spell", sheetSpells().some(spell => spell.textContent === "Remove Curse") && !sheetSpells().some(spell => spell.textContent === "Revivify"));
}

section("Adding and removing spells");
{
  fresh();
  tap(els.main, "+ Add a spell");
  await settle();
  equal("the add search opens", els.drawertitle.textContent, "Add a spell");
  const input = els.drawerbody.find("field-input")[0];
  input.value = "fireball";
  input.fire("input");
  check("paladin list leaves out wizard spells", !els.drawerbody.find("pick").some(pick => pick.find("pick-name")[0].textContent === "Fireball"));
  tap(els.drawerbody, "Every class");
  equal("every class finds it first", els.drawerbody.find("pick-name")[0].textContent, "Fireball");
  els.drawerbody.find("pick")[0].fire("click");
  tap(els.drawerbody, "Add to my spells");
  check("it lands on the sheet under a new 3rd-level spell", sheetSpells().some(spell => spell.textContent === "Fireball"));

  tap(els.main, "+ Add a spell");
  await settle();
  const typed = els.drawerbody.find("field-input")[0];
  typed.value = "Nawe's Tidal Slam";
  typed.fire("input");
  tap(els.drawerbody, "Add “Nawe's Tidal Slam” as my own spell");
  check("homemade spells can be added", sheetSpells().some(spell => spell.textContent === "Nawe's Tidal Slam"));

  sheetSpells().find(spell => spell.textContent === "Fireball").fire("click");
  await settle();
  tap(els.drawerbody, "Remove");
  check("removing takes it off the sheet", !sheetSpells().some(spell => spell.textContent === "Fireball"));
}

process.exit(report() ? 0 : 1);
