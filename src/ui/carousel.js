export function makeCarousel(pictures, label){
  const holder = document.createElement("div");
  holder.className = "carousel";
  const track = document.createElement("div");
  track.className = "carousel-track";
  const dots = document.createElement("div");
  dots.className = "carousel-dots";
  pictures.forEach((source, index) => {
    const slide = document.createElement("img");
    slide.className = "carousel-slide";
    slide.src = source;
    slide.alt = `${label} ${index + 1} of ${pictures.length}`;
    track.appendChild(slide);
    const dot = document.createElement("span");
    dot.className = "carousel-dot";
    dot.dataset.on = index === 0 ? "on" : "off";
    dots.appendChild(dot);
  });
  let current = 0;
  track.addEventListener("scroll", () => {
    const shown = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    if(shown === current) return;
    current = shown;
    [...dots.children].forEach((dot, index) => { dot.dataset.on = index === current ? "on" : "off"; });
  });
  holder.append(track);
  if(pictures.length > 1) holder.append(dots);
  holder.currentIndex = () => current;
  return holder;
}
