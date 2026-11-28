import {textBlocks} from "../rules/markdown.js";
import {el} from "./dom.js";

const INLINE_TAGS = {plain: "span", strong: "b", emphasis: "i"};

function inline(node, parts){
  parts.forEach(({style, text}) => node.appendChild(el(INLINE_TAGS[style], null, text)));
  return node;
}

function renderBlock(block){
  if(block.kind === "heading") return inline(el("h4", "text-heading"), block.parts);
  if(block.kind === "list"){
    const list = el("ul", "text-list");
    block.items.forEach(parts => list.appendChild(inline(el("li"), parts)));
    return list;
  }
  if(block.kind === "table"){
    const table = el("div", "text-table");
    block.rows.forEach((cells, index) => {
      const row = el("div", index === 0 ? "text-row text-row-head" : "text-row");
      row.style.setProperty("--cols", String(cells.length));
      cells.forEach(cell => row.appendChild(inline(el("span", "text-cell"), cell)));
      table.appendChild(row);
    });
    return table;
  }
  return inline(el("p", "text-para"), block.parts);
}

export const renderText = text => textBlocks(text).map(renderBlock);

export const textHeading = text => el("h4", "text-heading", text);
