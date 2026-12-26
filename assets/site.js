// Home page slideshow. The current slide's marker is the timer: it fills up (see
// .dot in style.css) and the next slide shows when it is full. The CSS freezes
// it while the mouse is over the slideshow or someone is tabbing through it.
const controls = document.querySelector(".slide-controls");
if (controls) {
  const hero = document.querySelector(".hero");
  const slides = [...hero.querySelectorAll(".slide")];
  const dots = [...controls.querySelectorAll(".dot")];
  const pause = controls.querySelector(".pause");
  const show = (i) => {
    slides.forEach((slide, n) => slide.classList.toggle("on", n === i));
    dots.forEach((dot, n) => n === i ? dot.setAttribute("aria-current", "true") : dot.removeAttribute("aria-current"));
  };
  const setPlaying = (on) => {
    hero.classList.toggle("playing", on);
    pause.textContent = on ? "Pause" : "Play";
    pause.setAttribute("aria-label", on ? "Pause slideshow" : "Play slideshow");
  };
  dots.forEach((dot, i) => {
    dot.addEventListener("click", () => { show(i); setPlaying(false); });
    dot.addEventListener("animationend", () => show((i + 1) % slides.length));
  });
  pause.addEventListener("click", () => setPlaying(!hero.classList.contains("playing")));
  setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  controls.hidden = false;
}

// Row arrows: shown only when a row has more cards than fit.
document.querySelectorAll(".row").forEach((row) => {
  const track = row.querySelector(".track");
  const arrows = row.querySelector(".arrows");
  const [back, forward] = arrows.querySelectorAll("button");
  const update = () => {
    arrows.hidden = track.scrollWidth <= track.clientWidth + 1;
    back.disabled = track.scrollLeft <= 1;
    forward.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
  };
  const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  arrows.addEventListener("click", (e) => {
    const dir = Number(e.target.dataset.dir);
    if (dir) track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: smooth ? "smooth" : "auto" });
  });
  track.addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(track);
  update();
});

// Search on the Browse page. Accents are ignored, so "ragnarok" finds "RAGNARÖK".
const search = document.getElementById("search");
if (search) {
  const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const filter = () => {
    const words = plain(search.value).split(/\s+/).filter(Boolean);
    let total = 0;
    document.querySelectorAll(".group").forEach((group) => {
      const category = group.querySelector("h2").textContent;
      let shown = 0;
      group.querySelectorAll(".card").forEach((card) => {
        const text = plain(card.querySelector(".card-title").textContent + " " + category);
        card.hidden = !words.every((w) => text.includes(w));
        if (!card.hidden) shown++;
      });
      group.hidden = shown === 0;
      total += shown;
    });
    document.getElementById("no-results").hidden = total > 0;
  };
  search.addEventListener("input", filter);
  filter();
}
