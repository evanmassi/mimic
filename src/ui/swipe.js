const START_PX = 6;
const DECIDE_PX = 40;

let closeOpenRow = null;

export function makeSwipeRow(content, actions, onTap){
  const row = document.createElement("div");
  row.className = "swipe";
  row.dataset.dragging = "off";
  content.classList.add("swipe-content");
  const tray = document.createElement("div");
  tray.className = "swipe-actions";
  tray.append(...actions);
  row.append(content, tray);

  const close = () => setOpen(false);
  const setOpen = isOpen => {
    if(isOpen && closeOpenRow && closeOpenRow !== close) closeOpenRow();
    row.dataset.open = isOpen ? "on" : "off";
    tray.inert = !isOpen;
    if(isOpen) closeOpenRow = close;
    else if(closeOpenRow === close) closeOpenRow = null;
  };
  setOpen(false);

  let start = null, isSwiping = false, isClickSwallowed = false;
  const endDrag = () => {
    start = null;
    isSwiping = false;
    row.dataset.dragging = "off";
    row.style.removeProperty("--swipe");
  };
  row.addEventListener("pointerdown", event => {
    start = {x: event.clientX, y: event.clientY, wasOpen: row.dataset.open === "on"};
    isClickSwallowed = false;
  });
  row.addEventListener("pointermove", event => {
    if(!start || !actions.length) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if(!isSwiping){
      if(Math.abs(dy) >= START_PX && Math.abs(dy) > Math.abs(dx)) return endDrag();
      if(Math.abs(dx) < START_PX) return;
      isSwiping = true;
      row.setPointerCapture(event.pointerId);
      row.dataset.dragging = "on";
    }
    const width = tray.scrollWidth || 0;
    row.style.setProperty("--swipe", Math.min(width, Math.max(0, (start.wasOpen ? width : 0) - dx)) + "px");
  });
  row.addEventListener("pointerup", event => {
    if(!isSwiping) return endDrag();
    const dx = event.clientX - start.x;
    setOpen(start.wasOpen ? dx < DECIDE_PX : -dx >= DECIDE_PX);
    isClickSwallowed = true;
    endDrag();
  });
  row.addEventListener("pointercancel", endDrag);
  content.addEventListener("click", () => {
    if(isClickSwallowed) isClickSwallowed = false;
    else if(row.dataset.open === "on") close();
    else onTap();
  });
  return row;
}
