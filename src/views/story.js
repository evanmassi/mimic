import {MAX_PORTRAITS, PORTRAIT_MAX_PX, PORTRAIT_QUALITY} from "../data/constants.js";
import {state, toggleBackstoryOpen} from "../store/state.js";
import {setAppearance, setField} from "../store/character.js";
import {addPortrait, removePortrait} from "../store/portraits.js";
import {makeCarousel} from "../ui/carousel.js";
import {makeFrame} from "../ui/frame.js";
import {el} from "./dom.js";
import {actionButton, editableField, ruledList} from "./controls.js";

const DETAILS = [["age", "Age"], ["height", "Height"], ["weight", "Weight"], ["eyes", "Eyes"], ["skin", "Skin"], ["hair", "Hair"]];

function detailBox([key, label]){
  const value = state.character.appearance[key];
  const box = el("div", "banner-field");
  box.append(state.isEditing ? editableField("text", value, next => setAppearance(key, next), label) : el("b", "stat-value", value),
    el("span", "stat-label", label));
  return box;
}

function shrunkPicture(file){
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, PORTRAIT_MAX_PX / Math.max(image.width, image.height));
      const canvas = el("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(image.src);
      resolve(canvas.toDataURL("image/jpeg", PORTRAIT_QUALITY));
    };
    image.onerror = reject;
    image.src = URL.createObjectURL(file);
  });
}

function pickPicture(){
  const picker = el("input");
  picker.type = "file";
  picker.accept = "image/*";
  picker.addEventListener("change", () => {
    const file = picker.files[0];
    if(file) shrunkPicture(file).then(addPortrait, () => {});
  });
  picker.click();
}

function pictures(){
  const box = makeFrame(el("section"), "Character appearance");
  const count = state.portraits.length;
  const carousel = count ? makeCarousel(state.portraits, "Picture") : el("p", "story-empty", "No picture yet.");
  const tools = el("div", "chip-row");
  if(count < MAX_PORTRAITS) tools.appendChild(actionButton(count ? "+ Add another picture" : "+ Add a picture", {}, pickPicture));
  if(count && state.isEditing) tools.appendChild(actionButton("Remove this one", {tone: "blood"}, () => removePortrait(carousel.currentIndex())));
  box.append(carousel, tools);
  return box;
}

let shownBackstoryOpen = null;

function unrollFrom(body, wasOpen){
  requestAnimationFrame(() => {
    const closed = getComputedStyle(body).getPropertyValue("--story-closed");
    const full = body.scrollHeight + "px";
    body.style.maxHeight = wasOpen ? full : closed;
    body.getBoundingClientRect();
    body.style.maxHeight = wasOpen ? closed : full;
  });
}

function backstory(){
  const box = makeFrame(el("section"), "Character backstory");
  const text = state.character.backstory;
  if(state.isEditing){
    box.appendChild(editableField("paragraph", text, next => setField("backstory", next), "Character backstory"));
    return box;
  }
  if(!text){
    box.appendChild(el("p", "story-empty", "No backstory yet. Write it with the quill."));
    return box;
  }
  const paragraphs = text.split(/\n\s*\n/);
  const isOpen = state.isBackstoryOpen && paragraphs.length > 1;
  const body = el("div", "story-body");
  body.dataset.open = isOpen ? "on" : "off";
  paragraphs.forEach(paragraph => body.appendChild(el("p", "story-text", paragraph)));
  box.appendChild(body);
  if(paragraphs.length > 1){
    const toggle = el("button", "feature-more", isOpen ? "Roll it up ▴" : "Unroll the tale ▾");
    toggle.type = "button";
    toggle.addEventListener("click", toggleBackstoryOpen);
    box.appendChild(toggle);
  }
  if(shownBackstoryOpen !== null && shownBackstoryOpen !== isOpen) unrollFrom(body, shownBackstoryOpen);
  shownBackstoryOpen = isOpen;
  return box;
}

export function renderStory(main){
  const details = el("section", "banner");
  const fields = el("div", "banner-fields details-fields");
  DETAILS.forEach(detail => fields.appendChild(detailBox(detail)));
  details.appendChild(fields);

  const allies = makeFrame(el("section"), "Allies & organizations");
  allies.appendChild(ruledList("allies", "Allies & organizations"));
  const treasure = makeFrame(el("section"), "Treasure");
  treasure.appendChild(ruledList("treasure", "Treasure"));
  main.append(details, pictures(), allies, backstory(), treasure);
}
