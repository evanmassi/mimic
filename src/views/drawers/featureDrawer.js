import {FEATURE_SOURCE_LABEL, OWN_FEATURE_LABEL} from "../../data/constants.js";
import {el} from "../dom.js";
import {renderText} from "../richText.js";
import {openDrawer} from "./drawer.js";

export function openFeatureDrawer(feature){
  const body = openDrawer(feature.name);
  const detail = el("article", "spell-detail");
  detail.append(...renderText(feature.text), el("p", "text-foot", FEATURE_SOURCE_LABEL[feature.source] || OWN_FEATURE_LABEL));
  body.appendChild(detail);
}
